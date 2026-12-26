import {
  useEffect,
  useRef,
} from "react";

import {
  motion as Motion,
  useReducedMotion,
} from "motion/react";

import {
  Download,
  Receipt,
  X,
} from "lucide-react";

import {
  formatDate,
} from "../services/admissionsApi.js";

import {
  formatPaise,
  getDisplayLabel,
} from "../services/learnerPaymentsApi.js";

import {
  StatusBadge,
  EmptyState,
  secondaryButton,
} from "./AdmissionUI.jsx";

// =====================================
// LEARNER AVATAR
// =====================================

export function LearnerAvatar({
  name = "Learner",
  large = false,
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();

  return (
    <div
      className={`grid shrink-0 place-items-center rounded-2xl bg-[#16181D] font-heading font-bold text-white ${
        large
          ? "h-16 w-16 text-xl"
          : "h-11 w-11 text-sm"
      }`}
    >
      {initials}
    </div>
  );
}

// =====================================
// ANIMATED PROGRESS BAR
// =====================================

export function ProgressBar({
  value,
  success = false,
  label = "Progress",
}) {
  const reduced = useReducedMotion();

  const percentage = Math.max(
    0,
    Math.min(100, Number(value) || 0)
  );

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percentage)}
      className="h-2 overflow-hidden rounded-full bg-[#E5E7EB]"
    >

      <Motion.div
        initial={{
          width: reduced
            ? `${percentage}%`
            : 0,
        }}
        animate={{
          width: `${percentage}%`,
        }}
        transition={{
          duration: reduced ? 0 : 0.25,
          ease: [0.22, 1, 0.36, 1],
        }}
        className={`h-full rounded-full ${
          success
            ? "bg-[#1FA971]"
            : "bg-[#FFB800]"
        }`}
      />

    </div>
  );
}

// =====================================
// GEAR PROGRESS
// =====================================

export function GearProgress({
  completed = 0,
  total = 0,
}) {
  const reduced = useReducedMotion();

  const percentage =
    total > 0
      ? Math.min(100, (completed / total) * 100)
      : 0;

  const completedGears = Math.floor(percentage / 20);

  const currentGear = Math.min(5, completedGears + 1);

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8F9FB] p-5">

      <div className="flex items-center justify-between gap-3">

        <div>
          <p className="text-xs font-semibold text-[#6B7280]">
            Course progress
          </p>

          <p className="mt-2 font-heading text-2xl font-bold">
            {completed}
            <span className="text-base text-[#6B7280]">
              {" / "}{total} lessons
            </span>
          </p>
        </div>

        <p className="font-heading text-xl font-bold">
          {Math.round(percentage)}%
        </p>

      </div>

      <div className="relative mt-7">

        <div
          aria-hidden="true"
          className="absolute left-[10%] right-[10%] top-5 h-0.5 bg-[#D1D5DB]"
        />

        <Motion.div
          aria-hidden="true"
          initial={{
            width: reduced ? `${percentage * 0.8}%` : 0,
          }}
          animate={{
            width: `${percentage * 0.8}%`,
          }}
          transition={{
            duration: reduced ? 0 : 0.25,
          }}
          className="absolute left-[10%] top-5 h-0.5 bg-[#FFB800]"
        />

        <div className="relative grid grid-cols-5">

          {[1, 2, 3, 4, 5].map((gear) => {
            const done = gear <= completedGears;

            const current =
              !done && gear === currentGear && total > 0;

            return (
              <div
                key={gear}
                className="flex flex-col items-center gap-2"
              >

                <Motion.div
                  animate={{
                    scale: current && !reduced ? 1.1 : 1,
                  }}
                  transition={{
                    duration: reduced ? 0 : 0.18,
                  }}
                  className={`grid h-10 w-10 place-items-center rounded-full border-2 font-heading text-sm font-bold ${
                    done
                      ? "border-[#1FA971] bg-[#1FA971] text-white"
                      : current
                        ? "border-[#FFB800] bg-[#FFB800] text-[#16181D]"
                        : "border-[#D1D5DB] bg-white text-[#9CA3AF]"
                  }`}
                >
                  {gear}
                </Motion.div>

                <span className="text-[10px] font-medium text-[#6B7280]">
                  {gear * 20}%
                </span>

              </div>
            );
          })}

        </div>

      </div>

      <p className="mt-4 text-center text-xs text-[#6B7280]">
        Five milestones based on completed practical lessons.
      </p>

    </div>
  );
}

// =====================================
// READ-ONLY DETAILS DIALOG
// =====================================

