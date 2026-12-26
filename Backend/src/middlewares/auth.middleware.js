import jwt from "jsonwebtoken";
import { config } from "../config/config.js";
import { redis } from "../database/cache.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import userModel from "../models/user.model.js";

export const authUser = asyncHandler(async (req, res, next) => {
  const token =
    req.cookies?.accessToken ||
    req.headers.authorization?.replace(/^Bearer\s+/i, "");

  if (!token) {
    throw new ApiError(401, "Unauthorized access");
  }

  let decoded;

  try {
    decoded = jwt.verify(token, config.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    throw new ApiError(401, "Invalid or expired token");
  }

  const isBlacklisted = await redis.get(`blacklist:${token}`);

  if (isBlacklisted) {
    throw new ApiError(401, "Token has been revoked");
  }

  const user = await userModel
    .findById(decoded.id)
    .select("_id role status verified");

  if (!user) {
    throw new ApiError(401, "User not found");
  }

  if (user.status !== "active") {
    throw new ApiError(403, "Account is inactive");
  }

  if (!user.verified) {
    throw new ApiError(403, "Email verification required");
  }

  req.user = {
    ...decoded,
    id: user._id.toString(),
    role: user.role,
  };

  req.token = token;

  next();
});

export const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, "Unauthorized access"));
    }

    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, "Access denied"));
    }

    next();
  };
};

export { authUser as isAuthenticated };
