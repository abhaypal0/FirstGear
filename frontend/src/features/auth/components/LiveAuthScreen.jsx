import { useState } from "react";

import {
  Link,
  useNavigate,
} from "react-router-dom";

import {
  motion as Motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import {
  UserRound,
  LockKeyhole,
  Mail,
  Phone,
  ArrowRight,
  CircleAlert,
  CircleCheck,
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
  loginOwner,
  registerLearner,
} from "../services/api.js";

// =====================================
// LIVE AUTHENTICATION SCREEN
// =====================================

export default function LiveAuthScreen({
  mode = "login",
}) {
  const isRegister = mode === "register";

  const navigate = useNavigate();

  const reduceMotion = useReducedMotion();

  const [fields, setFields] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  const [submitting, setSubmitting] = useState(false);

  // =====================================
  // FORM HANDLERS
  // =====================================

  function handleChange(event) {
    const { name, value } = event.target;

    setFields((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting || success) {
      return;
    }

    setError("");

    if (
      isRegister &&
      fields.password !== fields.confirmPassword
    ) {
      setError("Passwords do not match.");

      return;
    }

    setSubmitting(true);

    try {
      if (isRegister) {
        const response = await registerLearner({
          name: fields.name,
          phone: fields.phone,
          email: fields.email,
          password: fields.password,
        });

        setSuccess(
          response.message ||
            "Registration successful. Please verify your email."
        );

        setFields((previous) => ({
          ...previous,
          password: "",
          confirmPassword: "",
        }));
      } else {
        await loginOwner({
          email: fields.email,
          password: fields.password,
        });

        navigate("/dashboard", {
          replace: true,
        });
      }
    } catch (error) {
      setError(
        error.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  // =====================================
  // PAGE LAYOUT
  // =====================================

  return (
    <main className="min-h-dvh bg-[#F8F9FB] text-[#16181D] lg:grid lg:grid-cols-2">

      {/* ANIMATED BRAND PANEL */}

      <BrandPanel isRegister={isRegister} />

      {/* AUTHENTICATION PANEL */}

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

            {/* ANIMATED PAGE HEADING */}

            <Motion.div
              initial={
                reduceMotion
                  ? false
                  : {
                      opacity: 0,
                      y: 12,
                    }
              }
              animate={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                duration: reduceMotion ? 0 : 0.22,
              }}
              className="mb-7"
            >

              <div className="mb-5 grid h-13 w-13 place-items-center rounded-2xl border border-[#FFB800]/30 bg-[#FFB800]/10">

                {isRegister ? (
                  <UserRound size={24} />
                ) : (
                  <LockKeyhole size={24} />
                )}

              </div>

              <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">

                {isRegister
                  ? "Start your journey."
                  : "Welcome back."}

              </h1>

              <p className="mt-3 text-sm leading-6 text-[#6B7280]">

                {isRegister
                  ? "Create your learner account and verify your email."
                  : "Sign in with your owner or administrator account."}

              </p>

            </Motion.div>

            {/* LOGIN / REGISTER TABS */}

            <AuthTabs
              isRegister={isRegister}
            />

            {/* SUCCESSFUL REGISTRATION */}

            {success ? (
              <Motion.div
                initial={
                  reduceMotion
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
                  duration: reduceMotion ? 0 : 0.22,
                }}
                className="mt-6 rounded-3xl border border-[#1FA971]/20 bg-white p-6 text-center shadow-sm"
              >

                <Motion.div
                  initial={
                    reduceMotion
                      ? false
                      : { scale: 0.85 }
                  }
                  animate={{ scale: 1 }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.2,
                  }}
                  className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#1FA971]/10 text-[#1FA971]"
                >

                  <CircleCheck size={34} />

                </Motion.div>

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
                  Follow the verification link sent to your email.
                  The staff dashboard requires an owner
                  or administrator account.
                </p>

                <Link
                  to="/"
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFB800] px-4 py-3.5 text-sm font-semibold"
                >

                  Return to homepage

                  <ArrowRight size={18} />

                </Link>

              </Motion.div>
            ) : (

              <>

                {/* AUTHENTICATION FORM */}

                <form
                  onSubmit={handleSubmit}
                  aria-busy={submitting}
                  className="mt-6 space-y-4"
                >

                  {/* REGISTRATION NAME AND PHONE */}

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

                  {/* EMAIL FIELD */}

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

                  {/* PASSWORD FIELD */}

                  <AnimatedField
                    label="Password"
                    name="password"
                    type="password"
                    icon={LockKeyhole}
                    value={fields.password}
                    onChange={handleChange}
                    placeholder="Enter password"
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

                  {/* REGISTRATION PASSWORD VALIDATION */}

                  {isRegister && (
                    <>

                      <div className="space-y-2">

                        <div
                          role="progressbar"
                          aria-label="Minimum password length progress"
                          aria-valuemin={0}
                          aria-valuemax={8}
                          aria-valuenow={
                            Math.min(fields.password.length, 8)
                          }
                          className="h-1.5 overflow-hidden rounded-full bg-[#E5E7EB]"
                        >

                          <Motion.div
                            animate={{
                              width: `${
                                Math.min(
                                  fields.password.length / 8,
                                  1
                                ) * 100
                              }%`,
                            }}
                            transition={{
                              duration: reduceMotion ? 0 : 0.2,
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

                  {/* ANIMATED ERROR MESSAGE */}

                  <AnimatePresence initial={false}>

                    {error && (
                      <Motion.div
                        role="alert"
                        initial={
                          reduceMotion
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
                          duration: reduceMotion ? 0 : 0.18,
                        }}
                        className="flex items-start gap-2 rounded-xl border border-[#E5484D]/20 bg-[#E5484D]/5 p-3 text-sm text-[#E5484D]"
                      >

                        <CircleAlert
                          size={18}
                          className="mt-0.5 shrink-0"
                        />

                        {error}

                      </Motion.div>
                    )}

                  </AnimatePresence>

                  {/* PRIMARY SUBMIT BUTTON */}

                  <Motion.button
                    type="submit"
                    disabled={submitting}
                    whileHover={
                      reduceMotion || submitting
                        ? undefined
                        : { y: -2 }
                    }
                    whileTap={
                      reduceMotion || submitting
                        ? undefined
                        : { scale: 0.98 }
                    }
                    transition={{
                      duration: 0.18,
                    }}
                    className="flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-[#FFB800] font-semibold text-[#16181D] transition-colors hover:bg-[#F0AD00] disabled:cursor-not-allowed disabled:opacity-60"
                  >

                    {submitting ? (
                      <>

                        <LoaderCircle
                          size={19}
                          className="motion-safe:animate-spin"
                        />

                        {isRegister
                          ? "Creating account..."
                          : "Signing in..."}

                      </>
                    ) : (
                      <>

                        {isRegister
                          ? "Create learner account"
                          : "Sign in to dashboard"}

                        <ArrowRight size={19} />

                      </>
                    )}

                  </Motion.button>

                </form>

                {/* GOOGLE AUTHENTICATION */}

                <Motion.div
                  initial={
                    reduceMotion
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
                    duration: reduceMotion ? 0 : 0.2,
                  }}
                >

                  <fieldset disabled={submitting}>

                    <GoogleAuthButton
                      mode={
                        isRegister
                          ? "register"
                          : "login"
                      }
                    />

                  </fieldset>

                  {isRegister && (
                    <p className="mt-3 text-center text-xs leading-5 text-[#6B7280]">
                      Google sign-in is intended for existing verified
                      staff accounts. New learners must complete
                      registration and email verification first.
                    </p>
                  )}

                </Motion.div>

              </>
            )}

            {/* AUTHENTICATION INFORMATION */}

            {!success && (
              <Motion.div
                initial={
                  reduceMotion
                    ? false
                    : {
                        opacity: 0,
                        y: 5,
                      }
                }
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                transition={{
                  duration: reduceMotion ? 0 : 0.18,
                }}
                className="mt-6 flex items-start gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4"
              >

                <ShieldCheck
                  size={20}
                  className="mt-0.5 shrink-0 text-[#6B7280]"
                />

                <p className="text-xs leading-5 text-[#6B7280]">

                  {isRegister
                    ? "Learner registration requires email verification. Owner and administrator accounts are provisioned separately."
                    : "Staff access is verified by the FirstGear backend."}

                </p>

              </Motion.div>
            )}

            {/* AUTHENTICATION SWITCH */}

            {!success && (
              <p className="mt-6 text-center text-sm text-[#6B7280]">

                {isRegister
                  ? "Already have a staff account?"
                  : "New learner?"}

                {" "}

                <Link
                  to={
                    isRegister
                      ? "/login"
                      : "/register"
                  }
                  className="font-semibold text-[#16181D] underline decoration-[#FFB800] decoration-2 underline-offset-4 transition-colors hover:text-[#9A7000]"
                >

                  {isRegister
                    ? "Sign in"
                    : "Register now"}

                </Link>

              </p>
            )}

          </div>

        </div>

        {/* FOOTER */}

        <footer className="flex items-center justify-between border-t border-[#E5E7EB] pt-5 text-xs text-[#6B7280]">

          <span>FirstGear</span>

          <span>Connected authentication</span>

        </footer>

      </section>

    </main>
  );
}