import Redis from "ioredis";
import { config } from "../config/config.js";

export const redis = new Redis(config.REDIS_URL);

redis.on("connect", () => {
  console.log("Redis Connected Successfully");
});

redis.on("error", (error) => {
  console.error("Redis Error:", error.message);
});
