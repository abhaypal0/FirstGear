import {
  useEffect,
  useState,
} from "react";

import {
  Link,
} from "react-router-dom";

import {
  Mail,
  ArrowRight,
  RefreshCw,
  ShieldCheck,
  Clock3,
} from "lucide-react";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import PasswordRecoveryLayout, {
  RecoveryError,
  RecoverySubmit,
  RecoverySuccess,
} from "../components/PasswordRecoveryLayout.jsx";

import {
  AnimatedField,
} from "../components/AuthScreen.jsx";

import {
  requestPasswordReset,
} from "../services/passwordRecoveryApi.js";

// ========================================
// MAIN PAGE
// ========================================

export default function ForgotPassword() {
  const reducedMotion =
    useReducedMotion();

  const [email, setEmail] =
    useState("");

  const [
    submittedEmail,
    setSubmittedEmail,
  ] = useState("");

  const [loading, setLoading] =
    useState(false);

  const [success, setSuccess] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  const [resendAt, setResendAt] =
    useState(0);

  const [now, setNow] =
    useState(Date.now);

  const cooldown = Math.max(
    0,
    Math.ceil(
      (resendAt - now) / 1000
    )
  );

  // ========================================
  // RESEND TIMER
  // ========================================

  useEffect(() => {
    if (!resendAt) return;

    const timer = window.setInterval(
      () => {
        const currentTime =
          Date.now();

        setNow(currentTime);

        if (currentTime >= resendAt) {
          window.clearInterval(timer);
        }
      },
      1000
    );

    return () =>
      window.clearInterval(timer);
  }, [resendAt]);

  // ========================================
  // SEND RESET EMAIL
  // ========================================

  async function sendResetLink(
    targetEmail
  ) {
    if (loading || cooldown > 0) {
      return;
    }

    setError("");
    setLoading(true);

    try {
      const cleanEmail =
        targetEmail.trim().toLowerCase();

      const result =
        await requestPasswordReset(
          cleanEmail
        );

      setSubmittedEmail(
        cleanEmail
      );

      setMessage(
        result.message ||
          "If your account exists, a password reset link will be sent to your email."
      );

      setSuccess(true);

      const currentTime =
        Date.now();

      setNow(currentTime);

      setResendAt(
        currentTime + 60000
      );
    } catch (error) {
      setError(
        error.message ||
          "Unable to process your request."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    sendResetLink(email);
  }

  function changeEmail() {
    setSuccess(false);
    setMessage("");
    setError("");
  }

  return (
    <PasswordRecoveryLayout
      title={
        success
          ? "Check your inbox."
          : "Forgot password?"
      }
      description={
        success
          ? "Follow the password recovery instructions sent to your registered email, if the account is eligible."
          : "Enter your registered email address and we'll help you recover your FirstGear account."
      }
      icon={Mail}
    >
      <AnimatePresence
        mode="wait"
        initial={false}
      >
        {success ? (
          <motion.div
            key="request-success"
            initial={
              reducedMotion
                ? false
                : {
                    opacity: 0,
                    y: 8,
                  }
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
            exit={{
              opacity: 0,
            }}
            transition={{
              duration: 0.2,
            }}
          >
            <RecoverySuccess
              title="Reset request received"
              description={message}
            >
              <div className="break-all rounded-xl bg-[#F6F7F9] px-3 py-3 text-sm font-medium">
                {submittedEmail}
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-[#E5E7EB] p-3 text-left text-xs leading-5 text-[#6B7280]">
                <Clock3
                  size={18}
                  className="shrink-0"
                />

                Password reset links expire
                after 15 minutes. Check your
                spam folder if you cannot
                find the email.
              </div>

              <RecoveryError
                message={error}
              />

              <button
                type="button"
                disabled={
                  loading ||
                  cooldown > 0
                }
                onClick={() =>
                  sendResetLink(
                    submittedEmail
                  )
                }
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3.5 text-sm font-semibold transition hover:bg-[#F6F7F9] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw
                  size={17}
                  className={
                    loading
                      ? "animate-spin"
                      : ""
                  }
                />

                {loading
                  ? "Processing..."
                  : cooldown > 0
                    ? `Resend in ${cooldown}s`
                    : "Resend reset link"}
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={changeEmail}
                className="w-full py-2 text-xs font-medium text-[#6B7280] transition hover:text-[#16181D] disabled:opacity-50"
              >
                Use a different email
              </button>

              <Link
                to="/login"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFB800] px-4 py-3.5 text-sm font-semibold text-[#16181D] transition hover:bg-[#F0AD00]"
              >
                Return to login

                <ArrowRight size={18} />
              </Link>
            </RecoverySuccess>
          </motion.div>
        ) : (
          <motion.form
            key="request-form"
            onSubmit={handleSubmit}
            aria-busy={loading}
            initial={
              reducedMotion
                ? false
                : {
                    opacity: 0,
                    y: 8,
                  }
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
            exit={{
              opacity: 0,
            }}
            transition={{
              duration: 0.2,
            }}
            className="space-y-5"
          >
            <AnimatedField
              label="Registered email address"
              name="recoveryEmail"
              type="email"
              icon={Mail}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError("");
              }}
              placeholder="you@example.com"
              autoComplete="email"
              disabled={loading}
            />

            <RecoveryError
              message={error}
            />

            <RecoverySubmit
              loading={loading}
              disabled={
                !email.trim() ||
                cooldown > 0
              }
              label={
                cooldown > 0
                  ? `Try again in ${cooldown}s`
                  : "Send reset link"
              }
              loadingLabel="Processing request..."
            />

            <div className="flex items-start gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
              <ShieldCheck
                size={22}
                className="shrink-0 text-[#6B7280]"
              />

              <p className="text-xs leading-6 text-[#6B7280]">
                For your security, password
                recovery uses a one-time
                reset link. Your existing
                password will not be changed
                until you complete the
                reset process.
              </p>
            </div>

            <p className="text-center text-sm text-[#6B7280]">
              Remember your password?
              {" "}

              <Link
                to="/login"
                className="font-semibold text-[#16181D] underline decoration-[#FFB800] underline-offset-4"
              >
                Sign in
              </Link>
            </p>
          </motion.form>
        )}
      </AnimatePresence>
    </PasswordRecoveryLayout>
  );
}