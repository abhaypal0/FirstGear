import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  CreditCard,
  FileCheck2,
  History,
  IdCard,
  LoaderCircle,
  X,
} from "lucide-react";

import {
  motion,
  useReducedMotion,
} from "motion/react";

import { useLottie } from "lottie-react";

import licencePassedAnimation from "../../../assets/animations/licence-passed.json";

import useApiResource from "../hooks/useApiResource.js";

import {
  getRTODetails,
  getExpiry,
  formatDate,
  formatDateTime,
  formatPaise,
  formatStatus,
} from "../services/rtoApi.js";

const tabs = [
  {
    id: "overview",
    label: "Overview",
    icon: IdCard,
  },
  {
    id: "documents",
    label: "Documents",
    icon: FileCheck2,
  },
  {
    id: "tests",
    label: "Tests",
    icon: CalendarDays,
  },
  {
    id: "fees",
    label: "Fees",
    icon: CreditCard,
  },
  {
    id: "history",
    label: "History",
    icon: History,
  },
];

function Badge({ status }) {
  const success = [
    "verified",
    "passed",
    "licence_issued",
    "paid",
    "completed",
  ].includes(status);

  const warning = [
    "expired",
    "rejected",
    "failed",
    "test_failed",
    "cancelled",
    "on_hold",
    "absent",
  ].includes(status);

  return (
    <span
      className={`inline-flex rounded-lg px-2.5 py-1 text-xs font-semibold ${
        success
          ? "bg-[#1FA971]/10 text-[#146C48]"
          : warning
            ? "bg-[#E5484D]/10 text-[#E5484D]"
            : "bg-[#F3F4F6] text-[#6B7280]"
      }`}
    >
      {formatStatus(status)}
    </span>
  );
}

function DataItem({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium text-[#6B7280]">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-semibold text-[#16181D]">
        {value === null ||
        value === undefined ||
        value === ""
          ? "—"
          : value}
      </p>
    </div>
  );
}

function maskLicence(value) {
  if (!value) return "—";

  const number = String(value);

  return `•••• ${number.slice(-4)}`;
}

function Empty({ message }) {
  return (
    <div className="rounded-xl border border-dashed border-[#E5E7EB] p-8 text-center text-sm text-[#6B7280]">
      {message}
    </div>
  );
}

function PassedAnimation() {
  const { View } = useLottie(
    {
      animationData: licencePassedAnimation,
      autoplay: true,
      loop: false,
    },
    {
      width: 88,
      height: 88,
    }
  );

  return View;
}

function PassedCelebration({ issued }) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={
        reducedMotion ? false : { opacity: 0, y: 6 }
      }
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="flex items-center gap-5 rounded-2xl border border-[#1FA971]/20 bg-[#1FA971]/8 p-5"
    >
      {reducedMotion ? (
        <CheckCircle2
          size={42}
          className="shrink-0 text-[#1FA971]"
        />
      ) : (
        <div className="shrink-0">
          <PassedAnimation />
        </div>
      )}

      <div>
        <h3 className="font-heading text-lg font-bold text-[#146C48]">
          {issued
            ? "Driving licence issued!"
            : "Driving test passed!"}
        </h3>

        <p className="mt-1 text-sm text-[#146C48]">
          {issued
            ? "The driving licence issuance has been recorded."
            : "Test passed. Licence issuance is still pending."}
        </p>
      </div>
    </motion.div>
  );
}

function Overview({ record }) {
  const ll = record.learnerLicence;
  const dl = record.drivingLicence;
  const expiry = getExpiry(record);

  return (
    <div className="space-y-5">
      {["test_passed", "licence_issued"].includes(
        dl.status
      ) && (
        <PassedCelebration
          issued={dl.status === "licence_issued"}
        />
      )}

      {(expiry.warning || expiry.expired) && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[#E5484D]/20 bg-[#E5484D]/8 p-4 text-sm text-[#E5484D]"
        >
          <AlertTriangle size={20} className="shrink-0" />

          <span>
            {expiry.type}{" "}
            {expiry.expired
              ? `expired ${Math.abs(expiry.days)} days ago.`
              : `expires in ${expiry.days} days.`}
          </span>
        </div>
      )}

      <div className="grid gap-4 rounded-xl bg-[#F8F9FB] p-5 sm:grid-cols-2">
        <DataItem
          label="Learner"
          value={record.learnerName}
        />

        <DataItem
          label="Course"
          value={record.courseName}
        />

        <DataItem
          label="RTO office"
          value={record.rtoOffice}
        />

        <DataItem
          label="RTO code"
          value={record.rtoCode}
        />

        <DataItem
          label="Licence class"
          value={record.licenceClass}
        />

        <DataItem
          label="Service"
          value={formatStatus(
            record.serviceType || record.applicationType
          )}
        />
      </div>

      {[
        {
          title: "Learner licence",
          short: "LL",
          data: ll,
        },
        {
          title: "Driving licence",
          short: "DL",
          data: dl,
        },
      ].map(({ title, short, data }) => (
        <div
          key={short}
          className="rounded-xl border border-[#E5E7EB] p-5"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <IdCard size={20} />

              <h3 className="font-heading font-semibold">
                {title}
              </h3>
            </div>

            <Badge status={data.status} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <DataItem
              label="Application date"
              value={formatDate(data.applicationDate)}
            />

            <DataItem
              label="Licence number"
              value={maskLicence(data.licenceNumber)}
            />

            <DataItem
              label="Issued on"
              value={formatDate(data.issueDate)}
            />

            <DataItem
              label="Expiry date"
              value={formatDate(data.expiryDate)}
            />
          </div>

          {short === "LL" && (
            <div className="mt-4 rounded-lg bg-[#F8F9FB] p-3">
              <DataItem
                label="Date-based DL eligibility"
                value={formatDate(record.eligibilityDate)}
              />

              {record.waitingDays !== null &&
                record.waitingDays > 0 && (
                  <p className="mt-2 text-sm text-[#6B7280]">
                    {record.waitingDays} waiting days
                    remaining.
                  </p>
                )}
            </div>
          )}
        </div>
      ))}

      {record.remarks && (
        <div className="rounded-xl border border-[#E5E7EB] p-4">
          <DataItem
            label="Administrative remarks"
            value={record.remarks}
          />
        </div>
      )}
    </div>
  );
}

