const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "/api"
).replace(/\/+$/, "");

export const GOOGLE_AUTH_ENABLED =
  import.meta.env.VITE_GOOGLE_AUTH_ENABLED === "true";

export function startGoogleAuth() {
  if (!GOOGLE_AUTH_ENABLED) {
    throw new Error(
      "Google authentication is temporarily unavailable."
    );
  }

  window.location.assign(
    `${API_BASE_URL}/auth/google`
  );
}