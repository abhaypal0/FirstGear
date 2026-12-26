import { config } from "../config/config.js";
import { ApiError } from "../utils/ApiError.js";

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || "Internal Server Error";

  // Invalid MongoDB ID
  if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid resource ID";
  }

  // Mongoose validation error
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((error) => error.message)
      .join(", ");
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    message = "Resource already exists";
  }

  // Invalid JWT
  if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid token";
  }

  // Expired JWT
  if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Token expired";
  }

  // Zod validation error
  if (err.name === "ZodError") {
    statusCode = 400;
    message = err.issues
      .map((issue) => issue.message)
      .join(", ");
  }

  if (statusCode >= 500) {
    console.error(err);

    if (config.NODE_ENV === "production") {
      message = "Internal Server Error";
    }
  }

  return res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    ...(config.NODE_ENV === "development" && {
      stack: err.stack,
    }),
  });
};

// Route not found middleware
export const notFound = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.originalUrl}`));
};