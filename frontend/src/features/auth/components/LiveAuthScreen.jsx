import {
  useEffect,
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
  UserRound,
  LockKeyhole,
  Mail,
  Phone,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  LoaderCircle,
} from "lucide-react";

import FirstGearLogo from "./FirstGearLogo.jsx";

import GoogleAuthButton from "./GoogleAuthButton.jsx";

import {
  BrandPanel,
  AnimatedField,
  AuthTabs,
} from "./AuthScreen.jsx";

import {
  loginUser,
  registerLearner,
  getRoleHome,
  completeGoogleLogin,
} from "../services/api.js";

const OAUTH_ERROR_MESSAGES = {
  google_auth_failed: "Google sign-in failed. Please try again.",
  google_cancelled: "Google sign-in was cancelled.",
  invalid_oauth_state: "Your sign-in session expired. Please try again.",
  google_profile_incomplete: "Google did not provide a valid email address.",
  google_email_unverified: "Your Google email address must be verified.",
  account_not_registered: "No FirstGear account found for this email. Please register first.",
  email_unverified: "Please verify your FirstGear email address before signing in.",
  account_inactive: "Your account is inactive. Please contact administration.",
  google_account_mismatch: "This account is linked to a different Google profile.",
  google_link_conflict: "Unable to link this Google account. Please try again.",
  google_already_linked: "This Google account is already linked to another user.",
  oauth_service_unavailable: "Google sign-in is temporarily unavailable. Please try again shortly.",
};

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

  const [searchParams, setSearchParams] =
    useSearchParams();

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

  useEffect(() => {
    const oauthStatus = searchParams.get("oauth");
    const oauthError = searchParams.get("oauth_error");

    if (oauthError) {
      setError(
        OAUTH_ERROR_MESSAGES[oauthError] ||
          OAUTH_ERROR_MESSAGES.google_auth_failed
      );
      const next = new URLSearchParams(searchParams);
      next.delete("oauth_error");
      setSearchParams(next, { replace: true });
      return;
    }

    if (oauthStatus === "success") {
      const controller = new AbortController();
      setSubmitting(true);
      setError("");

      completeGoogleLogin({ signal: controller.signal })
        .then((user) => {
          navigate(getRoleHome(user), { replace: true });
        })
        .catch((err) => {
          if (err.name === "AbortError") return;
          setError(
            err.message ||
              "Google sign-in could not be completed. Please try again."
          );
          const next = new URLSearchParams(searchParams);
          next.delete("oauth");
          setSearchParams(next, { replace: true });
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setSubmitting(false);
          }
        });

      return () => controller.abort();
    }
  }, [navigate, searchParams, setSearchParams]);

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
              <GoogleAuthButton mode={mode} />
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