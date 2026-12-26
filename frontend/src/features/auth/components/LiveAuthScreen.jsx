import {
  useState,
} from "react";

import {
  Link,
  useNavigate,
} from "react-router-dom";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import {
  UserRound,
  LockKeyhole,
  Mail,
  Phone,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  LoaderCircle,
  ExternalLink,
  RefreshCw,
} from "lucide-react";

import FirstGearLogo from "./FirstGearLogo.jsx";

import {
  BrandPanel,
  AnimatedField,
  AuthTabs,
} from "./AuthScreen.jsx";

import {
  loginUser,
  registerLearner,
  getRoleHome,
  GOOGLE_AUTH_ENABLED,
  getGoogleAuthUrl,
  completeGoogleLogin,
} from "../services/api.js";

// ========================================
// GOOGLE LOGO
// ========================================

function GoogleIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 48 48"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M43.61 24.46c0-1.36-.12-2.66-.35-3.92H24v7.43h11a9.4 9.4 0 0 1-4.08 6.18v5.14h6.62c3.87-3.57 6.07-8.83 6.07-14.83z"
      />

      <path
        fill="#34A853"
        d="M24 44c5.51 0 10.13-1.82 13.51-4.71l-6.62-5.14c-1.82 1.22-4.14 1.94-6.89 1.94-5.33 0-9.84-3.6-11.45-8.44H5.73v5.3A20 20 0 0 0 24 44z"
      />

      <path
        fill="#FBBC05"
        d="M12.55 27.65a12 12 0 0 1 0-7.3v-5.3H5.73a20 20 0 0 0 0 17.9z"
      />

      <path
        fill="#EA4335"
        d="M24 11.91c3 0 5.69 1.03 7.82 3.07l5.87-5.87A19.2 19.2 0 0 0 24 4 20 20 0 0 0 5.73 15.05l6.82 5.3C14.16 15.51 18.67 11.91 24 11.91z"
      />
    </svg>
  );
}

// ========================================
// GOOGLE AUTHENTICATION
// ========================================

