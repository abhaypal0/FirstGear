import * as mockAuth from "./mockApi.js";

import {
  apiRequest,
} from "../../../services/api.js";

// =====================================
// AUTHENTICATION MODE
// =====================================

export const USE_LIVE_AUTH =
  import.meta.env.VITE_AUTH_MODE === "api";

export const DEMO_ACCOUNT =
  mockAuth.DEMO_ACCOUNT;

const STAFF_ROLES = [
  "owner",
  "admin",
];

let currentUser = null;

// =====================================
// USER ADAPTER
// =====================================

function normalizeUser(user) {
  if (!user) {
    return null;
  }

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

    schoolName:
      user.schoolName ||
      "FirstGear Driving School",
  };
}

function isStaff(user) {
  return Boolean(
    user &&
    STAFF_ROLES.includes(user.role)
  );
}

// =====================================
// CURRENT SESSION
// =====================================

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

  return isStaff(currentUser);
}

// =====================================
// RESTORE SESSION AFTER REFRESH
// =====================================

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

    currentUser =
      isStaff(user) ? user : null;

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

// =====================================
// OWNER LOGIN
// =====================================

export async function loginOwner({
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

  if (
    !cleanEmail ||
    !password
  ) {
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

  if (!isStaff(user)) {
    // The owner portal is staff-only.
    // A learner account must not become
    // an owner session.

    try {
      await apiRequest(
        "/auth/logout",
        {
          method: "POST",
        }
      );
    } catch {
      // Do not create a frontend session
      // even if server logout fails.
    }

    throw new Error(
      "Please sign in with an owner or administrator account. Learner dashboard access is not available yet."
    );
  }

  // Confirm that the cookie and backend
  // authentication middleware actually work.

  const session =
    await restoreAuthSession();

  if (!session) {
    throw new Error(
      "Login succeeded, but the server session could not be verified. Check the JWT and cookie configuration."
    );
  }

  return session;
}

// =====================================
// LEARNER REGISTRATION
// =====================================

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

// =====================================
// MOCK OWNER REGISTRATION
// =====================================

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

// =====================================
// LOGOUT
// =====================================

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