import {
  apiRequest,
} from "../../../services/api.js";

import {
  USE_LIVE_AUTH,
} from "./api.js";

// ========================================
// RESET TOKEN VALIDATION
// ========================================

export function isValidResetToken(token) {
  return (
    typeof token === "string" &&
    /^[a-f0-9]{64}$/.test(token)
  );
}

// ========================================
// PASSWORD VALIDATION
// ========================================

export function validatePassword(password) {
  if (typeof password !== "string") {
    return "Please enter a password.";
  }

  if (password.length < 8) {
    return "Password must be at least 8 characters.";
  }

  if (
    new TextEncoder()
      .encode(password).length > 72
  ) {
    return "Password must not exceed 72 bytes.";
  }

  return "";
}

// ========================================
// FORGOT PASSWORD
// ========================================

export async function requestPasswordReset(
  email,
  { signal } = {}
) {
  if (!USE_LIVE_AUTH) {
    throw new Error(
      "Password recovery requires live API mode."
    );
  }

  const cleanEmail = String(
    email || ""
  )
    .trim()
    .toLowerCase();

  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      cleanEmail
    )
  ) {
    throw new Error(
      "Please enter a valid email address."
    );
  }

  return apiRequest(
    "/auth/forgot-password",
    {
      method: "POST",

      body: {
        email: cleanEmail,
      },

      signal,
    }
  );
}

// ========================================
// RESET PASSWORD
// ========================================

export async function resetPassword({
  token,
  password,
  confirmPassword,
  signal,
}) {
  if (!USE_LIVE_AUTH) {
    throw new Error(
      "Password recovery requires live API mode."
    );
  }

  if (!isValidResetToken(token)) {
    throw new Error(
      "This password reset link is invalid. Request a new link."
    );
  }

  const validationError =
    validatePassword(password);

  if (validationError) {
    throw new Error(
      validationError
    );
  }

  if (password !== confirmPassword) {
    throw new Error(
      "Passwords do not match."
    );
  }

  return apiRequest(
    "/auth/reset-password",
    {
      method: "POST",

      body: {
        token,

        password,

        confirmPassword,
      },

      signal,
    }
  );
}