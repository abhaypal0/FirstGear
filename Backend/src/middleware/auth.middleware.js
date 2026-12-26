import jwt from "jsonwebtoken";
import { config } from "../config/config.js";
import { redis } from "../config/redis.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const authUser = asyncHandler(async (req, res, next) => {
  const token =
    req.cookies?.accessToken ||
    req.headers.authorization?.replace("Bearer ", "");

  if (!token) {
    throw new ApiError(401, "Unauthorized access");
  }

  const decoded = jwt.verify(token, config.JWT_SECRET);

  const isBlacklisted = await redis.get(`blacklist:${token}`);

  if (isBlacklisted) {
    throw new ApiError(401, "Token has been revoked");
  }

  req.user = decoded;
  req.token = token;

  next();
});
