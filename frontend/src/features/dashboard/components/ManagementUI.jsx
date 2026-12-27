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
  CheckCircle2,
  Inbox,
  LoaderCircle,
  RefreshCw,
  X,
} from "lucide-react";

import {
  labelOf,
} from "../services/trainingManagementApi.js";

export const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFB800] px-4 py-3 text-sm font-bold text-[#16181D] transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50";

export const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2.5 text-sm font-semibold text-[#16181D] transition hover:bg-gray-50 disabled:opacity-50";

export const inputClass =
  "w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-3 text-sm outline-none transition focus:border-[#FFB800] focus:ring-2 focus:ring-[#FFB800]/20";

export const cardClass =
  "rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm";

// ========================================
// API RESOURCE HOOK
// ========================================

export function useManagementData(loader, revision = 0) {
  const [state, setState] = useState({
    data: null,
    loading: true,
    error: "",
  });

  useEffect(() => {
    const controller = new AbortController();

    setState({
      data: null,
      loading: true,
      error: "",
    });

    Promise.resolve()
      .then(() => loader(controller.signal))
      .then((data) => {
        if (!controller.signal.aborted) {
          setState({
            data,
            loading: false,
            error: "",
          });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setState({
            data: null,
            loading: false,
            error: error.message,
          });
        }
      });

    return () => controller.abort();
  }, [loader, revision]);

  return state;
}

// ========================================
// PAGE WRAPPER
// ========================================

export function ManagementPage({ children }) {
  const reducedMotion = useReducedMotion();

  return (
    <Motion.main
      initial={
        reducedMotion ? false : { opacity: 0, y: 8 }
      }
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="space-y-6"
    >
      {children}
    </Motion.main>
  );
}

// ========================================
// STAT CARD
// ========================================

export function ManagementStat({
  title,
  value,
  icon: Icon,
  tone = "default",
}) {
  const reducedMotion = useReducedMotion();

  const tones = {
    default: "bg-gray-100 text-[#16181D]",
    accent: "bg-[#FFB800]/10 text-[#A67500]",
    success: "bg-[#1FA971]/10 text-[#1FA971]",
    warning: "bg-[#E5484D]/10 text-[#E5484D]",
  };

  return (
    <Motion.div
      whileHover={reducedMotion ? undefined : { y: -3 }}
      transition={{ duration: 0.18 }}
      className={cardClass}
    >
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-500">
          {title}
        </span>

        <div className={`rounded-xl p-3 ${tones[tone]}`}>
          <Icon size={21} />
        </div>
      </div>

      <p className="mt-3 font-heading text-2xl font-bold text-[#16181D]">
        {value ?? "—"}
      </p>
    </Motion.div>
  );
}

// ========================================
// STATUS BADGE
// ========================================

export function ManagementBadge({ value }) {
  const success = [
    "paid",
    "resolved",
    "completed",
    "available",
    "present",
    "matched",
    "passed",
  ].includes(value);

  const warning = [
    "pending",
    "overdue",
    "out_of_service",
    "unmatched",
    "absent",
    "failed",
  ].includes(value);

  return (
    <span
      className={`inline-flex rounded-lg px-2.5 py-1 text-xs font-semibold ${
        success
          ? "bg-[#1FA971]/10 text-[#1FA971]"
          : warning
            ? "bg-[#E5484D]/10 text-[#E5484D]"
            : "bg-gray-100 text-gray-600"
      }`}
    >
      {labelOf(value)}
    </span>
  );
}

// ========================================
// LOADING, EMPTY AND ERROR STATES
// ========================================

export function LoadingState() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="h-40 animate-pulse rounded-2xl border border-gray-200 bg-gray-100"
        />
      ))}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-[#E5484D]/20 bg-white p-5"
    >
      <div className="flex items-center gap-3 text-[#E5484D]">
        <AlertCircle size={22} />
        <p className="text-sm font-medium">{message}</p>
      </div>

      {onRetry && (
        <button
          onClick={onRetry}
          className={`${secondaryButton} mt-4`}
        >
          <RefreshCw size={16} />
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title }) {
  return (
    <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
      <Inbox
        size={34}
        className="mx-auto mb-3 text-gray-400"
      />

      <p className="font-semibold text-[#16181D]">
        {title}
      </p>
    </div>
  );
}

export function SuccessMessage({ message }) {
  if (!message) return null;

  return (
    <div
      role="status"
      className="flex items-center gap-3 rounded-xl border border-[#1FA971]/20 bg-[#1FA971]/5 p-4 text-sm font-medium text-[#1FA971]"
    >
      <CheckCircle2 size={19} />
      {message}
    </div>
  );
}

// ========================================
// DYNAMIC FORM FIELD
// ========================================

export function ManagementField({
  field,
  value,
  onChange,
}) {
  const {
    name,
    label,
    type = "text",
    options = [],
    required = true,
    ...attributes
  } = field;

  if (type === "checkbox") {
    return (
      <label className="flex items-center gap-3 rounded-xl border border-gray-200 p-3 text-sm">
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(event) =>
            onChange(event.target.checked)
          }
          className="accent-[#FFB800]"
        />
        {label}
      </label>
    );
  }

  if (type === "multi") {
    const selected = Array.isArray(value) ? value : [];

    return (
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">
          {label}
        </legend>

        <div className="grid gap-2 sm:grid-cols-2">
          {options.map((option) => (
            <label
              key={option}
              className="flex items-center gap-2 rounded-lg border border-gray-200 p-3 text-sm"
            >
              <input
                type="checkbox"
                checked={selected.includes(option)}
                onChange={(event) => {
                  onChange(
                    event.target.checked
                      ? [...selected, option]
                      : selected.filter(
                          (item) => item !== option
                        )
                  );
                }}
                className="accent-[#FFB800]"
              />

              {labelOf(option)}
            </label>
          ))}
        </div>
      </fieldset>
    );
  }

  return (
    <label className="block space-y-2">
      <span className="text-sm font-semibold text-[#16181D]">
        {label}
      </span>

      {type === "select" ? (
        <select
          name={name}
          value={value ?? ""}
          required={required}
          onChange={(event) =>
            onChange(event.target.value)
          }
          className={inputClass}
        >
          <option value="">Select {label.toLowerCase()}</option>

          {options.map((option) => {
            const item =
              typeof option === "string"
                ? {
                    value: option,
                    label: labelOf(option),
                  }
                : option;

            return (
              <option
                key={item.value}
                value={item.value}
              >
                {item.label}
              </option>
            );
          })}
        </select>
      ) : type === "textarea" ? (
        <textarea
          name={name}
          rows={3}
          required={required}
          value={value ?? ""}
          onChange={(event) =>
            onChange(event.target.value)
          }
          className={inputClass}
          {...attributes}
        />
      ) : (
        <input
          name={name}
          type={type}
          required={required}
          value={value ?? ""}
          onChange={(event) =>
            onChange(event.target.value)
          }
          className={inputClass}
          {...attributes}
        />
      )}
    </label>
  );
}

