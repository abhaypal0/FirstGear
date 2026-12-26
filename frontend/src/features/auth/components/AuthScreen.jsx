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
  CarFront,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  UserRound,
  Building2,
  ArrowRight,
  CalendarDays,
  ShieldCheck,
  CircleAlert,
  Check,
} from "lucide-react";

import FirstGearLogo from "./FirstGearLogo.jsx";

import {
  loginOwner,
  registerOwner,
  DEMO_ACCOUNT,
} from "../services/api.js";

// =====================================
// ANIMATION CONFIGURATION
// =====================================

const smoothEase = [0.22, 1, 0.36, 1];

// =====================================
// BRAND FEATURE
// =====================================

function BrandFeature({
  icon: Icon,
  title,
  index,
}) {
  const reduceMotion = useReducedMotion();

  return (
    <Motion.div
      initial={
        reduceMotion
          ? false
          : { opacity: 0, x: -12 }
      }
      animate={{ opacity: 1, x: 0 }}
      transition={{
        duration: 0.2,
        delay: reduceMotion ? 0 : index * 0.025,
        ease: smoothEase,
      }}
      whileHover={
        reduceMotion
          ? undefined
          : { x: 4 }
      }
      className="flex items-center gap-3"
    >
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/5 text-white">

        <Icon size={18} />

      </div>

      <span className="text-sm text-white/65">
        {title}
      </span>
    </Motion.div>
  );
}

// =====================================
// DRIVING THEMED BRAND PANEL
// =====================================

function BrandPanel({ isRegister }) {
  const reduceMotion = useReducedMotion();

  return (
    <aside className="relative hidden min-h-dvh flex-col overflow-hidden bg-[#16181D] p-10 text-white lg:flex xl:p-14">

      {/* BACKGROUND DECORATION */}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >

        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,184,0,0.07),transparent_55%)]" />

        <div className="absolute -bottom-48 -right-48 h-[700px] w-[700px] rounded-full border border-white/5" />

        <div className="absolute -bottom-32 -right-32 h-[550px] w-[550px] rounded-full border border-white/5" />

        <div className="absolute -bottom-16 -right-16 h-[400px] w-[400px] rounded-full border border-white/5" />

        {/* ROAD */}

        <div className="absolute -bottom-36 right-4 h-[580px] w-28 rotate-[42deg] rounded-full border-x-2 border-white/10 bg-[#22252B]">

          <div className="absolute inset-y-10 left-1/2 border-l-2 border-dashed border-white/20" />

        </div>

        {/* DECORATIVE CAR */}

        <div className="absolute bottom-24 right-16 rotate-[-12deg] rounded-3xl border border-white/10 bg-[#24272D] p-6 shadow-2xl">

          <CarFront
            size={64}
            strokeWidth={1.5}
            className="text-[#FFB800]"
          />

        </div>

      </div>

      {/* LOGO */}

      <Motion.div
        initial={
          reduceMotion
            ? false
            : { opacity: 0, y: -8 }
        }
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.24,
          ease: smoothEase,
        }}
        className="relative z-10"
      >
        <FirstGearLogo
          size={52}
          showTagline
        />
      </Motion.div>

      {/* BRAND CONTENT */}

      <div className="relative z-10 my-auto max-w-lg py-16">

        <Motion.div
          initial={
            reduceMotion
              ? false
              : { scaleX: 0 }
          }
          animate={{ scaleX: 1 }}
          transition={{
            duration: 0.25,
            ease: smoothEase,
          }}
          className="mb-7 h-1 w-14 origin-left rounded-full bg-[#FFB800]"
        />

        <Motion.h1
          key={String(isRegister)}
          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: 16 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.26,
            ease: smoothEase,
          }}
          className="font-heading text-5xl font-bold leading-[1.15] tracking-tight xl:text-6xl"
        >

          {isRegister ? (
            <>
              Start strong.
              <br />
              Drive smarter.
            </>
          ) : (
            <>
              Your school.
              <br />
              Your road.
            </>
          )}

          <br />

          <span className="text-[#FFB800]">
            Your FirstGear.
          </span>

        </Motion.h1>

        <Motion.p
          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: 8 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.22,
            delay: reduceMotion ? 0 : 0.035,
          }}
          className="mt-6 max-w-sm text-base leading-8 text-white/55"
        >
          Everything your driving school needs,
          from the first driving lesson to the
          final licence.
        </Motion.p>

        <div className="mt-10 space-y-4">

          <BrandFeature
            icon={CalendarDays}
            title="Smarter lesson scheduling"
            index={0}
          />

          <BrandFeature
            icon={ShieldCheck}
            title="Complete licence tracking"
            index={1}
          />

          <BrandFeature
            icon={CarFront}
            title="Effortless fleet management"
            index={2}
          />

        </div>

      </div>

      <footer className="relative z-10 text-xs text-white/40">

        © {new Date().getFullYear()} FirstGear

      </footer>

    </aside>
  );
}

