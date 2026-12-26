import {
  useState,
} from "react";

import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import {
  LockKeyhole,
  ShieldCheck,
  Check,
  Circle,
  AlertTriangle,
  ArrowRight,
  RotateCcw,
} from "lucide-react";

import PasswordRecoveryLayout, {
  RecoveryError,
  RecoverySubmit,
  RecoverySuccess,
} from "../components/PasswordRecoveryLayout.jsx";

import {
  AnimatedField,
} from "../components/AuthScreen.jsx";

import {
  isAuthenticated,
} from "../services/api.js";

import {
  isValidResetToken,
  validatePassword,
  resetPassword,
} from "../services/passwordRecoveryApi.js";

// ========================================
// PASSWORD REQUIREMENT INDICATOR
// ========================================

function PasswordRequirements({
  password,
  confirmPassword,
}) {
  const reducedMotion =
    useReducedMotion();

  const byteLength =
    new TextEncoder()
      .encode(password).length;

  const requirements = [
    {
      label: "At least 8 characters",

      passed:
        password.length >= 8,
    },

    {
      label: "No more than 72 bytes",

      passed:
        password.length > 0 &&
        byteLength <= 72,
    },

    {
      label: "Passwords match",

      passed:
        confirmPassword.length > 0 &&
        password === confirmPassword,
    },
  ];

  const completed =
    requirements.filter(
      (item) => item.passed
    ).length;

  const allPassed =
    completed === requirements.length;

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#16181D]">
          Password requirements
        </p>

        <span className="text-xs text-[#6B7280]">
          {completed}/{requirements.length}
        </span>
      </div>

      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#E5E7EB]">
        <motion.div
          initial={false}
          animate={{
            width: `${
              completed /
              requirements.length *
              100
            }%`,
          }}
          transition={{
            duration:
              reducedMotion ? 0 : 0.2,
          }}
          className={`h-full rounded-full ${
            allPassed
              ? "bg-[#1FA971]"
              : "bg-[#FFB800]"
          }`}
        />
      </div>

      <div className="mt-4 space-y-3">
        {requirements.map(
          ({
            label,
            passed,
          }) => (
            <div
              key={label}
              className="flex items-center gap-2"
            >
              <motion.div
                initial={false}
                animate={{
                  scale: passed
                    ? 1.05
                    : 1,
                }}
                transition={{
                  duration:
                    reducedMotion ? 0 : 0.15,
                }}
                className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${
                  passed
                    ? "bg-[#1FA971]/10 text-[#1FA971]"
                    : "text-[#9CA3AF]"
                }`}
              >
                {passed ? (
                  <Check size={13} />
                ) : (
                  <Circle size={13} />
                )}
              </motion.div>

              <span
                className={`text-xs ${
                  passed
                    ? "text-[#146C48]"
                    : "text-[#6B7280]"
                }`}
              >
                {label}
              </span>
            </div>
          )
        )}
      </div>
    </div>
  );
}

// ========================================
// INVALID TOKEN STATE
// ========================================

function InvalidResetLink() {
  return (
    <div className="rounded-3xl border border-[#E5484D]/20 bg-white p-6 text-center shadow-sm">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#E5484D]/10 text-[#E5484D]">
        <AlertTriangle size={30} />
      </div>

      <h2 className="mt-5 font-heading text-xl font-semibold">
        Invalid reset link
      </h2>

      <p className="mt-3 text-sm leading-6 text-[#6B7280]">
        This password reset link is missing
        a valid token. Please request a
        new password reset email.
      </p>

      <Link
        to="/forgot-password"
        replace
        className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-[#FFB800] px-5 py-3.5 text-sm font-semibold text-[#16181D]"
      >
        <RotateCcw size={17} />

        Request new link
      </Link>

      <Link
        to="/login"
        replace
        className="mt-4 inline-block text-sm text-[#6B7280] hover:text-[#16181D]"
      >
        Return to login
      </Link>
    </div>
  );
}

// ========================================
// MAIN PAGE
// ========================================

export default function ResetPassword() {
  const navigate =
    useNavigate();

  const [searchParams] =
    useSearchParams();

  const reducedMotion =
    useReducedMotion();

  const token =
    searchParams.get("token") || "";

  const validToken =
    isValidResetToken(token);

  const [password, setPassword] =
    useState("");

  const [
    confirmPassword,
    setConfirmPassword,
  ] = useState("");

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState(false);

  const [successMessage, setSuccessMessage] =
    useState("");

  const canSubmit =
    validToken &&
    !validatePassword(password) &&
    password === confirmPassword &&
    confirmPassword.length > 0;

  // ========================================
  // SUBMIT NEW PASSWORD
  // ========================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading || success) return;

    setError("");

    if (!validToken) {
      setError(
        "Invalid password reset link."
      );

      return;
    }

    const validationError =
      validatePassword(password);

    if (validationError) {
      setError(validationError);
      return;
    }

    if (
      password !== confirmPassword
    ) {
      setError(
        "Passwords do not match."
      );

      return;
    }

    setLoading(true);

    try {
      const result =
        await resetPassword({
          token,

          password,

          confirmPassword,
        });

      setSuccessMessage(
        result.message ||
          "Your password has been reset successfully."
      );

      // Remove sensitive form values.

      setPassword("");
      setConfirmPassword("");

      setSuccess(true);

      // Remove the consumed token from the URL.
      // Replace instead of creating a new
      // browser history entry.

      navigate(
        "/reset-password",
        {
          replace: true,
        }
      );
    } catch (error) {
      setError(
        error.message ||
          "Unable to reset your password."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <PasswordRecoveryLayout
      title={
        success
          ? "You're ready to go."
          : "Create a new password."
      }
      description={
        success
          ? "Your password has been updated. Sign in with your new credentials."
          : "Choose a new password to securely access your FirstGear account."
      }
      icon={LockKeyhole}
    >
      <AnimatePresence
        mode="wait"
        initial={false}
      >
        {success ? (
          <motion.div
            key="reset-success"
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
              title="Password reset successfully"
              description={successMessage}
            >
              <Link
                replace
                to={
                  isAuthenticated()
                    ? "/logout"
                    : "/login"
                }
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFB800] px-5 py-3.5 text-sm font-semibold text-[#16181D] transition hover:bg-[#F0AD00]"
              >
                Continue to login

                <ArrowRight size={19} />
              </Link>
            </RecoverySuccess>
          </motion.div>
        ) : !validToken ? (
          <motion.div
            key="invalid-token"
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
            transition={{
              duration: 0.2,
            }}
          >
            <InvalidResetLink />
          </motion.div>
        ) : (
          <motion.form
            key="reset-form"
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
              label="New password"
              name="newPassword"
              type="password"
              icon={LockKeyhole}
              value={password}
              onChange={(event) => {
                setPassword(
                  event.target.value
                );

                setError("");
              }}
              placeholder="Enter new password"
              autoComplete="new-password"
              minLength={8}
              disabled={loading}
              index={0}
            />

            <AnimatedField
              label="Confirm new password"
              name="confirmNewPassword"
              type="password"
              icon={LockKeyhole}
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(
                  event.target.value
                );

                setError("");
              }}
              placeholder="Re-enter new password"
              autoComplete="new-password"
              minLength={8}
              disabled={loading}
              index={1}
            />

            <PasswordRequirements
              password={password}
              confirmPassword={
                confirmPassword
              }
            />

            <RecoveryError
              message={error}
            />

            <RecoverySubmit
              loading={loading}
              disabled={!canSubmit}
              label="Reset password"
              loadingLabel="Updating password..."
            />

            <div className="flex items-start gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
              <ShieldCheck
                size={22}
                className="shrink-0 text-[#6B7280]"
              />

              <p className="text-xs leading-6 text-[#6B7280]">
                This reset link can only be
                used once. Its validity and
                expiration are verified by
                the FirstGear server.
              </p>
            </div>

            <p className="text-center text-xs text-[#6B7280]">
              Link expired or not working?
              {" "}

              <Link
                to="/forgot-password"
                replace
                className="font-semibold text-[#16181D] underline decoration-[#FFB800] underline-offset-4"
              >
                Request a new link
              </Link>
            </p>
          </motion.form>
        )}
      </AnimatePresence>
    </PasswordRecoveryLayout>
  );
}