import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  motion as Motion,
  useReducedMotion,
} from "motion/react";

import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Inbox,
  LoaderCircle,
  RefreshCw,
  X,
} from "lucide-react";

export const inputClass =
  "min-h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2.5 text-sm text-[#16181D] outline-none transition-colors focus:border-[#FFB800] focus:ring-2 focus:ring-[#FFB800]/15 disabled:opacity-50";

export const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFB800] px-4 py-2.5 text-sm font-semibold text-[#16181D] transition-colors hover:bg-[#EBAA00] disabled:cursor-not-allowed disabled:opacity-50";

export const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm font-medium text-[#16181D] transition-colors hover:bg-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-50";

export function AnimatedPage({ children }) {
  const reduced = useReducedMotion();

  return (
    <Motion.section
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="space-y-6"
    >
      {children}
    </Motion.section>
  );
}

export function PageHeader({ title, description, children }) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-[#16181D] sm:text-3xl">
          {title}
        </h1>

        <p className="mt-2 text-sm text-[#6B7280]">
          {description}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {children}
      </div>
    </header>
  );
}

export function StatCard({ title, value, icon: Icon }) {
  const reduced = useReducedMotion();

  return (
    <Motion.div
      whileHover={reduced ? undefined : { y: -3 }}
      transition={{ duration: 0.18 }}
      className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[#6B7280]">
            {title}
          </p>

          <Motion.p
            key={String(value)}
            initial={reduced ? false : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="mt-3 font-heading text-3xl font-bold text-[#16181D]"
          >
            {value ?? "—"}
          </Motion.p>
        </div>

        {Icon && (
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#F3F4F6] text-[#16181D]">
            <Icon size={21} strokeWidth={1.8} />
          </div>
        )}
      </div>
    </Motion.div>
  );
}

export function StatusBadge({ status, children }) {
  const success = [
    "active",
    "converted",
    "completed",
    "paid",
  ].includes(status);

  const warning = [
    "lost",
    "cancelled",
    "unpaid",
  ].includes(status);

  const styles = success
    ? "bg-[#1FA971]/10 text-[#1FA971]"
    : warning
      ? "bg-[#E5484D]/10 text-[#E5484D]"
      : "bg-[#F3F4F6] text-[#525866]";

  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold capitalize ${styles}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />

      {children || String(status || "Unknown").replace(/_/g, " ")}
    </span>
  );
}

export function Field({ label, children }) {
  return (
    <label className="block space-y-2">
      <span className="block text-sm font-semibold text-[#16181D]">
        {label}
      </span>

      {children}
    </label>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E5484D]/20 bg-[#E5484D]/5 p-4 text-sm text-[#E5484D]"
    >
      <AlertCircle size={20} className="shrink-0" />

      <p className="min-w-0 flex-1">
        {message}
      </p>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className={secondaryButton}
        >
          <RefreshCw size={15} />

          Retry
        </button>
      )}
    </div>
  );
}

export function SuccessNotice({ message, onDismiss }) {
  if (!message) return null;

  return (
    <div
      role="status"
      className="flex items-center justify-between gap-3 rounded-xl border border-[#1FA971]/20 bg-[#1FA971]/10 p-4 text-sm font-medium text-[#1FA971]"
    >
      <span>{message}</span>

      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={onDismiss}
        className="rounded-lg p-1 hover:bg-[#1FA971]/10"
      >
        <X size={17} />
      </button>
    </div>
  );
}

export function LoadingCards() {
  return (
    <div
      role="status"
      aria-label="Loading records"
      className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
    >
      {Array.from({ length: 6 }, (_, index) => (
        <div
          key={index}
          className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-5"
        >
          <div className="h-12 w-12 rounded-xl bg-[#F3F4F6] motion-safe:animate-pulse" />

          <div className="h-4 w-2/3 rounded bg-[#F3F4F6] motion-safe:animate-pulse" />

          <div className="h-4 w-1/2 rounded bg-[#F3F4F6] motion-safe:animate-pulse" />

          <div className="h-10 rounded-xl bg-[#F3F4F6] motion-safe:animate-pulse" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title, description, children }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#D1D5DB] bg-white px-6 py-14 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#F3F4F6] text-[#6B7280]">
        <Inbox size={27} />
      </div>

      <h3 className="mt-4 font-heading text-lg font-bold">
        {title}
      </h3>

      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#6B7280]">
        {description}
      </p>

      {children && (
        <div className="mt-5 flex justify-center">
          {children}
        </div>
      )}
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  onChange,
  disabled,
}) {
  const pages = Math.max(1, Number(totalPages || 1));

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-white p-3">
      <button
        type="button"
        disabled={disabled || page <= 1}
        onClick={() => onChange(page - 1)}
        className={secondaryButton}
      >
        <ChevronLeft size={16} />

        Previous
      </button>

      <span className="text-xs font-medium text-[#6B7280]">
        Page {page} of {pages}
      </span>

      <button
        type="button"
        disabled={disabled || page >= pages}
        onClick={() => onChange(page + 1)}
        className={secondaryButton}
      >
        Next

        <ChevronRight size={16} />
      </button>
    </div>
  );
}

// =====================================
// REUSABLE NATIVE DIALOG
// =====================================

export function FormDialog({
  title,
  description,
  submitLabel = "Save",
  onClose,
  onSubmit,
  onSuccess,
  children,
}) {
  const dialogRef = useRef(null);
  const submittingRef = useRef(false);

  const reduced = useReducedMotion();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();

    if (submittingRef.current) return;

    submittingRef.current = true;

    setBusy(true);
    setError("");

    let result;

    try {
      result = await onSubmit();
    } catch (err) {
      setError(err.message || "Unable to save the record.");
      return;
    } finally {
      submittingRef.current = false;
      setBusy(false);
    }

    onSuccess(result);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();

        if (!busy) {
          onClose();
        }
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-3xl border border-[#E5E7EB] bg-white p-0 text-[#16181D] shadow-2xl backdrop:bg-[#16181D]/55"
    >
      <Motion.div
        initial={reduced ? false : { opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.18 }}
      >
        <header className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] p-6">
          <div>
            <h2 className="font-heading text-xl font-bold">
              {title}
            </h2>

            {description && (
              <p className="mt-2 text-sm leading-6 text-[#6B7280]">
                {description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close dialog"
            className="rounded-xl bg-[#F3F4F6] p-2 disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </header>

        <form onSubmit={handleSubmit}>
          <fieldset
            disabled={busy}
            className="space-y-5 p-6 disabled:opacity-70"
          >
            {children}

            {error && <ErrorState message={error} />}
          </fieldset>

          <footer className="flex justify-end gap-3 border-t border-[#E5E7EB] p-5">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className={secondaryButton}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={busy}
              className={primaryButton}
            >
              {busy && (
                <LoaderCircle
                  size={17}
                  className="motion-safe:animate-spin"
                />
              )}

              {busy ? "Saving..." : submitLabel}
            </button>
          </footer>
        </form>
      </Motion.div>
    </dialog>
  );
}