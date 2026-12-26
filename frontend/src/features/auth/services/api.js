const USERS_KEY = "firstgear-auth-users";
const SESSION_KEY = "firstgear-auth-session";

export const DEMO_ACCOUNT = {
  name: "Aarav Patil",
  schoolName: "FirstGear Driving School",
  email: "owner@firstgear.in",
  password: "FirstGear@123",
};

// =====================================
// STORAGE HELPERS
// =====================================

function getUsers() {
  try {
    const stored = localStorage.getItem(USERS_KEY);
    const users = stored ? JSON.parse(stored) : [];

    return Array.isArray(users) ? users : [];
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(
    USERS_KEY,
    JSON.stringify(users)
  );
}

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

// =====================================
// DEMO PASSWORD HASHING
// =====================================

function generateSalt() {
  const bytes = crypto.getRandomValues(
    new Uint8Array(16)
  );

  return Array.from(bytes)
    .map((byte) =>
      byte.toString(16).padStart(2, "0")
    )
    .join("");
}

async function hashPassword(password, salt) {
  const encoder = new TextEncoder();

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const result = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: encoder.encode(salt),
      iterations: 100000,
      hash: "SHA-256",
    },
    key,
    256
  );

  return Array.from(new Uint8Array(result))
    .map((byte) =>
      byte.toString(16).padStart(2, "0")
    )
    .join("");
}

// =====================================
// SESSION MANAGEMENT
// =====================================

function createSession(user) {
  const session = {
    id: user.id,
    name: user.name,
    email: user.email,
    schoolName: user.schoolName,
    role: "owner",
  };

  sessionStorage.setItem(
    SESSION_KEY,
    JSON.stringify(session)
  );

  return session;
}

export function getAuthSession() {
  try {
    const stored =
      sessionStorage.getItem(SESSION_KEY);

    if (!stored) {
      return null;
    }

    const session = JSON.parse(stored);

    return session?.email && session?.id
      ? session
      : null;
  } catch {
    return null;
  }
}

export function isAuthenticated() {
  return Boolean(getAuthSession());
}

// =====================================
// LOGIN
// =====================================

export async function loginOwner({
  email,
  password,
}) {
  // TODO: Replace mock login with Odoo authentication.
  // TODO: Manage authenticated sessions on the backend.

  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail || !password) {
    throw new Error(
      "Please enter your email and password."
    );
  }

  // Hackathon demo account.

  if (
    normalizedEmail === DEMO_ACCOUNT.email &&
    password === DEMO_ACCOUNT.password
  ) {
    return createSession({
      id: "OWNER-DEMO",
      name: DEMO_ACCOUNT.name,
      email: DEMO_ACCOUNT.email,
      schoolName: DEMO_ACCOUNT.schoolName,
    });
  }

  const user = getUsers().find(
    (item) => item.email === normalizedEmail
  );

  if (!user) {
    throw new Error(
      "Invalid email address or password."
    );
  }

  const passwordHash = await hashPassword(
    password,
    user.salt
  );

  if (user.passwordHash !== passwordHash) {
    throw new Error(
      "Invalid email address or password."
    );
  }

  return createSession(user);
}

// =====================================
// REGISTER
// =====================================

export async function registerOwner({
  name,
  schoolName,
  email,
  password,
}) {
  // TODO: Create owner and driving school records in Odoo.
  // TODO: Move password validation and storage to the backend.

  const normalizedEmail = normalizeEmail(email);

  if (
    !name.trim() ||
    !schoolName.trim() ||
    !normalizedEmail ||
    !password
  ) {
    throw new Error(
      "Please complete all required fields."
    );
  }

  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      normalizedEmail
    )
  ) {
    throw new Error(
      "Please enter a valid email address."
    );
  }

  if (password.length < 8) {
    throw new Error(
      "Password must contain at least 8 characters."
    );
  }

  const users = getUsers();

  const alreadyExists =
    normalizedEmail === DEMO_ACCOUNT.email ||
    users.some(
      (user) => user.email === normalizedEmail
    );

  if (alreadyExists) {
    throw new Error(
      "An account with this email already exists."
    );
  }

  const salt = generateSalt();

  const passwordHash = await hashPassword(
    password,
    salt
  );

  const newUser = {
    id: crypto.randomUUID(),
    name: name.trim(),
    schoolName: schoolName.trim(),
    email: normalizedEmail,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  saveUsers([...users, newUser]);

  return createSession(newUser);
}

// =====================================
// LOGOUT
// =====================================

export function logoutOwner() {
  // TODO: Invalidate the Odoo server session.

  sessionStorage.removeItem(SESSION_KEY);
}