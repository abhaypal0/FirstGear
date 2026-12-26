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
  logout,
  forgotPassword,
  resetPassword,
} from "../controllers/auth.controller.js";

const router = express.Router();

// ================= REGISTER =================

router.post("/register", limiter, register);

// ================= LOGIN =================

router.post("/login", limiter, login);

// ================= VERIFY EMAIL =================

router.get("/verify-email", verifyEmail);

// ================= FORGOT PASSWORD =================

router.post("/forgot-password", limiter, forgotPassword);

// ================= RESET PASSWORD =================

router.post("/reset-password", limiter, resetPassword);

// ================= GOOGLE AUTHENTICATION =================

router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
    session: false,
  }),
);

// ================= GOOGLE CALLBACK =================

router.get(
  "/google/callback",
  passport.authenticate("google", {
    session: false,
    failureRedirect: "/api/auth/google/failure",
  }),
  googleLogin,
);

// ================= GOOGLE FAILURE =================

router.get("/google/failure", googleFailure);

// ================= CURRENT USER =================

router.get("/get-me", authUser, getme);

// ================= LOGOUT =================

router.post("/logout", authUser, logout);

export default router;