export function DetailsDialog({
  title,
  description,
  onClose,
  children,
}) {
  const dialogRef = useRef(null);

  const reduced = useReducedMotion();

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

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-3xl border border-[#E5E7EB] bg-white p-0 text-[#16181D] shadow-2xl backdrop:bg-[#16181D]/55"
    >

      <Motion.div
        initial={
          reduced
            ? false
            : { opacity: 0, scale: 0.98 }
        }
        animate={{
          opacity: 1,
          scale: 1,
        }}
        transition={{
          duration: reduced ? 0 : 0.2,
        }}
      >

        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#E5E7EB] bg-white p-5 sm:p-6">

          <div>
            <h2 className="font-heading text-xl font-bold">
              {title}
            </h2>

            {description && (
              <p className="mt-1 text-sm text-[#6B7280]">
                {description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="rounded-xl bg-[#F3F4F6] p-2"
          >
            <X size={20} />
          </button>

        </header>

        <div className="space-y-5 p-5 sm:p-6">
          {children}
        </div>

      </Motion.div>

    </dialog>
  );
}

// =====================================
// DOWNLOAD BACKEND PAYMENT RECORD
// =====================================

function downloadReceipt(payment) {
  const content = [
    "FIRSTGEAR - PAYMENT RECORD",
    "",
    `Receipt number: ${payment.receiptNumber || "Not available"}`,
    `Learner: ${payment.learnerName || "Not available"}`,
    `Course: ${payment.courseName || "Not available"}`,
    `Enrollment: ${payment.enrollmentNumber || "Not available"}`,
    `Amount: ${formatPaise(payment.amountPaise)}`,
    `Payment method: ${getDisplayLabel(payment.paymentMethod)}`,
    `Payment type: ${getDisplayLabel(payment.paymentType)}`,
    `Status: ${getDisplayLabel(payment.status)}`,
    `Transaction reference: ${payment.transactionId || "Not applicable"}`,
    `Payment date: ${formatDate(payment.paidAt)}`,
    `Received by: ${payment.receivedBy?.name || "Not available"}`,
    `Remarks: ${payment.remarks || "None"}`,
    "",
    "Exported from the FirstGear backend transaction record.",
  ].join("\n");

  const blob = new Blob([content], {
    type: "text/plain;charset=utf-8",
  });

  const url = URL.createObjectURL(blob);

  const anchor = document.createElement("a");

  anchor.href = url;

  anchor.download = `${
    payment.receiptNumber || "firstgear-payment"
  }.txt`;

  document.body.appendChild(anchor);

  anchor.click();

  anchor.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

// =====================================
// TRANSACTION LIST
// =====================================

export function TransactionList({ payments }) {
  if (!payments.length) {
    return (
      <EmptyState
        title="No transactions recorded"
        description="Recorded payments will appear here."
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">

      {payments.map((payment) => (
        <div
          key={payment.id}
          className="flex flex-wrap items-center gap-4 border-b border-[#E5E7EB] p-4 last:border-b-0 sm:p-5"
        >

          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#F3F4F6]">
            <Receipt size={21} />
          </div>

          <div className="min-w-0 flex-1">

            <p className="font-semibold">
              {payment.learnerName || "Learner"}
            </p>

            <p className="mt-1 text-xs text-[#6B7280]">
              {payment.courseName}
              {" · "}
              {getDisplayLabel(payment.paymentMethod)}
            </p>

            <p className="mt-1 text-xs text-[#6B7280]">
              {formatDate(payment.paidAt || payment.createdAt)}
            </p>

            <p className="mt-1 break-all text-[11px] text-[#6B7280]">
              {payment.receiptNumber}
            </p>

          </div>

          <div className="space-y-2 text-right">

            <p className={`font-heading text-lg font-bold ${
              payment.status === "success"
                ? "text-[#1FA971]"
                : "text-[#16181D]"
            }`}>
              {formatPaise(payment.amountPaise)}
            </p>

            <StatusBadge
              status={
                payment.status === "success"
                  ? "paid"
                  : payment.status
              }
            >
              {getDisplayLabel(payment.status)}
            </StatusBadge>

          </div>

          <button
            type="button"
            onClick={() => downloadReceipt(payment)}
            disabled={payment.status !== "success"}
            title="Download payment record"
            aria-label={`Download payment record ${payment.receiptNumber}`}
            className={secondaryButton}
          >
            <Download size={16} />

            <span className="hidden sm:inline">
              Receipt
            </span>
          </button>

        </div>
      ))}

    </div>
  );
}