// =====================================
// ANIMATED FORM INPUT
// =====================================

function AnimatedField({
  label,
  name,
  icon: Icon,
  type = "text",
  value,
  onChange,
  placeholder,
  autoComplete,
  index = 0,
  disabled = false,
  minLength,
}) {
  const reduceMotion = useReducedMotion();

  const [visible, setVisible] = useState(false);

  const isPassword = type === "password";

  return (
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
        duration: 0.18,
        delay: reduceMotion ? 0 : index * 0.025,
        ease: smoothEase,
      }}
      className="space-y-2"
    >

      <label
        htmlFor={name}
        className="block text-sm font-semibold text-[#16181D]"
      >
        {label}
      </label>

      <div className="group relative">

        <Icon
          size={18}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#9297A0] transition-colors duration-200 group-focus-within:text-[#16181D]"
        />

        <input
          id={name}
          name={name}
          type={
            isPassword && visible
              ? "text"
              : type
          }
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          minLength={minLength}
          required
          className={`h-13 w-full rounded-xl border border-[#E2E4E8] bg-white pl-12 text-sm text-[#16181D] outline-none transition-all duration-200 placeholder:text-[#A1A1AA] focus:border-[#FFB800] focus:ring-4 focus:ring-[#FFB800]/10 disabled:opacity-60 ${
            isPassword ? "pr-13" : "pr-4"
          }`}
        />

        {isPassword && (
          <Motion.button
            type="button"
            onClick={() =>
              setVisible((previous) => !previous)
            }
            aria-label={
              visible
                ? "Hide password"
                : "Show password"
            }
            aria-pressed={visible}
            whileTap={
              reduceMotion
                ? undefined
                : { scale: 0.85 }
            }
            transition={{ duration: 0.15 }}
            className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-[#8B9099] hover:bg-[#F3F4F6] hover:text-[#16181D]"
          >

            {visible
              ? <EyeOff size={18} />
              : <Eye size={18} />}

          </Motion.button>
        )}

      </div>

    </Motion.div>
  );
}

// =====================================
// ANIMATED AUTHENTICATION TABS
// =====================================

function AuthTabs({ isRegister }) {
  const reduceMotion = useReducedMotion();

  return (
    <nav
      aria-label="Authentication navigation"
      className="relative isolate grid grid-cols-2 rounded-xl border border-[#E5E7EB] bg-[#ECEEF1] p-1"
    >

      <Motion.div
        aria-hidden="true"
        initial={
          reduceMotion
            ? false
            : {
                x: isRegister ? "0%" : "100%",
              }
        }
        animate={{
          x: isRegister ? "100%" : "0%",
        }}
        transition={{
          duration: reduceMotion ? 0 : 0.25,
          ease: smoothEase,
        }}
        className="absolute bottom-1 left-1 top-1 -z-10 w-[calc(50%-4px)] rounded-lg bg-white shadow-sm"
      />

      <Link
        to="/login"
        aria-current={
          !isRegister ? "page" : undefined
        }
        className={`rounded-lg py-2.5 text-center text-sm font-semibold transition-colors ${
          !isRegister
            ? "text-[#16181D]"
            : "text-[#6B7280]"
        }`}
      >
        Sign in
      </Link>

      <Link
        to="/register"
        aria-current={
          isRegister ? "page" : undefined
        }
        className={`rounded-lg py-2.5 text-center text-sm font-semibold transition-colors ${
          isRegister
            ? "text-[#16181D]"
            : "text-[#6B7280]"
        }`}
      >
        Register
      </Link>

    </nav>
  );
}

// =====================================
// MAIN AUTH SCREEN
// =====================================