function Documents({ record }) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-[#F8F9FB] p-5">
        <div className="flex items-center justify-between text-sm">
          <p className="font-semibold">
            Listed documents verified
          </p>

          <span>
            {record.verifiedDocuments}/
            {record.documents.length}
          </span>
        </div>

        <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#E5E7EB]">
          <motion.div
            initial={false}
            animate={{
              width: `${record.documentProgress || 0}%`,
            }}
            transition={{ duration: 0.22 }}
            className="h-full rounded-full bg-[#1FA971]"
          />
        </div>

        <p className="mt-3 text-xs text-[#6B7280]">
          This reflects documents listed in the record,
          not confirmation that all RTO requirements
          have been satisfied.
        </p>
      </div>

      {record.documents.length === 0 ? (
        <Empty message="No documents have been recorded." />
      ) : (
        record.documents.map((document, index) => (
          <div
            key={document._id || index}
            className="rounded-xl border border-[#E5E7EB] p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#F3F4F6]">
                  <ClipboardCheck size={19} />
                </div>

                <div>
                  <p className="text-sm font-semibold">
                    {formatStatus(document.documentType)}
                  </p>

                  <p className="mt-1 text-xs text-[#6B7280]">
                    {document.documentName ||
                      "Document"}
                  </p>
                </div>
              </div>

              <Badge status={document.status} />
            </div>

            {document.verifiedAt && (
              <p className="mt-3 text-xs text-[#1FA971]">
                Verified on{" "}
                {formatDate(document.verifiedAt)}
              </p>
            )}

            {document.rejectionReason && (
              <p className="mt-3 rounded-lg bg-[#E5484D]/8 p-3 text-xs text-[#E5484D]">
                {document.rejectionReason}
              </p>
            )}
          </div>
        ))
      )}
    </div>
  );
}

