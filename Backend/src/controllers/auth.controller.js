import userModel from "../models/user.model.js";
import bcrypt from "bcryptjs";
import validator from "validator";
import { sendEmail } from "../services/email.js";
import { redis } from "../database/cache.js";
import { config } from "../config/config.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { ApiError } from "../utils/ApiError.js";

// ================= AUTH TOKEN & COOKIE HELPERS =================

const parseExpiryToMs = (value) => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value * 1000;
  }

  const match = /^(\d+)\s*(ms|s|m|min|h|d)?$/i.exec(String(value || "").trim());
  if (!match) {
    return 24 * 60 * 60 * 1000; // default 1d
  }

  const amount = Number(match[1]);
  const unit = (match[2] || "s").toLowerCase();

  switch (unit) {
    case "ms":
      return amount;
    case "s":
      return amount * 1000;
    case "m":
    case "min":
      return amount * 60 * 1000;
    case "h":
      return amount * 60 * 60 * 1000;
    case "d":
      return amount * 24 * 60 * 60 * 1000;
    default:
      return 24 * 60 * 60 * 1000;
  }
};

export const getAuthCookieOptions = () => ({
  httpOnly: true,
  secure: config.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: parseExpiryToMs(config.JWT_EXPIRES_IN),
});

export const getClearAuthCookieOptions = () => ({
  httpOnly: true,
  secure: config.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
});

export const generateAuthToken = (user) => {
  return jwt.sign(
    {
      id: user._id.toString(),
      purpose: "authentication",
      version: user.tokenVersion ?? 0,
    },
    config.JWT_SECRET,
    {
      expiresIn: config.JWT_EXPIRES_IN,
      algorithm: "HS256",
    },
  );
};

const OAUTH_STATE_TTL_SECONDS = 300; // 5 minutes

export const createOAuthState = async () => {
  const state = crypto.randomBytes(32).toString("hex");
  await redis.set(`oauth:state:${state}`, "1", "EX", OAUTH_STATE_TTL_SECONDS);
  return state;
};

export const consumeOAuthState = async (state) => {
  if (typeof state !== "string" || !/^[a-f0-9]{64}$/.test(state)) {
    return false;
  }

  const deleted = await redis.del(`oauth:state:${state}`);
  return deleted === 1;
};

const redirectOAuthError = (res, reason = "google_auth_failed") => {
  const safeReasons = new Set([
    "google_auth_failed",
    "google_cancelled",
    "invalid_oauth_state",
    "google_profile_incomplete",
    "google_email_unverified",
    "account_not_registered",
    "email_unverified",
    "account_inactive",
    "google_account_mismatch",
    "google_link_conflict",
    "google_already_linked",
    "oauth_service_unavailable",
  ]);

  const code = safeReasons.has(reason) ? reason : "google_auth_failed";
  const url = new URL("/login", config.CLIENT_URL);
  url.searchParams.set("oauth_error", code);
  return res.redirect(url.toString());
};

// ================= REGISTER =================

export const register = async (req, res) => {
  try {
    const { name, phone, password } = req.body;

    const email =
      typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

    if (
      typeof name !== "string" ||
      !name.trim() ||
      !email ||
      typeof phone !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        message: "All fields are required",
        success: false,
      });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).json({
        message: "Invalid email address",
        success: false,
      });
    }

    if (!/^[6-9]\d{9}$/.test(phone)) {
      return res.status(400).json({
        message: "Invalid phone number",
        success: false,
      });
    }

    if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
      return res.status(400).json({
        message: "Password must be at least 8 characters and at most 72 bytes",
        success: false,
      });
    }

    const secret = process.env.EMAIL_VERIFICATION_SECRET;

    if (!secret) {
      return res.status(500).json({
        message: "Verification secret is not configured",
        success: false,
      });
    }

    const isUserExist = await userModel.findOne({
      $or: [{ email }, { phone }],
    });

    if (isUserExist) {
      return res.status(409).json({
        message: "User already exists with this email or phone",
        success: false,
      });
    }

   const hashedPassword = await bcrypt.hash(password, config.BCRYPT_SALT_ROUNDS);

    const user = await userModel.create({
      name: name.trim(),
      email,
      phone,
      password: hashedPassword,
      role: "learner",
      verified: false,
      status: "active",
    });

    // Generate verification token

    const verificationToken = jwt.sign(
      {
        id: user._id.toString(),
        email: user.email,
        purpose: "email_verification",
      },
      secret,
      {
        expiresIn: "7d",
        algorithm: "HS256",
      },
    );

    // Create verification URL

    const backendUrl = (
      process.env.SERVER_URL || `http://localhost:${process.env.PORT || 5000}`
    ).replace(/\/$/, "");

    const verificationUrl = `${backendUrl}/api/auth/verify-email?token=${encodeURIComponent(verificationToken)}`;

    // Send verification email

    await sendEmail(
      email,
      "Verify Your FirstGear Account",
      `Please verify your email: ${verificationUrl}`,
      `
        <h1>FirstGear Driving School</h1>
        <h2>Welcome to FirstGear!</h2>

        <p>Thank you for registering.</p>

        <p>Please click below to verify your email.</p>

        <a href="${verificationUrl}">
          Verify Email
        </a>

        <p>This link will expire in 15 minutes.</p>
      `,
    ).catch(async (error) => {
      await userModel.deleteOne({
        _id: user._id,
        verified: false,
      });

      throw error;
    });

    return res.status(201).json({
      message: "Registration successful. Please verify your email.",
      success: true,
    });
  } catch (error) {
    console.error("Register Error:", error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Email or phone already registered",
        success: false,
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: error.message,
        success: false,
      });
    }

    return res.status(500).json({
      message: "Registration failed",
      success: false,
    });
  }
};