// ========================================
// ACTION DIALOG
// ========================================

export function ManagementDialog({
  action,
  onClose,
  onSuccess,
}) {
  const dialogRef = useRef(null);
  const reducedMotion = useReducedMotion();

  const [values, setValues] = useState(
    action.defaults || {}
  );

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog.showModal();

    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  const fields =
    typeof action.fields === "function"
      ? action.fields(values)
      : action.fields || [];

  async function handleSubmit(event) {
    event.preventDefault();

    if (busy) return;

    setError("");

    for (const field of fields) {
      if (
        field.type === "multi" &&
        field.required !== false &&
        !values[field.name]?.length
      ) {
        setError(`Select at least one ${field.label}.`);
        return;
      }
    }

    setBusy(true);

    try {
      await action.submit(values);
      onSuccess(action.success || "Changes saved successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handlePreview() {
    setBusy(true);
    setError("");
    setPreview(null);

    try {
      setPreview(await action.preview(values));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-black/45"
    >
      <Motion.div
        initial={
          reducedMotion
            ? false
            : { opacity: 0, scale: 0.98 }
        }
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.18 }}
        className="p-6"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 className="font-heading text-xl font-bold">
            {action.title}
          </h2>

          <button
            type="button"
            aria-label="Close dialog"
            disabled={busy}
            onClick={onClose}
            className="rounded-lg p-2 hover:bg-gray-100"
          >
            <X size={20} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          {action.description && (
            <p className="text-sm text-gray-500">
              {action.description}
            </p>
          )}

          <fieldset
            disabled={busy}
            className="space-y-4"
          >
            {fields.map((field) => (
              <ManagementField
                key={field.name}
                field={field}
                value={values[field.name]}
                onChange={(value) => {
                  setValues((previous) => ({
                    ...previous,
                    [field.name]: value,
                  }));
                  setPreview(null);
                }}
              />
            ))}
          </fieldset>

          {preview &&
            action.renderPreview?.(preview)}

          {error && <ErrorState message={error} />}

          <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-4">
            {action.preview && (
              <button
                type="button"
                disabled={busy}
                onClick={handlePreview}
                className={secondaryButton}
              >
                Preview
              </button>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={onClose}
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
                  className="animate-spin"
                />
              )}

              {action.submitLabel || "Save changes"}
            </button>
          </div>
        </form>
      </Motion.div>
    </dialog>
  );
}