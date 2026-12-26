import { useState } from "react";

import {
  motion as Motion,
  useReducedMotion,
} from "motion/react";

import {
  LoaderCircle,
} from "lucide-react";

import {
  GOOGLE_AUTH_ENABLED,
  startGoogleAuth,
} from "../services/googleAuth.js";

function GoogleIcon() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 48 48"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15z"
      />
      <path
        fill="#34A853"
        d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20.1 20.1 0 0 0 24 44z"
      />
      <path
        fill="#FBBC05"
        d="M12.6 27.5a12 12 0 0 1 0-7v-5.3H5.8a20 20 0 0 0 0 17.6z"
      />
      <path
        fill="#EA4335"
        d="M24 12c3 0 5.6 1 7.7 3l5.8-5.8C34 6 29.5 4 24 4 16.1 4 9.2 8.5 5.8 15.2l6.8 5.3C14.2 15.6 18.7 12 24 12z"
      />
    </svg>
  );
}

export default function GoogleAuthButton({
  mode = "login",
}) {
  const reduced = useReducedMotion();

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const isRegister = mode === "register";

  async function handleGoogleAuth() {
    if (loading || !GOOGLE_AUTH_ENABLED) return;

    setLoading(true);
    setError("");

    try {
      startGoogleAuth();
    } catch (err) {
      setError(
        err.message || "Unable to connect to Google."
      );

      setLoading(false);
    }
  }

  return (
    <div className="mt-6 space-y-4">

      {/* DIVIDER */}

      <div className="flex items-center gap-4">

        <div className="h-px flex-1 bg-[#E5E7EB]" />

        <span className="text-xs font-medium text-[#6B7280]">
          {isRegister
            ? "Already registered?"
            : "Or continue with"}
        </span>

        <div className="h-px flex-1 bg-[#E5E7EB]" />

      </div>

      {/* GOOGLE BUTTON */}

      <Motion.button
        type="button"
        onClick={handleGoogleAuth}
        disabled={loading || !GOOGLE_AUTH_ENABLED}
        whileHover={
          reduced || !GOOGLE_AUTH_ENABLED
            ? undefined
            : { y: -2 }
        }
        whileTap={
          reduced || !GOOGLE_AUTH_ENABLED
            ? undefined
            : { scale: 0.98 }
        }
        transition={{ duration: 0.18 }}
        className="group flex min-h-13 w-full items-center justify-center gap-3 rounded-xl border border-[#E5E7EB] bg-white px-5 py-3 text-sm font-semibold text-[#16181D] shadow-sm transition-colors hover:border-[#FFB800]/60 hover:bg-[#F8F9FB] disabled:cursor-not-allowed disabled:opacity-60"
      >

        {loading ? (
          <LoaderCircle
            size={21}
            className="motion-safe:animate-spin"
          />
        ) : (
          <GoogleIcon />
        )}

        {loading
          ? "Connecting to Google..."
          : "Continue with Google"}

      </Motion.button>

      {!GOOGLE_AUTH_ENABLED && (
        <p className="text-center text-xs leading-5 text-[#6B7280]">
          Google sign-in is temporarily unavailable.
          Please continue with email.
        </p>
      )}

      {isRegister && GOOGLE_AUTH_ENABLED && (
        <p className="text-center text-xs leading-5 text-[#6B7280]">
          Register and verify your email before
          connecting your Google account.
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-[#E5484D]/10 p-3 text-center text-xs text-[#E5484D]"
        >
          {error}
        </p>
      )}

    </div>
  );
}