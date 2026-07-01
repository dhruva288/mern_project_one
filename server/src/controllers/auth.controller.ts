import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { type Request, type Response } from "express";
import { validateUserInput } from "@/fieldValidation/auth.validation.js";
import { User } from "@/models/User.js";
import { generateToken, storeRefreshToken } from "@/services/jwt.service.js";
import { signupVerificationMail } from "@/services/sendMailFunctions.js";
import { redis } from "@/services/redis.service.js";
import { decode } from "punycode";

interface MyJwtPayload extends jwt.JwtPayload {
  userId: string;
}

async function hashPassword(plainText: string) {
  const saltRound = 10;

  try {
    const hashedPassword = await bcrypt.hash(plainText, saltRound);
    return hashedPassword;
  } catch (error) {
    console.error("Error hashing password:", error);
    throw error;
  }
}

async function verifyPassword(password: string, existingPassword: string) {
  try {
    const isMatch = await bcrypt.compare(password, existingPassword);
    return isMatch;
  } catch (error) {
    console.error("Error verifying password:", error);
    throw error;
  }
}

const setCookies = (
  res: Response,
  accessToken: string,
  refreshToken: string,
) => {
  res.cookie("accessToken", accessToken, {
    httpOnly: true, // prevent XSS attacks, cross site scripting attack
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict", // prevents CSRF attack, cross-site request forgery attack
    maxAge: 15 * 60 * 1000, // 15 minutes
  });
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true, // prevent XSS attacks, cross site scripting attack
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict", // prevents CSRF attack, cross-site request forgery attack
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
};

const getHashedVerificationCode = () => {
  const rawToken = crypto.randomBytes(32).toString("hex");

  const hashedToken = crypto
    .createHash("sha256")
    .update(rawToken)
    .digest("hex");

  return { rawToken, hashedToken };
};

