import {
  Link,
} from "react-router-dom";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  LoaderCircle,
  LockKeyhole,
  Route,
} from "lucide-react";

import FirstGearLogo from "./FirstGearLogo.jsx";

// ========================================
// BRAND PANEL
// ========================================

function RecoveryBrandPanel() {
  const reducedMotion =
    useReducedMotion();

  return (
    <aside className="relative hidden min-h-dvh flex-col overflow-hidden bg-[#16181D] p-10 text-white lg:flex xl:p-14">
      {/* Decorative background */}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,184,0,0.09),transparent_55%)]" />

        <div className="absolute -bottom-48 -right-48 h-[700px] w-[700px] rounded-full border border-white/5" />

        <div className="absolute -bottom-32 -right-32 h-[550px] w-[550px] rounded-full border border-white/5" />

        <div className="absolute -bottom-16 -right-16 h-[400px] w-[400px] rounded-full border border-white/10" />

        <div className="absolute bottom-0 right-20 h-[450px] w-24 rotate-[40deg] rounded-full border-x border-white/10 bg-[#22252B]">
          <div className="absolute inset-y-8 left-1/2 border-l-2 border-dashed border-white/20" />
        </div>
      </div>

      {/* Logo */}

      <div className="relative z-10">
        <FirstGearLogo
          size={48}
          showTagline
        />
      </div>

      {/* Brand content */}

      <div className="relative z-10 flex flex-1 items-center">
        <motion.div
          initial={
            reducedMotion
              ? false
              : {
                  opacity: 0,
                  x: -12,
                }
          }
          animate={{
            opacity: 1,
            x: 0,
          }}
          transition={{
            duration: 0.25,
          }}
          className="max-w-lg"
        >
          <div className="mb-8 grid h-16 w-16 place-items-center rounded-2xl border border-white/10 bg-white/5 text-[#FFB800]">
            <ShieldCheck size={32} />
          </div>

          <h2 className="font-heading text-5xl font-bold leading-tight tracking-tight xl:text-6xl">
            Every journey

            <span className="mt-2 block text-[#FFB800]">
              deserves a fresh start.
            </span>
          </h2>

          <p className="mt-6 max-w-sm text-sm leading-7 text-white/55">
            Recover access to your FirstGear
            account and get back to managing
            your driving journey.
          </p>

          <div className="mt-10 flex items-center gap-4">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/5">
              <LockKeyhole
                size={19}
                className="text-[#FFB800]"
              />
            </div>

            <div>
              <p className="text-sm font-semibold">
                Secure account recovery
              </p>

              <p className="mt-1 text-xs text-white/50">
                One-time password reset links
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="relative z-10 flex items-center gap-2 border-t border-white/10 pt-5 text-xs text-white/50">
        <Route size={17} />

        Pehla gear, pakka licence.
      </div>
    </aside>
  );
}

// ========================================
// MAIN SHARED LAYOUT
// ========================================

