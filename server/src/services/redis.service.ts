import {Redis} from "ioredis";
import dotenv from 'dotenv';

dotenv.config();

export const redis = new Redis(process.env.REDIS_URI!)

redis.on("error", (err) => {
  console.error("Redis error:", err);
});

redis.on("connect", () => {
  console.log("Redis connected");
});

redis.on("reconnecting", () => {
  console.log("Redis reconnecting...");
});

redis.on("end", () => {
  console.log("Redis connection closed");
});