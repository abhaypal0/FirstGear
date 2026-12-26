import "dotenv/config";

// Required environment variables
const requiredEnv = [
  "MONGOOSE_URL",
  "JWT_SECRET",
  "CLIENT_URL",
  "SERVER_URL",

  // Google OAuth2
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",

  // Redis
  "REDIS_PASSWORD",
  "REDIS_HOST",
  "REDIS_PORT",
];

// Environment variable validation
for (const key of requiredEnv) {
  if (!process.env[key]?.trim()) {
    throw new Error(`${key} NOT FOUND IN ENVIRONMENT VARIABLES`);
  }
}

export const config = {
  // Server
  PORT: Number(process.env.PORT || 5000),
  NODE_ENV: process.env.NODE_ENV || "development",
  CLIENT_URL: process.env.CLIENT_URL.replace(/\/+$/, ""),
  SERVER_URL: process.env.SERVER_URL,

  // MongoDB
  MONGOOSE_URL: process.env.MONGOOSE_URL,

  // JWT
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "1d",
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || "7d",

  // Google OAuth2
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
  GOOGLE_CALLBACK_URL: process.env.GOOGLE_CALLBACK_URL || `${process.env.SERVER_URL.replace(/\/+$/, "")}/api/auth/google/callback`,

  // Redis
  REDIS_HOST: process.env.REDIS_HOST,
  REDIS_PORT: Number(process.env.REDIS_PORT),
  REDIS_PASSWORD: process.env.REDIS_PASSWORD,

  // Application
  APP_NAME: process.env.APP_NAME || "FirstGear DSMS",
  TIMEZONE: process.env.TIMEZONE || "Asia/Kolkata",
  BCRYPT_SALT_ROUNDS: Number(process.env.BCRYPT_SALT_ROUNDS || 12),
};
