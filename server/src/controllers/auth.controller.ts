import crypto from "crypto";
import { type Request, type Response } from "express";
import { validateUserInput } from "@/fieldValidation/auth.validation.js";
import { User } from "@/models/User.js";
import { generateToken, storeRefreshToken } from "@/services/jwt.service.js";
import { signupVerificationMail } from "@/services/sendMailFunctions.js";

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

      const {hashedToken, rawToken} = getHashedVerificationCode();

      console.log(hashedToken,"hashedToken")
      console.log(rawToken,"rawToken")

       await User.create({
        userName,
        email,
        password,
        emailVerificationToken: hashedToken,
        emailVerificationExpires: Date.now() + 1000 * 60 * 60,
      });

      const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${rawToken}`;

      await signupVerificationMail(email, verificationUrl);

      res.status(201).json({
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
  } catch (error) {
    console.log("Error in verify email controller", error);
    res.status(500).json({ message: error });
  }
};

const emailCheckController = (req:Request,res:Response) => {}

const forgotPasswordController = (req:Request,res:Response) => {}

const resetPasswordController = (req:Request,res:Response) => {}

export { signupController, verifyEmailController,emailCheckController,forgotPasswordController,resetPasswordController };