export default function PasswordRecoveryLayout({
  title,
  description,
  icon: Icon,
  children,
}) {
  const reducedMotion =
    useReducedMotion();

  return (
    <main className="min-h-dvh bg-[#F8F9FB] text-[#16181D] lg:grid lg:grid-cols-2">
      <RecoveryBrandPanel />

      <section className="flex min-h-dvh flex-col px-5 py-6 sm:px-10 lg:px-14">
        {/* Mobile logo */}

        <div className="lg:hidden">
          <FirstGearLogo
            size={44}
            dark
            showTagline
          />
        </div>

        {/* Back navigation */}

        <div className="mt-8 lg:mt-0">
          <Link
            to="/login"
            className="group inline-flex items-center gap-2 text-sm font-medium text-[#6B7280] transition-colors hover:text-[#16181D]"
          >
            <ArrowLeft
              size={18}
              className="transition-transform duration-150 group-hover:-translate-x-1"
            />

            Back to login
          </Link>
        </div>

        {/* Main content */}

        <div className="flex flex-1 items-center justify-center py-12">
          <motion.div
            initial={
              reducedMotion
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
              duration:
                reducedMotion ? 0 : 0.24,
            }}
            className="w-full max-w-[430px]"
          >
            <motion.div
              initial={
                reducedMotion
                  ? false
                  : {
                      scale: 0.85,
                      opacity: 0,
                    }
              }
              animate={{
                scale: 1,
                opacity: 1,
              }}
              transition={{
                duration: 0.2,
              }}
              className="mb-6 grid h-16 w-16 place-items-center rounded-2xl border border-[#FFB800]/25 bg-[#FFB800]/10"
            >
              <Icon size={30} />
            </motion.div>

            <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              {title}
            </h1>

            <p className="mt-4 text-sm leading-7 text-[#6B7280]">
              {description}
            </p>

            <div className="mt-8">
              {children}
            </div>
          </motion.div>
        </div>

        {/* Footer */}

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-5 text-xs text-[#6B7280]">
          <span>
            FirstGear
          </span>

          <span className="flex items-center gap-2">
            <ShieldCheck size={15} />

            Account recovery
          </span>
        </footer>
      </section>
    </main>
  );
}

// ========================================
// ANIMATED ERROR MESSAGE
// ========================================

export function RecoveryError({
  message,
}) {
  const reducedMotion =
    useReducedMotion();

  return (
    <AnimatePresence initial={false}>
      {message && (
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
          className="flex items-start gap-3 rounded-xl border border-[#E5484D]/20 bg-[#E5484D]/5 p-4 text-sm leading-6 text-[#E5484D]"
        >
          <AlertTriangle
            size={19}
            className="mt-0.5 shrink-0"
          />

          <span>{message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ========================================
// SUBMIT BUTTON
// ========================================

export function RecoverySubmit({
  loading,
  disabled,
  label,
  loadingLabel,
}) {
  const reducedMotion =
    useReducedMotion();

  return (
    <motion.button
      type="submit"
      disabled={loading || disabled}
      whileHover={
        reducedMotion ||
        disabled ||
        loading
          ? undefined
          : {
              y: -2,
            }
      }
      whileTap={
        reducedMotion
          ? undefined
          : {
              scale: 0.98,
            }
      }
      transition={{
        duration: 0.16,
      }}
      className="flex min-h-14 w-full items-center justify-center gap-3 rounded-xl bg-[#FFB800] px-5 py-3 text-sm font-semibold text-[#16181D] shadow-sm transition-colors hover:bg-[#F0AD00] disabled:cursor-not-allowed disabled:opacity-50"
    >
      {loading ? (
        <>
          <LoaderCircle
            size={20}
            className="animate-spin"
          />

          {loadingLabel}
        </>
      ) : (
        <>
          {label}

          <ArrowRight size={19} />
        </>
      )}
    </motion.button>
  );
}

// ========================================
// SUCCESS CARD
// ========================================

export function RecoverySuccess({
  title,
  description,
  children,
}) {
  const reducedMotion =
    useReducedMotion();

  return (
    <motion.div
      role="status"
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              scale: 0.96,
            }
      }
      animate={{
        opacity: 1,
        scale: 1,
      }}
      transition={{
        duration: 0.24,
      }}
      className="rounded-3xl border border-[#1FA971]/20 bg-white p-6 text-center shadow-sm"
    >
      <motion.div
        initial={
          reducedMotion
            ? false
            : {
                scale: 0.65,
              }
        }
        animate={{
          scale: 1,
        }}
        transition={{
          duration: 0.25,
        }}
        className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-[#1FA971]/10 text-[#1FA971]"
      >
        <CheckCircle2 size={42} />
      </motion.div>

      <h2 className="mt-6 font-heading text-xl font-bold">
        {title}
      </h2>

      <p className="mt-3 text-sm leading-6 text-[#6B7280]">
        {description}
      </p>

      <div className="mt-6 space-y-3">
        {children}
      </div>
    </motion.div>
  );
}