function GoogleAuthPanel({
  isRegister,
  disabled,
  onAuthenticated,
  onError,
  onStart,
}) {
  const reducedMotion =
    useReducedMotion();

  const [
    awaitingGoogle,
    setAwaitingGoogle,
  ] = useState(false);

  const [checking, setChecking] =
    useState(false);

  if (!GOOGLE_AUTH_ENABLED) {
    return null;
  }

  function handleGoogleAuth() {
    if (disabled || checking) return;

    try {
      onStart();

      const url =
        getGoogleAuthUrl();

      window.open(
        url,
        "_blank",
        "noopener,noreferrer"
      );

      setAwaitingGoogle(true);
    } catch (error) {
      onError(
        error.message ||
          "Unable to start Google authentication."
      );
    }
  }

  async function verifyGoogleSession() {
    if (checking || disabled) return;

    onStart();
    setChecking(true);

    try {
      const user =
        await completeGoogleLogin();

      onAuthenticated(user);
    } catch (error) {
      onError(
        error.message ||
          "Google authentication could not be verified."
      );
    } finally {
      setChecking(false);
    }
  }

  return (
    <motion.div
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
      className="mt-6 space-y-4"
    >
      <motion.button
        type="button"
        disabled={disabled || checking}
        onClick={handleGoogleAuth}
        whileHover={
          reducedMotion
            ? undefined
            : { y: -2 }
        }
        whileTap={
          reducedMotion
            ? undefined
            : { scale: 0.98 }
        }
        transition={{
          duration: 0.16,
        }}
        className="group relative flex h-14 w-full items-center justify-center gap-3 rounded-xl border border-[#E5E7EB] bg-white px-4 text-sm font-semibold text-[#16181D] shadow-sm transition-colors hover:border-[#FFB800] disabled:opacity-50"
      >
        <GoogleIcon />

        <span>
          {isRegister
            ? "Sign in with Google"
            : "Continue with Google"}
        </span>

        <ExternalLink
          size={16}
          className="absolute right-4 text-[#9CA3AF] transition group-hover:text-[#16181D]"
        />
      </motion.button>

      <AnimatePresence>
        {awaitingGoogle && (
          <motion.div
            initial={
              reducedMotion
                ? false
                : {
                    opacity: 0,
                    y: -5,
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
              duration: 0.18,
            }}
            className="rounded-xl border border-[#FFB800]/30 bg-[#FFB800]/5 p-4"
          >
            <p className="text-sm font-semibold">
              Complete your Google sign-in
            </p>

            <p className="mt-2 text-xs leading-5 text-[#6B7280]">
              Finish signing in through the
              Google tab, return here and verify
              your FirstGear session.
            </p>

            <button
              type="button"
              disabled={checking || disabled}
              onClick={verifyGoogleSession}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-[#16181D] px-4 py-3 text-xs font-semibold text-white transition hover:bg-[#30343B] disabled:opacity-50"
            >
              {checking ? (
                <LoaderCircle
                  size={16}
                  className="animate-spin"
                />
              ) : (
                <RefreshCw size={16} />
              )}

              {checking
                ? "Verifying session..."
                : "Continue after Google sign-in"}
            </button>

            <button
              type="button"
              disabled={checking}
              onClick={() =>
                setAwaitingGoogle(false)
              }
              className="mt-3 w-full text-center text-xs font-medium text-[#6B7280]"
            >
              Cancel
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {isRegister && (
        <p className="text-center text-xs leading-5 text-[#6B7280]">
          Google sign-in is available for
          existing verified accounts.
          New learners must register first.
        </p>
      )}

      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-[#E5E7EB]" />

        <span className="shrink-0 text-xs text-[#9CA3AF]">
          {isRegister
            ? "or register with email"
            : "or sign in with email"}
        </span>

        <div className="h-px flex-1 bg-[#E5E7EB]" />
      </div>
    </motion.div>
  );
}

// ========================================
// MAIN SCREEN
// ========================================

export default function LiveAuthScreen({
  mode = "login",
}) {
  const isRegister =
    mode === "register";

  const navigate =
    useNavigate();

  const reducedMotion =
    useReducedMotion();

  const [fields, setFields] =
    useState({
      name: "",
      phone: "",
      email: "",
      password: "",
      confirmPassword: "",
    });

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const [submitting, setSubmitting] =
    useState(false);

  function handleChange(event) {
    const { name, value } =
      event.target;

    setFields((previous) => ({
      ...previous,

      [name]: value,
    }));

    setError("");
  }

  function redirectUser(user) {
    navigate(
      getRoleHome(user),
      {
        replace: true,
      }
    );
  }

  // ========================================
  // EMAIL/PASSWORD AUTHENTICATION
  // ========================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting || success) return;

    setError("");

    if (
      isRegister &&
      fields.password !==
        fields.confirmPassword
    ) {
      setError(
        "Passwords do not match."
      );

      return;
    }

    setSubmitting(true);

    try {
      if (isRegister) {
        const result =
          await registerLearner({
            name: fields.name,

            phone: fields.phone,

            email: fields.email,

            password: fields.password,
          });

        setSuccess(
          result.message ||
            "Registration successful. Please verify your email."
        );

        setFields((previous) => ({
          ...previous,

          password: "",

          confirmPassword: "",
        }));
      } else {
        const user =
          await loginUser({
            email: fields.email,

            password: fields.password,
          });

        redirectUser(user);
      }
    } catch (error) {
      setError(
        error.message ||
          "Something went wrong."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-dvh bg-[#F8F9FB] text-[#16181D] lg:grid lg:grid-cols-2">
      <BrandPanel
        isRegister={isRegister}
      />

      <section className="flex min-h-dvh flex-col px-5 py-6 sm:px-10 lg:px-14">
        {/* MOBILE LOGO */}

        <div className="lg:hidden">
          <FirstGearLogo
            size={44}
            dark
            showTagline
          />
        </div>

        <div className="flex flex-1 items-center justify-center py-8">
          <div className="w-full max-w-[430px]">
            {/* HEADER */}

            <motion.div
              initial={
                reducedMotion
                  ? false
                  : {
                      opacity: 0,
                      y: 10,
                    }
              }
              animate={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                duration: 0.22,
              }}
              className="mb-7"
            >
              <motion.div
                initial={
                  reducedMotion
                    ? false
                    : {
                        scale: 0.9,
                      }
                }
                animate={{
                  scale: 1,
                }}
                transition={{
                  duration: 0.2,
                }}
                className="mb-5 grid h-13 w-13 place-items-center rounded-2xl border border-[#FFB800]/30 bg-[#FFB800]/10"
              >
                {isRegister ? (
                  <UserRound size={24} />
                ) : (
                  <LockKeyhole size={24} />
                )}
              </motion.div>

              <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
                {isRegister
                  ? "Start your journey."
                  : "Welcome back."}
              </h1>

              <p className="mt-3 text-sm leading-6 text-[#6B7280]">
                {isRegister
                  ? "Create your learner account and verify your email."
                  : "Sign in to access your FirstGear portal."}
              </p>
            </motion.div>

            <AuthTabs
              isRegister={isRegister}
            />

            {/* GOOGLE OAUTH */}

            {!success && (
              <GoogleAuthPanel
                key={mode}
                isRegister={isRegister}
                disabled={submitting}
                onAuthenticated={redirectUser}
                onError={setError}
                onStart={() =>
                  setError("")
                }
              />
            )}

            {/* REGISTRATION SUCCESS */}

            {success ? (
              <motion.div
                initial={
                  reducedMotion
                    ? false
                    : {
                        opacity: 0,
                        scale: 0.98,
                      }
                }
                animate={{
                  opacity: 1,
                  scale: 1,
                }}
                transition={{
                  duration: 0.22,
                }}
                className="mt-6 rounded-3xl border border-[#1FA971]/20 bg-white p-6 text-center shadow-sm"
              >
                <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#1FA971]/10 text-[#1FA971]">
                  <CheckCircle2 size={34} />
                </div>

                <h2 className="mt-5 font-heading text-xl font-bold">
                  Check your email
                </h2>

                <p
                  role="status"
                  className="mt-3 text-sm leading-6 text-[#6B7280]"
                >
                  {success}
                </p>

                <p className="mt-3 text-xs leading-5 text-[#6B7280]">
                  After verifying your email,
                  sign in using your password
                  or Google account.
                </p>

                <Link
                  to="/login"
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFB800] px-5 py-3.5 text-sm font-semibold"
                >
                  Continue to login

                  <ArrowRight size={18} />
                </Link>
              </motion.div>
            ) : (
              <form
                onSubmit={handleSubmit}
                aria-busy={submitting}
                className="mt-6 space-y-4"
              >
                {/* REGISTRATION FIELDS */}

                {isRegister && (
                  <>
                    <AnimatedField
                      label="Full name"
                      name="name"
                      icon={UserRound}
                      value={fields.name}
                      onChange={handleChange}
                      placeholder="Aarav Patil"
                      autoComplete="name"
                      disabled={submitting}
                      index={0}
                    />

                    <AnimatedField
                      label="Mobile number"
                      name="phone"
                      type="tel"
                      icon={Phone}
                      value={fields.phone}
                      onChange={handleChange}
                      placeholder="10-digit mobile number"
                      autoComplete="tel"
                      disabled={submitting}
                      index={1}
                    />
                  </>
                )}

                {/* EMAIL */}

                <AnimatedField
                  label="Email address"
                  name="email"
                  type="email"
                  icon={Mail}
                  value={fields.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  autoComplete={
                    isRegister
                      ? "email"
                      : "username"
                  }
                  disabled={submitting}
                  index={isRegister ? 2 : 0}
                />

                {/* PASSWORD */}

                <AnimatedField
                  label="Password"
                  name="password"
                  type="password"
                  icon={LockKeyhole}
                  value={fields.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  autoComplete={
                    isRegister
                      ? "new-password"
                      : "current-password"
                  }
                  minLength={
                    isRegister
                      ? 8
                      : undefined
                  }
                  disabled={submitting}
                  index={isRegister ? 3 : 1}
                />

                {/* NEW: FORGOT PASSWORD LINK */}

                {!isRegister && (
                  <motion.div
                    initial={
                      reducedMotion
                        ? false
                        : {
                            opacity: 0,
                            x: 5,
                          }
                    }
                    animate={{
                      opacity: 1,
                      x: 0,
                    }}
                    transition={{
                      duration: 0.18,
                    }}
                    className="flex justify-end"
                  >
                    <Link
                      to="/forgot-password"
                      className="text-xs font-semibold text-[#16181D] underline decoration-[#FFB800] underline-offset-4 transition hover:text-[#946800]"
                    >
                      Forgot password?
                    </Link>
                  </motion.div>
                )}

                {/* PASSWORD REQUIREMENTS */}

                {isRegister && (
                  <>
                    <div className="space-y-2">
                      <div className="h-1.5 overflow-hidden rounded-full bg-[#E5E7EB]">
                        <motion.div
                          animate={{
                            width: `${
                              Math.min(
                                fields.password.length / 8,
                                1
                              ) * 100
                            }%`,
                          }}
                          transition={{
                            duration:
                              reducedMotion ? 0 : 0.2,
                          }}
                          className={`h-full rounded-full ${
                            fields.password.length >= 8
                              ? "bg-[#1FA971]"
                              : "bg-[#FFB800]"
                          }`}
                        />
                      </div>

                      <p className="text-xs text-[#6B7280]">
                        At least 8 characters
                      </p>
                    </div>

                    <AnimatedField
                      label="Confirm password"
                      name="confirmPassword"
                      type="password"
                      icon={LockKeyhole}
                      value={fields.confirmPassword}
                      onChange={handleChange}
                      placeholder="Re-enter password"
                      autoComplete="new-password"
                      minLength={8}
                      disabled={submitting}
                      index={4}
                    />
                  </>
                )}

                {/* ERROR MESSAGE */}

                <AnimatePresence initial={false}>
                  {error && (
                    <motion.div
                      role="alert"
                      initial={
                        reducedMotion
                          ? false
                          : {
                              opacity: 0,
                              y: -5,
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
                        duration: 0.18,
                      }}
                      className="flex items-start gap-2 rounded-xl border border-[#E5484D]/20 bg-[#E5484D]/5 p-3 text-sm text-[#E5484D]"
                    >
                      <AlertTriangle
                        size={18}
                        className="shrink-0"
                      />

                      {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* SUBMIT BUTTON */}

                <motion.button
                  type="submit"
                  disabled={submitting}
                  whileTap={
                    reducedMotion
                      ? undefined
                      : { scale: 0.98 }
                  }
                  transition={{
                    duration: 0.15,
                  }}
                  className="flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-[#FFB800] font-semibold text-[#16181D] transition hover:bg-[#F0AD00] disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <LoaderCircle
                        size={19}
                        className="animate-spin"
                      />

                      {isRegister
                        ? "Creating account..."
                        : "Signing in..."}
                    </>
                  ) : (
                    <>
                      {isRegister
                        ? "Create learner account"
                        : "Sign in"}

                      <ArrowRight size={19} />
                    </>
                  )}
                </motion.button>
              </form>
            )}

            {/* INFORMATION */}

            {!success && (
              <>
                <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
                  <ShieldCheck
                    size={20}
                    className="shrink-0 text-[#6B7280]"
                  />

                  <p className="text-xs leading-5 text-[#6B7280]">
                    {isRegister
                      ? "Public registration creates a learner account. Owner and instructor accounts are provisioned separately."
                      : "Your account role is verified by the FirstGear backend. You will be redirected to the appropriate portal automatically."}
                  </p>
                </div>

                <p className="mt-6 text-center text-sm text-[#6B7280]">
                  {isRegister
                    ? "Already have an account?"
                    : "New learner?"}
                  {" "}

                  <Link
                    to={
                      isRegister
                        ? "/login"
                        : "/register"
                    }
                    className="font-semibold text-[#16181D] underline decoration-[#FFB800] underline-offset-4"
                  >
                    {isRegister
                      ? "Sign in"
                      : "Register now"}
                  </Link>
                </p>
              </>
            )}
          </div>
        </div>

        {/* FOOTER */}

        <footer className="flex items-center justify-between border-t border-[#E5E7EB] pt-5 text-xs text-[#6B7280]">
          <span>FirstGear</span>

          <span>API authentication</span>
        </footer>
      </section>
    </main>
  );
}