function Tests({ record }) {
  const appointments = [...record.appointments].sort(
    (a, b) =>
      new Date(b.appointmentDate) -
      new Date(a.appointmentDate)
  );

  if (appointments.length === 0) {
    return (
      <Empty message="No RTO test appointments recorded." />
    );
  }

  return (
    <div className="space-y-3">
      {appointments.map((appointment, index) => (
        <div
          key={appointment.id || index}
          className="rounded-xl border border-[#E5E7EB] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-semibold">
              {appointment.testType} test · Attempt{" "}
              {appointment.attemptNumber || index + 1}
            </p>

            <Badge
              status={
                appointment.result &&
                appointment.result !== "pending"
                  ? appointment.result
                  : appointment.status
              }
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4">
            <DataItem
              label="Appointment (IST)"
              value={formatDateTime(
                appointment.appointmentDate
              )}
            />

            <DataItem
              label="RTO office"
              value={
                appointment.rtoOffice || record.rtoOffice
              }
            />

            <DataItem
              label="Result date"
              value={formatDate(appointment.resultDate)}
            />

            <DataItem
              label="Reference"
              value={appointment.appointmentReference}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function Fees({ record }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            label: record.feeIsEstimate
              ? "Estimated fee"
              : "Total RTO fee",

            value: record.totalFeePaise,
            color: "text-[#16181D]",
          },
          {
            label: "Recorded payments",
            value: record.paidFeePaise,
            color: "text-[#1FA971]",
          },
          {
            label: record.feeIsEstimate
              ? "Estimated balance"
              : "Outstanding fee",

            value: record.outstandingFeePaise,
            color:
              record.outstandingFeePaise > 0
                ? "text-[#E5484D]"
                : "text-[#16181D]",
          },
        ].map(({ label, value, color }) => (
          <div
            key={label}
            className="rounded-xl bg-[#F8F9FB] p-4"
          >
            <p className="text-xs text-[#6B7280]">
              {label}
            </p>

            <p
              className={`mt-2 font-heading text-xl font-bold ${color}`}
            >
              {formatPaise(value)}
            </p>
          </div>
        ))}
      </div>

      {record.feePayments.length === 0 ? (
        <Empty message="No government fee payments are listed." />
      ) : (
        record.feePayments.map((payment, index) => (
          <div
            key={payment._id || index}
            className="flex items-center justify-between gap-4 rounded-xl border border-[#E5E7EB] p-4"
          >
            <div>
              <p className="text-sm font-semibold">
                {formatStatus(payment.feeType)}
              </p>

              <p className="mt-1 text-xs text-[#6B7280]">
                {formatStatus(payment.paymentMethod)}
                {" · "}
                {formatDate(payment.paidAt)}
              </p>
            </div>

            <p className="font-semibold text-[#1FA971]">
              {formatPaise(payment.amountPaise)}
            </p>
          </div>
        ))
      )}
    </div>
  );
}

function HistoryPanel({ record }) {
  const history = [...record.statusHistory].reverse();

  if (history.length === 0) {
    return (
      <Empty message="No audit history was returned." />
    );
  }

  return (
    <div className="space-y-4">
      {history.map((event, index) => (
        <div
          key={event._id || index}
          className="flex gap-4"
        >
          <div className="mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#F3F4F6]">
            <History size={17} />
          </div>

          <div className="flex-1 border-b border-[#E5E7EB] pb-4">
            <p className="text-sm font-semibold">
              {formatStatus(event.action)}
            </p>

            <p className="mt-1 text-sm text-[#6B7280]">
              {event.note}
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-1 text-xs text-[#6B7280]">
              {event.previousStatus && (
                <>
                  {formatStatus(event.previousStatus)}

                  <ChevronRight size={13} />
                </>
              )}

              {event.newStatus &&
                formatStatus(event.newStatus)}
            </div>

            <p className="mt-2 text-xs text-[#6B7280]">
              {formatDateTime(event.performedAt)}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function LicenceDetails({
  recordId,
  onClose,
}) {
  const dialogRef = useRef(null);
  const [tab, setTab] = useState("overview");

  const reducedMotion = useReducedMotion();

  const loader = useCallback(
    (signal) => getRTODetails(recordId, signal),
    [recordId]
  );

  const {
    data: record,
    loading,
    error,
    refresh,
  } = useApiResource(loader);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="licence-details-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[92vw] max-w-3xl overflow-y-auto rounded-2xl border border-[#E5E7EB] bg-white p-0 text-[#16181D] shadow-2xl backdrop:bg-[#16181D]/60 backdrop:backdrop-blur-sm"
    >
      <motion.div
        initial={
          reducedMotion
            ? false
            : { opacity: 0, scale: 0.98, y: 6 }
        }
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22 }}
      >
        <header className="sticky top-0 z-20 flex items-start justify-between gap-4 border-b border-[#E5E7EB] bg-white p-6">
          <div>
            <h2
              id="licence-details-title"
              className="font-heading text-xl font-bold"
            >
              {record?.learnerName || "Licence details"}
            </h2>

            <p className="mt-1 text-sm text-[#6B7280]">
              RTO record ·{" "}
              {record?.licenceClass || "Licence tracking"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close licence details"
            className="rounded-lg p-2 transition hover:bg-[#F3F4F6]"
          >
            <X size={21} />
          </button>
        </header>

        {loading && !record ? (
          <div className="grid min-h-64 place-items-center">
            <LoaderCircle
              size={30}
              className="animate-spin text-[#FFB800]"
            />
          </div>
        ) : error ? (
          <div
            role="alert"
            className="m-6 rounded-xl border border-[#E5484D]/20 bg-[#E5484D]/8 p-5 text-sm text-[#E5484D]"
          >
            <p>{error.message || String(error)}</p>

            <button
              type="button"
              onClick={refresh}
              className="mt-3 font-semibold underline"
            >
              Retry
            </button>
          </div>
        ) : record ? (
          <>
            <nav
              aria-label="Licence details"
              className="flex gap-1 overflow-x-auto border-b border-[#E5E7EB] px-4"
            >
              {tabs.map(
                ({ id, label, icon: Icon }) => (
                  <button
                    type="button"
                    key={id}
                    onClick={() => setTab(id)}
                    aria-pressed={tab === id}
                    className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-4 text-sm font-medium transition ${
                      tab === id
                        ? "border-[#FFB800] text-[#16181D]"
                        : "border-transparent text-[#6B7280] hover:text-[#16181D]"
                    }`}
                  >
                    <Icon size={16} />
                    {label}
                  </button>
                )
              )}
            </nav>

            <motion.div
              key={tab}
              initial={
                reducedMotion
                  ? false
                  : { opacity: 0, y: 5 }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className="p-6"
            >
              {tab === "overview" && (
                <Overview record={record} />
              )}

              {tab === "documents" && (
                <Documents record={record} />
              )}

              {tab === "tests" && (
                <Tests record={record} />
              )}

              {tab === "fees" && (
                <Fees record={record} />
              )}

              {tab === "history" && (
                <HistoryPanel record={record} />
              )}
            </motion.div>
          </>
        ) : null}
      </motion.div>
    </dialog>
  );
}