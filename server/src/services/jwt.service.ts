import type { ObjectId } from "mongoose";
import jwt from "jsonwebtoken";
import dotenv from 'dotenv';

dotenv.config();

import { redis } from "./redis.service.js";

const generateToken = (userId: string) => {
const accessToken = jwt.sign({userId},process.env.ACCESS_TOKEN_SECRET!, {
expiresIn: "15m"
});

const refreshToken = jwt.sign({userId},process.env.REFRESH_TOKEN_SECRET!, {
expiresIn: "7d"
});

return {accessToken,refreshToken}
}

const storeRefreshToken = async (userId: string, refreshToken: string) => {
  await redis.set(`refreshToken:${userId}`, refreshToken, "EX", 7*24*60*60)
}


export {generateToken, storeRefreshToken}