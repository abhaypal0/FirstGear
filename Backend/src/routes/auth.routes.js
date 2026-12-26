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
  createOAuthState,
  consumeOAuthState,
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

router.get("/google", async (req, res, next) => {
  try {
    const state = await createOAuthState();
    return passport.authenticate("google", {
      scope: ["profile", "email"],
      session: false,
      state,
    })(req, res, next);
  } catch (error) {
    console.error("Failed to create OAuth state:", error.message);
    return res.redirect("/api/auth/google/failure?reason=oauth_service_unavailable");
  }
});

// ================= GOOGLE CALLBACK =================

router.get("/google/callback", async (req, res, next) => {
  if (req.query.error) {
    const reason =
      req.query.error === "access_denied"
        ? "google_cancelled"
        : "google_auth_failed";
    return res.redirect(`/api/auth/google/failure?reason=${reason}`);
  }

  let validState = false;
  try {
    validState = await consumeOAuthState(req.query.state);
  } catch (error) {
    console.error("Failed to verify OAuth state:", error.message);
    return res.redirect("/api/auth/google/failure?reason=oauth_service_unavailable");
  }

  if (!validState) {
    return res.redirect("/api/auth/google/failure?reason=invalid_oauth_state");
  }

  return passport.authenticate("google", { session: false }, (err, user, info) => {
    if (err) {
      console.error("Google OAuth Strategy Error:", err.message);
      return res.redirect("/api/auth/google/failure?reason=google_auth_failed");
    }

    if (!user) {
      const reason = info?.reason || "google_auth_failed";
      return res.redirect(
        `/api/auth/google/failure?reason=${encodeURIComponent(reason)}`,
      );
    }

    req.user = user;
    return googleLogin(req, res, next);
  })(req, res, next);
});

// ================= GOOGLE FAILURE =================

router.get("/google/failure", googleFailure);

// ================= CURRENT USER =================

router.get("/get-me", authUser, getme);

// ================= LOGOUT =================

router.post("/logout", authUser, logout);

export default router;
