import { Link } from "react-router-dom";

import {
  AlertTriangle,
  CheckCircle2,
  LoaderCircle,
  LogOut,
  RefreshCw,
} from "lucide-react";

import {
  motion,
  useReducedMotion,
} from "motion/react";

import FirstGearLogo from "../../auth/components/FirstGearLogo.jsx";

import {
  getAuthSession,
} from "../../auth/services/api.js";

import {
  statusLabel,
} from "../services/portalApi.js";

export const inputClass =
  "w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-3 text-sm text-[#16181D] outline-none transition focus:border-[#FFB800] focus:ring-2 focus:ring-[#FFB800]/15 disabled:opacity-50";

export const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFB800] px-4 py-3 text-sm font-semibold text-[#16181D] transition hover:bg-[#EBA900] disabled:cursor-not-allowed disabled:opacity-40";

export const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm font-semibold text-[#16181D] transition hover:bg-[#F3F4F6] disabled:opacity-40";

export function PortalShell({
  title,
  description,
  roleLabel,
  tabs,
  activeTab,
  onTabChange,
  loading,
  onRefresh,
  children,
}) {
  const user = getAuthSession();
  const reducedMotion = useReducedMotion();

  return (
    <div className="min-h-dvh bg-[#F8F9FB] text-[#16181D]">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#16181D] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <FirstGearLogo size={40} />

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold">
                {user?.name}
              </p>

              <p className="text-xs text-white/55">
                {roleLabel}
              </p>
            </div>

            <Link
              to="/logout"
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium transition hover:bg-white/10"
            >
              <LogOut size={17} />

              Sign out
            </Link>
          </div>
        </div>
      </header>

      <motion.main
        initial={
          reducedMotion
            ? false
            : { opacity: 0, y: 8 }
        }
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="mx-auto max-w-7xl space-y-6 px-4 py-7 sm:px-6 sm:py-10"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              {title}
            </h1>

            <p className="mt-2 text-sm text-[#6B7280]">
              {description}
            </p>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className={secondaryButton}
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />

            Refresh
          </button>
        </div>

        <nav
          aria-label={`${roleLabel} navigation`}
          className="flex gap-2 overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white p-2"
        >
          {tabs.map(
            ({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={activeTab === id}
                onClick={() => onTabChange(id)}
                className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition ${
                  activeTab === id
                    ? "bg-[#16181D] text-white"
                    : "text-[#6B7280] hover:bg-[#F3F4F6]"
                }`}
              >
                <Icon size={18} />

                {label}
              </button>
            )
          )}
        </nav>

        {children}
      </motion.main>
    </div>
  );
}

export function PortalCard({
  title,
  children,
  description,
}) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.section
      initial={
        reducedMotion
          ? false
          : { opacity: 0, y: 6 }
      }
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="min-w-0 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm sm:p-6"
    >
      <h2 className="font-heading text-lg font-bold">
        {title}
      </h2>

      {description && (
        <p className="mt-1 text-sm text-[#6B7280]">
          {description}
        </p>
      )}

      <div className="mt-5">{children}</div>
    </motion.section>
  );
}

export function PortalStat({
  label,
  value,
  icon: Icon,
}) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      whileHover={
        reducedMotion ? undefined : { y: -3 }
      }
      transition={{ duration: 0.18 }}
      className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
    >
      <div className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-[#FFB800]/12 text-[#946800]">
        <Icon size={22} />
      </div>

      <p className="text-xs font-medium text-[#6B7280]">
        {label}
      </p>

      <p className="mt-2 break-words font-heading text-2xl font-bold">
        {value ?? "—"}
      </p>
    </motion.div>
  );
}

export function PortalBadge({ status }) {
  const success = [
    "active",
    "completed",
    "paid",
    "approved",
    "licence_issued",
    "test_passed",
  ].includes(status);

  const warning = [
    "rejected",
    "cancelled",
    "no_show",
    "expired",
    "failed",
  ].includes(status);

  return (
    <span
      className={`inline-flex rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
        success
          ? "bg-[#1FA971]/10 text-[#146C48]"
          : warning
            ? "bg-[#E5484D]/10 text-[#E5484D]"
            : "bg-[#F3F4F6] text-[#6B7280]"
      }`}
    >
      {statusLabel(status)}
    </span>
  );
}

export function PortalMessage({
  message,
  success = false,
}) {
  if (!message) return null;

  const Icon = success
    ? CheckCircle2
    : AlertTriangle;

  return (
    <div
      role={success ? "status" : "alert"}
      className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
        success
          ? "border-[#1FA971]/25 bg-[#1FA971]/8 text-[#146C48]"
          : "border-[#E5484D]/25 bg-[#E5484D]/8 text-[#E5484D]"
      }`}
    >
      <Icon size={19} className="shrink-0" />

      <span>{message}</span>
    </div>
  );
}

export function PortalErrors({ errors = [] }) {
  if (!errors.length) return null;

  return (
    <PortalMessage
      message={errors
        .map(
          (error) =>
            `${statusLabel(error.key)}: ${error.message}`
        )
        .join(" · ")}
    />
  );
}

export function PortalLoading() {
  return (
    <div className="grid min-h-56 place-items-center rounded-2xl border border-[#E5E7EB] bg-white">
      <div className="text-center">
        <LoaderCircle
          size={30}
          className="mx-auto animate-spin text-[#FFB800]"
        />

        <p
          role="status"
          className="mt-3 text-sm text-[#6B7280]"
        >
          Loading your records...
        </p>
      </div>
    </div>
  );
}

export function PortalEmpty({ message }) {
  return (
    <div className="rounded-xl border border-dashed border-[#E5E7EB] p-8 text-center text-sm text-[#6B7280]">
      {message}
    </div>
  );
}

export function PortalProgress({ value }) {
  const reducedMotion = useReducedMotion();

  const progress = Math.max(
    0,
    Math.min(100, Number(value) || 0)
  );

  return (
    <div className="h-2 overflow-hidden rounded-full bg-[#F3F4F6]">
      <motion.div
        initial={false}
        animate={{ width: `${progress}%` }}
        transition={{
          duration: reducedMotion ? 0 : 0.22,
        }}
        className="h-full rounded-full bg-[#1FA971]"
      />
    </div>
  );
}

export function PortalField({ label, children }) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium">
        {label}
      </span>

      {children}
    </label>
  );
}