// ================= VERIFY EMAIL =================

export const verifyEmail = async (req, res) => {
  try {
    const { token } = req.query;

    if (!token || typeof token !== "string") {
      return res.status(400).send("Verification token is missing.");
    }

    const secret = process.env.EMAIL_VERIFICATION_SECRET;

    if (!secret) {
      return res.status(500).send("Verification secret is not configured.");
    }

    const decoded = jwt.verify(token, secret, {
      algorithms: ["HS256"],
    });

    if (decoded.purpose !== "email_verification") {
      return res.status(400).send("Invalid verification token.");
    }

    const user = await userModel.findOne({
      _id: decoded.id,
      email: decoded.email,
    });

    if (!user) {
      return res.status(404).send("User not found.");
    }

    if (user.verified) {
      return res.status(200).send(`
        <h2>Email is already verified.</h2>
        <p>You can login to your account.</p>
      `);
    }

    user.verified = true;

    await user.save();

    return res.status(200).send(`
      <h1>FirstGear Driving School</h1>
      <h2>Email Verified Successfully!</h2>
      <p>Your account is now verified.</p>
      <p>You can login to your account.</p>
    `);
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(400).send("Verification link has expired.");
    }

    if (error.name === "JsonWebTokenError") {
      return res.status(400).send("Invalid verification link.");
    }

    console.error("Verification Error:", error.message);

    return res.status(500).send("Email verification failed.");
  }
};

// ================= LOGIN =================

export const login = async (req, res) => {
  try {
    const { password } = req.body;

    const email =
      typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

    if (!email || typeof password !== "string" || !password) {
      return res.status(400).json({
        message: "Email and password are required",
        success: false,
      });
    }

    const user = await userModel
      .findOne({ email })
      .select("+password +tokenVersion");

    if (!user || !user.password) {
      return res.status(401).json({
        message: "Invalid email or password",
        success: false,
      });
    }

    const isPasswordMatched = await bcrypt.compare(password, user.password);

    if (!isPasswordMatched) {
      return res.status(401).json({
        message: "Invalid email or password",
        success: false,
      });
    }

    if (!user.verified) {
      return res.status(403).json({
        message: "Please verify your email first",
        success: false,
      });
    }

    if (user.status !== "active") {
      return res.status(403).json({
        message: "Your account is inactive. Contact administration.",
        success: false,
      });
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      return res.status(500).json({
        message: "Authentication secret is not configured",
        success: false,
      });
    }

    // Generate authentication token
    const token = generateAuthToken(user);

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Set authentication cookie
    res.cookie("accessToken", token, getAuthCookieOptions());

    return res.status(200).json({
      message: "Login successful",
      success: true,

      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        avatar: user.avatar,
        verified: user.verified,
        status: user.status,
        lastLogin: user.lastLogin,
      },
    });
  } catch (error) {
    console.error("Login Error:", error.message);

    return res.status(500).json({
      message: "Login failed",
      success: false,
    });
  }
};

// ================= GET CURRENT USER =================

export const getme = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        message: "Unauthorized",
        success: false,
      });
    }

    const user = await userModel
      .findById(userId)
      .select("-password -tokenVersion");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
        success: false,
      });
    }

    if (user.status !== "active" || !user.verified) {
      return res.status(403).json({
        message: "Account access denied",
        success: false,
      });
    }

    return res.status(200).json({
      message: "User fetched successfully",
      success: true,
      user,
    });
  } catch (error) {
    console.error("Get User Error:", error.message);

    return res.status(500).json({
      message: "Failed to fetch user",
      success: false,
    });
  }
};

// ================= LOGOUT =================

export const logout = asyncHandler(async (req, res) => {
  const token = req.token;

  const ttl = req.user.exp - Math.floor(Date.now() / 1000);

  if (ttl > 0) {
    await redis.set(`blacklist:${token}`, "true", "EX", ttl);
  }

  return res
    .status(200)
    .clearCookie("accessToken", getClearAuthCookieOptions())
    .json({
      success: true,
      message: "Logged out successfully",
    });
});

// ================= GOOGLE LOGIN =================