export default function AuthScreen({
  mode = "login",
}) {
  const isRegister = mode === "register";

  const navigate = useNavigate();

  const reduceMotion = useReducedMotion();

  const [fields, setFields] = useState({
    name: "",
    schoolName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");

  const [submitting, setSubmitting] =
    useState(false);

  const passwordsMatch =
    fields.confirmPassword.length > 0 &&
    fields.password === fields.confirmPassword;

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

  function fillDemoCredentials() {
    setFields((previous) => ({
      ...previous,
      email: DEMO_ACCOUNT.email,
      password: DEMO_ACCOUNT.password,
    }));

    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) return;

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
        await registerOwner({
          name: fields.name,
          schoolName: fields.schoolName,
          email: fields.email,
          password: fields.password,
        });
      } else {
        await loginOwner({
          email: fields.email,
          password: fields.password,
        });
      }

      navigate("/dashboard", {
        replace: true,
      });

    } catch (err) {
      setError(
        err.message ||
          "Something went wrong. Please try again."
      );

    } finally {
      setSubmitting(false);
    }
  }

  // =====================================
  // PAGE CONTENT
  // =====================================

  return (
    <main className="min-h-dvh bg-[#F8F9FB] lg:grid lg:grid-cols-2">

      <BrandPanel isRegister={isRegister} />

      {/* FORM SECTION */}

      <section className="flex min-h-dvh flex-col px-5 py-6 sm:px-10 lg:px-14">

        {/* MOBILE LOGO */}

        <div className="lg:hidden">

          <FirstGearLogo
            size={44}
            dark
            showTagline
          />

        </div>

        {/* FORM CONTAINER */}

        <div className="flex flex-1 items-center justify-center py-8">

          <div className="w-full max-w-[430px]">

            {/* ANIMATED HEADING */}

            <Motion.div
              initial={
                reduceMotion
                  ? false
                  : {
                      opacity: 0,
                      x: 12,
                    }
              }
              animate={{
                opacity: 1,
                x: 0,
              }}
              transition={{
                duration: 0.25,
                ease: smoothEase,
              }}
              className="mb-7"
            >

              <div className="mb-5 grid h-13 w-13 place-items-center rounded-2xl border border-[#FFB800]/30 bg-[#FFB800]/10">

                {isRegister
                  ? <UserRound size={24} />
                  : <LockKeyhole size={24} />}

              </div>

              <h2 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">

                {isRegister
                  ? "Start your journey."
                  : "Welcome back."}

              </h2>

              <p className="mt-3 text-sm leading-6 text-[#6B7280]">

                {isRegister
                  ? "Create an account for your driving school."
                  : "Sign in to manage your driving school."}

              </p>

            </Motion.div>

            {/* AUTH TABS */}

            <AuthTabs isRegister={isRegister} />

            {/* FORM */}

            <form
              onSubmit={handleSubmit}
              aria-busy={submitting}
              className="mt-6 space-y-4"
            >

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
                    label="Driving school"
                    name="schoolName"
                    icon={Building2}
                    value={fields.schoolName}
                    onChange={handleChange}
                    placeholder="Pune Driving Academy"
                    autoComplete="organization"
                    disabled={submitting}
                    index={1}
                  />

                </>
              )}

              <AnimatedField
                label="Email address"
                name="email"
                icon={Mail}
                type="email"
                value={fields.email}
                onChange={handleChange}
                placeholder="you@example.com"
                autoComplete={
                  isRegister ? "email" : "username"
                }
                disabled={submitting}
                index={isRegister ? 2 : 0}
              />

              <AnimatedField
                label="Password"
                name="password"
                icon={LockKeyhole}
                type="password"
                value={fields.password}
                onChange={handleChange}
                placeholder="Enter your password"
                autoComplete={
                  isRegister
                    ? "new-password"
                    : "current-password"
                }
                minLength={
                  isRegister ? 8 : undefined
                }
                disabled={submitting}
                index={isRegister ? 3 : 1}
              />

              {/* PASSWORD LENGTH INDICATOR */}

              {isRegister && (
                <div className="space-y-2">

                  <div className="h-1.5 overflow-hidden rounded-full bg-[#E5E7EB]">

                    <Motion.div
                      animate={{
                        width: `${Math.min(
                          fields.password.length / 8,
                          1
                        ) * 100}%`,
                      }}
                      transition={{
                        duration: reduceMotion
                          ? 0
                          : 0.2,
                      }}
                      className={`h-full rounded-full ${
                        fields.password.length >= 8
                          ? "bg-[#1FA971]"
                          : "bg-[#FFB800]"
                      }`}
                    />

                  </div>

                  <p className={`text-xs ${
                    fields.password.length >= 8
                      ? "text-[#1FA971]"
                      : "text-[#6B7280]"
                  }`}>
                    At least 8 characters
                  </p>

                </div>
              )}

              {isRegister && (
                <>

                  <AnimatedField
                    label="Confirm password"
                    name="confirmPassword"
                    icon={LockKeyhole}
                    type="password"
                    value={fields.confirmPassword}
                    onChange={handleChange}
                    placeholder="Re-enter password"
                    autoComplete="new-password"
                    disabled={submitting}
                    minLength={8}
                    index={4}
                  />

                  <AnimatePresence initial={false}>

                    {passwordsMatch && (
                      <Motion.p
                        initial={
                          reduceMotion
                            ? false
                            : { opacity: 0, y: -4 }
                        }
                        animate={{
                          opacity: 1,
                          y: 0,
                        }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        className="flex items-center gap-2 text-xs font-medium text-[#1FA971]"
                      >

                        <Check size={15} />

                        Passwords match

                      </Motion.p>
                    )}

                  </AnimatePresence>

                </>
              )}

              {/* ERROR MESSAGE */}

              <AnimatePresence initial={false}>

                {error && (
                  <Motion.div
                    role="alert"
                    initial={
                      reduceMotion
                        ? false
                        : { opacity: 0, y: -5 }
                    }
                    animate={{
                      opacity: 1,
                      y: 0,
                    }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="flex items-center gap-2 rounded-xl border border-[#E5484D]/20 bg-[#E5484D]/5 p-3 text-sm text-[#E5484D]"
                  >

                    <CircleAlert
                      size={18}
                      className="shrink-0"
                    />

                    {error}

                  </Motion.div>
                )}

              </AnimatePresence>

              {/* ANIMATED ACTION BUTTON */}

              <Motion.button
                type="submit"
                disabled={submitting}
                whileHover={
                  reduceMotion || submitting
                    ? undefined
                    : {
                        y: -2,
                        boxShadow:
                          "0 10px 28px rgba(255,184,0,0.25)",
                      }
                }
                whileTap={
                  reduceMotion || submitting
                    ? undefined
                    : { scale: 0.98 }
                }
                transition={{
                  duration: 0.18,
                }}
                className="group flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-[#FFB800] font-semibold text-[#16181D] disabled:cursor-not-allowed disabled:opacity-60"
              >

                {submitting
                  ? isRegister
                    ? "Creating account..."
                    : "Signing in..."
                  : isRegister
                    ? "Create my account"
                    : "Sign in to dashboard"}

                {!submitting && (
                  <ArrowRight
                    size={19}
                    className="transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transform-none"
                  />
                )}

              </Motion.button>

            </form>

            {/* DEMO LOGIN */}

            {!isRegister && (
              <Motion.div
                whileHover={
                  reduceMotion
                    ? undefined
                    : { y: -2 }
                }
                transition={{ duration: 0.18 }}
                className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4"
              >

                <div>

                  <p className="text-sm font-semibold">
                    Try FirstGear
                  </p>

                  <p className="mt-1 text-xs text-[#6B7280]">
                    Use the demo account.
                  </p>

                </div>

                <button
                  type="button"
                  onClick={fillDemoCredentials}
                  disabled={submitting}
                  className="shrink-0 rounded-lg border border-[#E5E7EB] px-3 py-2 text-xs font-semibold transition-colors hover:border-[#FFB800] hover:bg-[#FFB800]/5 disabled:opacity-50"
                >
                  Use demo
                </button>

              </Motion.div>
            )}

            {/* AUTH SWITCH */}

            <p className="mt-6 text-center text-sm text-[#6B7280]">

              {isRegister
                ? "Already have an account?"
                : "Don't have an account?"}

              {" "}

              <Link
                to={isRegister ? "/login" : "/register"}
                className="font-semibold text-[#16181D] underline decoration-[#FFB800] decoration-2 underline-offset-4"
              >
                {isRegister
                  ? "Sign in"
                  : "Register now"}
              </Link>

            </p>

          </div>

        </div>

        <footer className="flex items-center justify-between border-t border-[#E5E7EB] pt-5 text-xs text-[#6B7280]">

          <span>FirstGear</span>

          <span>Hackathon demo</span>

        </footer>

      </section>

    </main>
  );
}
export { BrandPanel, AnimatedField, AuthTabs };