import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";
import type { CustomRequest } from "@/types_collections/auth.types.js";
import { User } from "@/models/User.js";

interface MyJwtPayload extends jwt.JwtPayload {
  userId: string;
}



export const protectedRoute = async (
  req: CustomRequest ,
  res: Response,
  next: NextFunction,
) => {
  try {
    const accessToken = req.cookies.accessToken;

    if (!accessToken) {
      return res.status(401).json({
        message: "Unauthorized - No access token provided",
      });
    }

    try {
      const decoded = jwt.verify(
        accessToken,
        process.env.ACCESS_TOKEN_SECRET as string,
      ) as MyJwtPayload;
      const user = await User.findById(decoded.userId);

      if (!user) {
        return res.status(401).json({
          message: "User not found",
        });
      }

      req.user = user;
      next();
    } catch (error: unknown) {
      if (error instanceof Error && error.name === "TokenExpiredError") {
       return res
            .status(401)
            .json({ message: "Unauthorized - Access token expired" });
        
      }
      throw error;
    }
  } catch (error) {
    if (error instanceof Error) {
      console.log("Error in protectRoute middleware", error.message);
      return res
        .status(401)
        .json({ message: "Unauthorized - Invalid access token" });
    }
  }
};