export const googleLogin = asyncHandler(async (req, res) => {
  const user = req.user;

  if (!user) {
    return redirectOAuthError(res, "google_auth_failed");
  }

  const token = generateAuthToken(user);

  user.lastLogin = new Date();
  await user.save();

  res.cookie("accessToken", token, getAuthCookieOptions());

  const url = new URL("/login", config.CLIENT_URL);
  url.searchParams.set("oauth", "success");
  return res.redirect(url.toString());
});

// ================= GOOGLE FAILURE CONTROLLER =================

export const googleFailure = (req, res) => {
  const reason = typeof req.query?.reason === "string" ? req.query.reason : "google_auth_failed";
  return redirectOAuthError(res, reason);
};

// ================= FORGOT PASSWORD =================

export const forgotPassword = asyncHandler(async (req, res) => {
  const email =
    typeof req.body?.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";

  // ================= VALIDATE EMAIL =================

  if (!email || !validator.isEmail(email)) {
    throw new ApiError(400, "Valid email is required");
  }

  // ================= GENERATE RESET TOKEN =================

  const resetToken = crypto.randomBytes(32).toString("hex");

  const hashedToken = crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");

  // ================= CREATE RESET URL =================

  const resetUrl = new URL("/reset-password", config.CLIENT_URL);

  resetUrl.searchParams.set("token", resetToken);

  // ================= FIND USER AND SAVE TOKEN =================

  const user = await userModel
    .findOneAndUpdate(
      {
        email,
        verified: true,
        status: "active",
      },
      {
        $set: {
          resetPasswordTokenHash: hashedToken,
          resetPasswordExpiresAt: new Date(Date.now() + 15 * 60 * 1000),
        },
      },
      {
        new: true,
      },
    )
    .select("_id email");

  // Same response for registered and unregistered users.

  const response = {
    success: true,
    message:
      "If your account exists, a password reset link will be sent to your email",
  };

  if (!user) {
    return res.status(200).json(response);
  }

  // ================= SEND EMAIL =================

  try {
    await sendEmail(
      user.email,

      "Reset Your FirstGear Password",

      `Reset your password using this link: ${resetUrl}`,

      `
        <h1>FirstGear Driving School</h1>

        <h2>Password Reset Request</h2>

        <p>
          We received a request to reset your password.
        </p>

        <p>
          Click the link below to create a new password.
        </p>

        <a href="${resetUrl}">
          Reset Password
        </a>

        <p>
          This link will expire in 15 minutes.
        </p>

        <p>
          If you did not request a password reset,
          please ignore this email.
        </p>
      `,
    );
  } catch (error) {
    // Remove only the token generated by this request.

    await userModel.updateOne(
      {
        _id: user._id,
        resetPasswordTokenHash: hashedToken,
      },
      {
        $unset: {
          resetPasswordTokenHash: 1,
          resetPasswordExpiresAt: 1,
        },
      },
    );

    console.error("Password reset email failed");
  }

  return res.status(200).json(response);
});

// ================= RESET PASSWORD =================

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password, confirmPassword } = req.body ?? {};

  // ================= VALIDATE TOKEN =================

  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
    throw new ApiError(400, "Invalid reset token");
  }

  // ================= VALIDATE PASSWORD =================

  if (
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    throw new ApiError(
      400,
      "Password must be at least 8 characters and at most 72 bytes",
    );
  }

  // ================= CONFIRM PASSWORD =================

  if (password !== confirmPassword) {
    throw new ApiError(400, "Passwords do not match");
  }

  // ================= HASH RECEIVED TOKEN =================

  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  // ================= FIND VALID USER =================

  const user = await userModel
    .findOne({
      resetPasswordTokenHash: hashedToken,

      resetPasswordExpiresAt: {
        $gt: new Date(),
      },

      verified: true,
      status: "active",
    })
    .select("_id");

  if (!user) {
    throw new ApiError(400, "Password reset token is invalid or expired");
  }

  // ================= HASH NEW PASSWORD =================

  const hashedPassword = await bcrypt.hash(password, config.BCRYPT_SALT_ROUNDS);

  // ================= UPDATE PASSWORD =================

  const result = await userModel.updateOne(
    {
      _id: user._id,

      resetPasswordTokenHash: hashedToken,

      resetPasswordExpiresAt: {
        $gt: new Date(),
      },

      verified: true,
      status: "active",
    },
    {
      $set: {
        password: hashedPassword,
      },

      $unset: {
        resetPasswordTokenHash: 1,
        resetPasswordExpiresAt: 1,
      },

      $inc: {
        tokenVersion: 1,
      },
    },
    {
      runValidators: true,
    },
  );

  // ================= PREVENT TOKEN REUSE =================

  if (result.modifiedCount !== 1) {
    throw new ApiError(400, "Password reset token is invalid or expired");
  }

  // ================= SUCCESS RESPONSE =================

  return res.status(200).json({
    success: true,
    message:
      "Password reset successfully. Please login with your new password.",
  });
});
