
import express from "express";
import jwt from "jsonwebtoken";
import passport from "../config/passport.js";

import { limiter } from "../middleware/rate.limiter.js";
import {authUser} from "../middleware/auth.middleware.js"
import {
  register,
  login,
  verifyEmail,
  getme,
  logout
} from "../controller/auth.controller.js";

const router = express.Router();

// Register
router.post("/register", limiter, register);

// Login
router.post("/login", limiter, login);

// Verify Email
router.get("/verify-email", verifyEmail);

// Google Authentication
router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
    session: false,
  })
);

// Google Callback
router.get(
  "/google/callback",
  passport.authenticate("google", {
    session: false,
    failureRedirect: "/api/auth/google/failure",
  }),
  (req, res) => {
    const secret = process.env.SECRET_KEY || process.env.SECRET_URI;
    if (!secret) {
      return res.status(500).json({
        message: "Authentication secret is not configured.",
        success: false,
      });
    }

    const token = jwt.sign(
      { id: req.user._id },
      secret,
      { expiresIn: "7d" }
    );

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      message: "Google Login Successful",
      success: true,
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
      },
    });
  }
);

// Google Login Failure
router.get("/google/failure", (req, res) => {
  res.status(401).json({
    message: "Google Authentication Failed",
    success: false,
  });
});

router.get('/get-me',authUser,getme)
router.post('/logout',logout)

export default router;
