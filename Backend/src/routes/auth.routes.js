import express from "express";
import passport from "../services/passport.js";

import { limiter } from "../middlewares/rate.limiter.js";
import { authUser } from "../middlewares/auth.middleware.js";

import {
  register,
  login,
  verifyEmail,
  googleLogin,
  googleFailure,
  getme,
  logout
} from "../controllers/auth.controller.js";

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
  }),
);

// Google Callback
router.get(
  "/google/callback",
  passport.authenticate("google", {
    session: false,
    failureRedirect: "/api/auth/google/failure",
  }),
  googleLogin,
);

// Google Authentication Failure
router.get("/google/failure", googleFailure);

// Get Current User
router.get("/get-me", authUser, getme);

// Logout
router.post("/logout", authUser, logout);

export default router;