const signupController = async (req: Request, res: Response) => {
  const { userName, email, password, confirmPassword } = req.body;

  try {
    const validateResult = validateUserInput({ userName, email, password });

    if (validateResult) {
      const userExists = await User.findOne({ email });

      if (userExists) {
        return res.status(400).json({ message: "User already exists" });
      }

      if (password !== confirmPassword) {
        return res
          .status(400)
          .json({ message: "Password doesn't match the Confirm Password" });
      }

      const { hashedToken, rawToken } = getHashedVerificationCode();

      await User.create({
        userName,
        email,
        password,
        emailVerificationToken: hashedToken,
        emailVerificationExpires: Date.now() + 1000 * 60 * 60,
      });

      const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${rawToken}`;

      await signupVerificationMail(email, verificationUrl);

      return res.status(201).json({
        message: "check mail for confirmation",
      });
    }
  } catch (error) {
    console.log("Error in signup controller", error);
    res.status(500).json({ message: error });
  }
};

const verifyEmailController = async (req: Request, res: Response) => {
  try {
    const { token } = req.body;

    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    const user = await User.findOne({
      emailVerificationToken: hashedToken,
      emailVerificationExpires: {
        $gt: Date.now(),
      },
    });

    if (!user) {
      throw new Error("Invalid or expired token");
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = null;
    user.emailVerificationExpires = null;

    await user.save();

    // handle below steps once mail is verified

    const { accessToken, refreshToken } = generateToken(user._id.toString());

    await storeRefreshToken(user._id.toString(), refreshToken);

    setCookies(res, accessToken, refreshToken);

    res.status(201).json({
      _id: user._id,
      name: user.userName,
      email: user.email,
      role: user.roleId,
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      res.status(500).json({ message: error?.message });
    } else {
      console.log("Error in verify email controller", String(error));
    }
  }
};

const emailCheckController = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    const existingUser = await User.findOne({ email });

    if (!existingUser) {
      // after testing change below message with "reset password is send to registered email"
      return res.status(200).json({
        message: "user not found in database",
      });
    }

    const { hashedToken, rawToken } = getHashedVerificationCode();
    existingUser.resetPasswordVerificationToken = hashedToken;
    existingUser.resetPasswordVerificationExpires = new Date(
      Date.now() + 1000 * 60 * 60,
    );

    existingUser.save();
    const verificationUrl = `${process.env.FRONTEND_URL}/forgot-password?token=${rawToken}`;

    await signupVerificationMail(email, verificationUrl);

    return res.status(200).json({
      message: "check mail for confirmation",
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      res.status(500).json({ message: error?.message });
    } else {
      console.log("Error in email check controller", String(error));
    }
  }
};

const forgotPasswordController = async (req: Request, res: Response) => {
  const { password, token } = req.body;
  try {
    const hashToken = crypto.createHash("sha256").update(token).digest("hex");

    const user = await User.findOne({
      resetPasswordVerificationExpires: { $gt: Date.now() },
      resetPasswordVerificationToken: hashToken,
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid or expired token",
      });
    }

    const hashedPassword = await hashPassword(password);

    user.password = hashedPassword;
    user.resetPasswordVerificationExpires = null;
    user.resetPasswordVerificationToken = null;

    user.save();
    res.status(200).json({
      message: "login again to continue",
    });
  } catch (error) {
    console.log("Error in forgot password controller", error);
    res.status(500).json({ message: error });
  }
};

const loginController = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid credential" });
    }
    const passwordMatch = verifyPassword(password, user.password);

    if (!passwordMatch) {
      return res.status(401).json({ message: "Invalid credential" });
    }

    if (!user.isEmailVerified) {
      return res
        .status(400)
        .json({ message: "Verify email first, to continue" });
    }

    const { accessToken, refreshToken } = generateToken(user._id.toString());
    await storeRefreshToken(user._id.toString(), refreshToken);
    setCookies(res, accessToken, refreshToken);

    res.status(200).json({
      _id: user._id,
      name: user.userName,
      email: user.email,
      role: user.roleId,
    });
  } catch (error) {
    console.log("Error in login controller", error);
    res.status(500).json({ message: error });
  }
};

const logoutController = async (req: Request, res: Response) => {
  try {
    const refreshToken = req.cookies.refreshToken;
    if (refreshToken) {
      const decoded = jwt.verify(
        refreshToken,
        process.env.REFRESH_TOKEN_SECRET!,
      ) as MyJwtPayload;
      await redis.del(`refreshToken:${decoded.userId}`);
    }

    res.clearCookie("accessToken");
    res.clearCookie("refreshToken");
    res.status(200).json({ message: "Logged out successfully" });
  } catch (error: unknown) {
    if (error instanceof Error) {
      res.status(500).json({ message: error?.message });
    } else {
      console.log("Error in logout controller", String(error));
    }
  }
};

const refreshTokenController = async (req: Request, res: Response) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({ message: "No refresh token provides" });
    }

    const decoded = jwt.verify(
      refreshToken,
      process.env.REFRESH_TOKEN_SECRET!,
    ) as MyJwtPayload;

    const storedToken = await redis.get(`refreshToken:${decoded.userId}`);

    if (storedToken !== refreshToken) {
      return res
        .status(401)
        .json({ message: "Invalid or expired refresh token" });
    }

    const accessToken = jwt.sign(
      { userId: decoded.userId },
      process.env.ACCESS_TOKEN_SECRET!,
      { expiresIn: "15m" },
    );

    res.cookie("accessToken", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 15 * 60 * 1000,
    });
    res.json({ message: "Token refreshed successfully" });
  } catch (error) {
    if (error instanceof Error) {
      console.log("Error in refreshToken controller", error.message);
      res.status(500).json({ message: "Server error", error: error.message });
    }
  }
};

const resetPasswordController = (req: Request, res: Response) => {};

export {
  signupController,
  verifyEmailController,
  emailCheckController,
  forgotPasswordController,
  resetPasswordController,
  loginController,
  logoutController,
  refreshTokenController
};
