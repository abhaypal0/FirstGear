import * as mockAuth from "./mockApi.js";

import {
  apiRequest,
} from "../../../services/api.js";

export const USE_LIVE_AUTH =
  import.meta.env.VITE_AUTH_MODE === "api";

export const GOOGLE_AUTH_ENABLED =
  USE_LIVE_AUTH &&
  import.meta.env.VITE_GOOGLE_AUTH_ENABLED === "true";

export const DEMO_ACCOUNT =
  mockAuth.DEMO_ACCOUNT;

export const STAFF_ROLES = [
  "owner",
  "admin",
];

export const SUPPORTED_ROLES = [
  "owner",
  "admin",
  "learner",
  "instructor",
];

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "/api"
).replace(/\/+$/, "");

const GOOGLE_AUTH_URL = `${API_BASE_URL}/auth/google`;

let currentUser = null;

// ========================================
// NORMALIZE BACKEND USER
// ========================================

function normalizeUser(user) {
  if (!user) return null;

  const id = user.id || user._id;

  if (!id || !user.email) {
    return null;
  }

  return {
    id: String(id),

    name: user.name || "",

    email: user.email,

    phone: user.phone || "",

    role: user.role,

    avatar: user.avatar || "",

    verified: user.verified,

    status: user.status,

    schoolName:
      user.schoolName ||
      "FirstGear Driving School",
  };
}

function isSupportedUser(user) {
  return Boolean(
    user &&
    SUPPORTED_ROLES.includes(user.role) &&
    user.status !== "inactive" &&
    user.verified !== false
  );
}

// ========================================
// ROLE-BASED REDIRECTION
// ========================================

export function getRoleHome(
  user = getAuthSession()
) {
  switch (user?.role) {
    case "owner":
    case "admin":
      return "/dashboard";

    case "learner":
      return "/learner/dashboard";

    case "instructor":
      return "/instructor/dashboard";

    default:
      return "/";
  }
}

export function hasRole(...roles) {
  const user = getAuthSession();

  return Boolean(
    user &&
    roles.includes(user.role)
  );
}

// ========================================
// CURRENT SESSION
// ========================================

export function getAuthSession() {
  if (!USE_LIVE_AUTH) {
    return mockAuth.getAuthSession();
  }

  return currentUser;
}

export function isAuthenticated() {
  if (!USE_LIVE_AUTH) {
    return mockAuth.isAuthenticated();
  }

  return isSupportedUser(currentUser);
}

// ========================================
// RESTORE SESSION
// ========================================

export async function restoreAuthSession({
  signal,
} = {}) {
  if (!USE_LIVE_AUTH) {
    return mockAuth.getAuthSession();
  }

  try {
    const response = await apiRequest(
      "/auth/get-me",
      {
        signal,
      }
    );

    if (signal?.aborted) {
      return null;
    }

    const user = normalizeUser(
      response.user
    );

    currentUser = isSupportedUser(user)
      ? user
      : null;

    return currentUser;
  } catch (error) {
    if (
      error.name === "AbortError" ||
      signal?.aborted
    ) {
      throw error;
    }

    currentUser = null;

    if (
      error.status === 401 ||
      error.status === 403
    ) {
      return null;
    }

    throw error;
  }
}

// ========================================
// GOOGLE OAUTH
// ========================================

export function getGoogleAuthUrl() {
  if (!GOOGLE_AUTH_ENABLED) {
    throw new Error(
      "Google authentication is disabled."
    );
  }

  return GOOGLE_AUTH_URL;
}

export async function completeGoogleLogin({
  signal,
} = {}) {
  if (!GOOGLE_AUTH_ENABLED) {
    throw new Error(
      "Google authentication is disabled."
    );
  }

  const user = await restoreAuthSession({
    signal,
  });

  if (!user) {
    throw new Error(
      "Google session could not be verified. Make sure your account is registered, email verified, and the backend session is accessible to this frontend."
    );
  }

  return user;
}

// ========================================
// EMAIL / PASSWORD LOGIN
// ========================================

export async function loginUser({
  email,
  password,
}) {
  if (!USE_LIVE_AUTH) {
    return mockAuth.loginOwner({
      email,
      password,
    });
  }

  const cleanEmail = String(
    email || ""
  )
    .trim()
    .toLowerCase();

  if (!cleanEmail || !password) {
    throw new Error(
      "Email and password are required."
    );
  }

  currentUser = null;

  const response = await apiRequest(
    "/auth/login",
    {
      method: "POST",

      body: {
        email: cleanEmail,
        password,
      },
    }
  );

  const user = normalizeUser(
    response.user
  );

  if (!isSupportedUser(user)) {
    try {
      await apiRequest(
        "/auth/logout",
        {
          method: "POST",
        }
      );
    } catch {
      // No local session is created.
    }

    throw new Error(
      "This account does not have access to an available FirstGear portal."
    );
  }

  const session =
    await restoreAuthSession();

  if (!session) {
    throw new Error(
      "Login succeeded, but the server session could not be verified."
    );
  }

  return session;
}

// Backward compatibility

export async function loginOwner(
  credentials
) {
  return loginUser(credentials);
}

// ========================================
// LEARNER REGISTRATION
// ========================================

export async function registerLearner({
  name,
  phone,
  email,
  password,
}) {
  if (!USE_LIVE_AUTH) {
    throw new Error(
      "Learner registration requires API mode."
    );
  }

  const cleanName = String(
    name || ""
  ).trim();

  const cleanEmail = String(
    email || ""
  )
    .trim()
    .toLowerCase();

  const digits = String(
    phone || ""
  ).replace(/\D/g, "");

  const cleanPhone =
    digits.length === 12 &&
    digits.startsWith("91")
      ? digits.slice(2)
      : digits;

  if (!cleanName) {
    throw new Error(
      "Please enter your name."
    );
  }

  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      cleanEmail
    )
  ) {
    throw new Error(
      "Please enter a valid email address."
    );
  }

  if (
    !/^[6-9]\d{9}$/.test(
      cleanPhone
    )
  ) {
    throw new Error(
      "Please enter a valid 10-digit Indian mobile number."
    );
  }

  if (
    typeof password !== "string" ||
    password.length < 8 ||
    new TextEncoder()
      .encode(password).length > 72
  ) {
    throw new Error(
      "Password must be at least 8 characters and at most 72 bytes."
    );
  }

  return apiRequest(
    "/auth/register",
    {
      method: "POST",

      body: {
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        password,
      },
    }
  );
}

// ========================================
// OWNER REGISTRATION
// ========================================

export async function registerOwner(
  formData
) {
  if (USE_LIVE_AUTH) {
    throw new Error(
      "Owner accounts must be provisioned by the backend administrator."
    );
  }

  return mockAuth.registerOwner(
    formData
  );
}

// ========================================
// LOGOUT
// ========================================

export async function logoutOwner() {
  if (!USE_LIVE_AUTH) {
    return mockAuth.logoutOwner();
  }

  try {
    await apiRequest(
      "/auth/logout",
      {
        method: "POST",
      }
    );
  } catch (error) {
    if (
      error.status !== 401 &&
      error.status !== 403
    ) {
      throw error;
    }
  }

  currentUser = null;
}