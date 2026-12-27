import {
  useCallback,
  useMemo,
  useState,
} from "react";

import {
  motion as Motion,
  useReducedMotion,
} from "motion/react";

import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  ReceiptText,
  RefreshCw,
  Search,
  Wallet,
  ArrowLeft,
} from "lucide-react";

import {
  getVehicles,
} from "../services/fleetManagementApi.js";

import {
  VIOLATIONS,
  CHALLAN_STATUSES,
  RESPONSIBILITIES,
  PAYMENT_METHODS,
  recordId,
  labelOf,
  formatPaise,
  dateTimeIST,
  dateInputIST,
  toISO,
  toPaise,
  getChallans,
  getChallanStats,
  getChallanDetails,
  createChallan,
  previewChallan,
  challanAction,
  recordChallanPayment,
} from "../services/trainingManagementApi.js";

import {
  ManagementPage,
  ManagementStat,
  ManagementBadge,
  ManagementDialog,
  LoadingState,
  EmptyState,
  ErrorState,
  SuccessMessage,
  useManagementData,
  cardClass,
  inputClass,
  primaryButton,
  secondaryButton,
} from "../components/ManagementUI.jsx";

// ========================================
// DATA LOADING
// ========================================

async function loadChallanPage(signal) {
  const [challans, stats, vehicles] =
    await Promise.all([
      getChallans(signal),
      getChallanStats(signal),
      getVehicles(signal),
    ]);

  return { challans, stats, vehicles };
}

function isOverdue(record) {
  return Boolean(
    record.dueDate &&
    new Date(record.dueDate) < new Date() &&
    record.paymentStatus !== "paid" &&
    !["resolved", "dismissed"].includes(
      record.status
    )
  );
}

function textField(name, label, required = true) {
  return { name, label, required };
}

function noteField(name = "note", label = "Reason") {
  return {
    name,
    label,
    type: "textarea",
    maxLength: 1000,
  };
}

// ========================================
// CHALLAN DETAILS
// ========================================

function ChallanDetails({
  id,
  revision,
  onBack,
  onAction,
}) {
  const loader = useCallback(
    (signal) => getChallanDetails(id, signal),
    [id]
  );

  const resource = useManagementData(loader, revision);

  if (resource.loading) return <LoadingState />;

  if (resource.error) {
    return (
      <ErrorState message={resource.error} />
    );
  }

  const record = resource.data;

  const closed = [
    "resolved",
    "dismissed",
  ].includes(record.status);

  const outstanding = Math.max(
    0,
    record.amountPaise - record.paidAmountPaise
  );

  function openAction(title, endpoint, fields, defaults = {}) {
    onAction({
      title,
      fields,
      defaults,
      submit: (form) =>
        challanAction(id, endpoint, form),
    });
  }

  return (
    <div className="space-y-5">
      <button
        onClick={onBack}
        className={secondaryButton}
      >
        <ArrowLeft size={16} />
        All challans
      </button>

      <section className={cardClass}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-gray-500">
              Challan number
            </p>

            <h2 className="mt-1 font-heading text-2xl font-bold">
              {record.challanNumber}
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              {record.registrationNumber} · {record.location}
            </p>
          </div>

          <ManagementBadge value={record.status} />
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["Violation", labelOf(record.violationType)],
            ["Violation time", dateTimeIST(record.violationDateTime)],
            ["Due date", dateTimeIST(record.dueDate)],
            ["Total amount", formatPaise(record.amountPaise)],
            ["Paid amount", formatPaise(record.paidAmountPaise)],
            ["Outstanding", formatPaise(outstanding)],
            ["Learner", record.learner?.name || "Not identified"],
            ["Instructor", record.instructor?.user?.name || "Not identified"],
            ["Responsibility", labelOf(record.responsibility)],
          ].map(([label, value]) => (
            <div
              key={label}
              className="rounded-xl bg-gray-50 p-4"
            >
              <p className="text-xs text-gray-500">
                {label}
              </p>

              <p className="mt-1 break-words text-sm font-semibold">
                {value}
              </p>
            </div>
          ))}
        </div>

        {record.description && (
          <p className="mt-4 text-sm text-gray-600">
            {record.description}
          </p>
        )}
      </section>

      <section className={cardClass}>
        <h3 className="font-heading font-bold">
          Lesson identification
        </h3>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <ManagementBadge value={record.identificationStatus} />

          <span className="text-sm text-gray-500">
            {labelOf(record.matchBasis)}
          </span>
        </div>

        {record.lesson && (
          <p className="mt-3 text-sm">
            Linked lesson: {dateTimeIST(record.lesson.startTime)}
          </p>
        )}

        {!closed && (
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              className={secondaryButton}
              disabled={
                record.identificationStatus === "manually_linked" ||
                record.responsibility !== "unassigned" ||
                record.paidAmountPaise > 0
              }
              onClick={() =>
                openAction(
                  "Retry lesson identification",
                  "retry",
                  []
                )
              }
            >
              <RefreshCw size={16} />
              Retry identification
            </button>

            <button
              className={secondaryButton}
              onClick={() =>
                openAction(
                  "Link lesson manually",
                  "link-lesson",
                  [
                    record.candidateLessons?.length
                      ? {
                          name: "lessonId",
                          label: "Candidate lesson",
                          type: "select",
                          options: record.candidateLessons.map(
                            (lesson) => ({
                              value: recordId(lesson),
                              label: `${dateTimeIST(lesson.startTime)} — ${labelOf(lesson.status)}`,
                            })
                          ),
                        }
                      : textField("lessonId", "Lesson ID"),
                    noteField("note", "Verification note"),
                  ]
                )
              }
            >
              Link lesson
            </button>
          </div>
        )}
      </section>

      {!closed && (
        <section className={cardClass}>
          <h3 className="font-heading font-bold">
            Manage challan
          </h3>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              className={primaryButton}
              onClick={() =>
                openAction(
                  "Assign responsibility",
                  "responsibility",
                  [
                    {
                      name: "responsibility",
                      label: "Responsible party",
                      type: "select",
                      options: RESPONSIBILITIES.filter(
                        (value) => {
                          if (value === "instructor") {
                            return Boolean(record.instructor);
                          }

                          if (value === "learner") {
                            return Boolean(record.learner);
                          }

                          if (value === "shared") {
                            return Boolean(
                              record.instructor &&
                              record.learner
                            );
                          }

                          return true;
                        }
                      ),
                    },
                    noteField("note", "Responsibility note"),
                  ],
                  {
                    responsibility: record.responsibility,
                  }
                )
              }
            >
              Assign responsibility
            </button>

            <button
              className={secondaryButton}
              disabled={outstanding <= 0}
              onClick={() =>
                onAction({
                  title: "Record challan payment",

                  description:
                    "Record a payment already made. This does not initiate a bank or UPI transaction.",

                  defaults: {
                    amount: (outstanding / 100).toFixed(2),
                    paymentMethod: "cash",
                    paidBy: "school",
                  },

                  fields: [
                    {
                      name: "amount",
                      label: "Amount (Rs)",
                      type: "number",
                      min: 0.01,
                      max: outstanding / 100,
                      step: "0.01",
                    },
                    {
                      name: "paymentMethod",
                      label: "Payment method",
                      type: "select",
                      options: PAYMENT_METHODS,
                    },
                    {
                      name: "paidBy",
                      label: "Paid by",
                      type: "select",
                      options: [
                        "school",
                        "learner",
                        "instructor",
                        "other",
                      ],
                    },
                    textField(
                      "transactionReference",
                      "Transaction reference",
                      false
                    ),
                  ],

                  submit: (form) =>
                    recordChallanPayment(id, form),
                })
              }
            >
              <Wallet size={17} />
              Record payment
            </button>

            <button
              className={secondaryButton}
              onClick={() =>
                onAction({
                  title: "Edit challan",

                  defaults: {
                    location: record.location,
                    description: record.description || "",
                    violationType: record.violationType,
                    amount: String(record.amountPaise / 100),
                    dueDate: dateInputIST(record.dueDate).slice(0, 10),
                  },

                  fields: [
                    textField("location", "Location"),
                    {
                      name: "violationType",
                      label: "Violation",
                      type: "select",
                      options: VIOLATIONS,
                    },
                    {
                      name: "amount",
                      label: "Amount (Rs)",
                      type: "number",
                      min: 0.01,
                      step: "0.01",
                    },
                    {
                      name: "dueDate",
                      label: "Due date",
                      type: "date",
                      required: false,
                    },
                    {
                      name: "description",
                      label: "Description",
                      type: "textarea",
                      required: false,
                    },
                    noteField("note", "Update note"),
                  ],

                  submit: (form) =>
                    challanAction(id, "", {
                      location: form.location,
                      description: form.description,
                      violationType: form.violationType,
                      amountPaise: toPaise(form.amount),
                      dueDate: form.dueDate
                        ? toISO(`${form.dueDate}T23:59`)
                        : null,
                      note: form.note,
                    }),
                })
              }
            >
              Edit details
            </button>

            <button
              className={secondaryButton}
              disabled={record.status === "disputed"}
              onClick={() =>
                openAction(
                  "Dispute challan",
                  "dispute",
                  [noteField("reason", "Dispute reason")]
                )
              }
            >
              Dispute
            </button>

            <button
              className={secondaryButton}
              disabled={
                record.paymentStatus !== "paid" ||
                record.responsibility === "unassigned"
              }
              onClick={() =>
                openAction(
                  "Resolve challan",
                  "resolve",
                  [noteField("note", "Resolution note")]
                )
              }
            >
              <CheckCircle2 size={16} />
              Resolve
            </button>

            <button
              className={`${secondaryButton} text-[#E5484D]`}
              onClick={() =>
                openAction(
                  "Dismiss challan",
                  "dismiss",
                  [noteField("reason", "Dismissal reason")]
                )
              }
            >
              Dismiss
            </button>
          </div>
        </section>
      )}

      <section className={cardClass}>
        <h3 className="font-heading font-bold">
          Payment history
        </h3>

        {record.paymentHistory?.length ? (
          <div className="mt-4 divide-y divide-gray-100">
            {record.paymentHistory.map((payment) => (
              <div
                key={recordId(payment)}
                className="flex flex-wrap justify-between gap-3 py-4"
              >
                <div>
                  <p className="font-semibold">
                    {formatPaise(payment.amountPaise)}
                  </p>

                  <p className="text-xs text-gray-500">
                    {labelOf(payment.paymentMethod)} · {labelOf(payment.paidBy)}
                  </p>
                </div>

                <span className="text-xs text-gray-500">
                  {dateTimeIST(payment.paidAt)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-gray-500">
            No payments recorded.
          </p>
        )}
      </section>

      <section className={cardClass}>
        <h3 className="font-heading font-bold">
          Activity history
        </h3>

        <div className="mt-5 space-y-5">
          {(record.resolutionHistory || [])
            .slice()
            .reverse()
            .map((item) => (
              <div
                key={recordId(item)}
                className="border-l-2 border-[#FFB800] pl-4"
              >
                <p className="text-sm font-semibold">
                  {labelOf(item.action)}
                </p>

                <p className="mt-1 text-sm text-gray-600">
                  {item.note}
                </p>

                <p className="mt-1 text-xs text-gray-400">
                  {dateTimeIST(item.performedAt)}
                </p>
              </div>
            ))}
        </div>
      </section>
    </div>
  );
}

// ========================================
// MAIN CHALLAN PAGE
// ========================================

export default function TrafficChallans() {
  const reducedMotion = useReducedMotion();

  const [revision, setRevision] = useState(0);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [action, setAction] = useState(null);
  const [message, setMessage] = useState("");

  const resource = useManagementData(
    loadChallanPage,
    revision
  );

  const filtered = useMemo(() => {
    const records = resource.data?.challans || [];
    const keyword = search.toLowerCase().trim();

    return records.filter((record) => {
      const matchesSearch = [
        record.challanNumber,
        record.registrationNumber,
        record.location,
        record.learner?.name,
        record.instructor?.user?.name,
      ]
        .join(" ")
        .toLowerCase()
        .includes(keyword);

      return (
        matchesSearch &&
        (!status || record.status === status) &&
        (!overdueOnly || isOverdue(record))
      );
    });
  }, [resource.data, search, status, overdueOnly]);

  function refresh() {
    setRevision((value) => value + 1);
  }

  function openCreate() {
    setAction({
      title: "Register traffic challan",

      defaults: {
        violationType: "other",
      },

      fields: [
        textField("challanNumber", "Challan number"),
        {
          name: "registrationNumber",
          label: "Vehicle",
          type: "select",
          options: resource.data.vehicles.map((vehicle) => ({
            value: vehicle.registrationNumber,
            label: `${vehicle.registrationNumber} — ${vehicle.brand} ${vehicle.model}`,
          })),
        },
        {
          name: "violationType",
          label: "Violation type",
          type: "select",
          options: VIOLATIONS,
        },
        {
          name: "violationDateTime",
          label: "Violation date and time (IST)",
          type: "datetime-local",
          max: dateInputIST(new Date()),
        },
        textField("location", "Violation location"),
        {
          name: "amount",
          label: "Fine amount (Rs)",
          type: "number",
          min: 0.01,
          step: "0.01",
        },
        {
          name: "dueDate",
          label: "Due date",
          type: "date",
          required: false,
        },
        {
          name: "description",
          label: "Description",
          type: "textarea",
          required: false,
        },
      ],

      preview: previewChallan,

      renderPreview: (result) => (
        <div className="rounded-xl bg-gray-50 p-4">
          <div className="flex items-center justify-between">
            <p className="font-semibold">
              Identification result
            </p>

            <ManagementBadge value={result.identificationStatus} />
          </div>

          <p className="mt-2 text-sm text-gray-500">
            {result.totalMatches} matching lessons
          </p>

          {(result.lessons || []).map((lesson) => (
            <div
              key={lesson.lessonId}
              className="mt-3 rounded-lg border border-gray-200 bg-white p-3 text-sm"
            >
              <p>{lesson.learner?.name || "Unknown learner"}</p>
              <p className="text-gray-500">
                {lesson.instructor?.user?.name || "Unknown instructor"}
              </p>
              <p className="text-xs">
                {dateTimeIST(lesson.startTime)}
              </p>
            </div>
          ))}
        </div>
      ),

      submit: createChallan,

      success: "Challan registered successfully.",
    });
  }

  const stats = resource.data?.stats;

  return (
    <ManagementPage>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#16181D] md:text-3xl">
            Traffic Challans
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Manage violations, identify lessons and track fine payments.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={refresh}
            aria-label="Refresh challans"
            className={secondaryButton}
          >
            <RefreshCw size={18} />
          </button>

          <button
            onClick={openCreate}
            disabled={!resource.data}
            className={primaryButton}
          >
            <Plus size={19} />
            Register challan
          </button>
        </div>
      </header>

      <SuccessMessage message={message} />

      {selectedId ? (
        <ChallanDetails
          id={selectedId}
          revision={revision}
          onBack={() => setSelectedId("")}
          onAction={setAction}
        />
      ) : resource.loading ? (
        <LoadingState />
      ) : resource.error ? (
        <ErrorState
          message={resource.error}
          onRetry={refresh}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <ManagementStat
              title="Total challans"
              value={stats.summary.totalChallans}
              icon={ReceiptText}
            />

            <ManagementStat
              title="Outstanding"
              value={formatPaise(stats.summary.outstandingAmountPaise)}
              icon={Wallet}
              tone="accent"
            />

            <ManagementStat
              title="Overdue challans"
              value={stats.overdueChallans}
              icon={AlertTriangle}
              tone="warning"
            />

            <ManagementStat
              title="Resolved"
              value={
                stats.byStatus.find(
                  (item) => item._id === "resolved"
                )?.count || 0
              }
              icon={CheckCircle2}
              tone="success"
            />
          </div>

          <div className={`${cardClass} flex flex-wrap items-center gap-3`}>
            <div className="relative min-w-56 flex-1">
              <Search
                size={18}
                className="absolute left-3 top-3.5 text-gray-400"
              />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search challan, vehicle or learner..."
                className={`${inputClass} pl-10`}
              />
            </div>

            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className={`${inputClass} !w-auto`}
            >
              <option value="">All statuses</option>

              {CHALLAN_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {labelOf(value)}
                </option>
              ))}
            </select>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={overdueOnly}
                onChange={(event) => setOverdueOnly(event.target.checked)}
                className="accent-[#FFB800]"
              />
              Overdue only
            </label>
          </div>

          {filtered.length ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {filtered.map((record) => (
                <Motion.article
                  layout={!reducedMotion}
                  key={recordId(record)}
                  whileHover={
                    reducedMotion ? undefined : { y: -2 }
                  }
                  transition={{ duration: 0.18 }}
                  className={cardClass}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-heading font-bold">
                        {record.registrationNumber}
                      </h3>

                      <p className="mt-1 text-xs text-gray-500">
                        {record.challanNumber}
                      </p>
                    </div>

                    <ManagementBadge value={record.status} />
                  </div>

                  <p className="mt-4 text-sm font-medium">
                    {labelOf(record.violationType)}
                  </p>

                  <p className="text-sm text-gray-500">
                    {record.location}
                  </p>

                  <p className="mt-1 text-xs text-gray-400">
                    {dateTimeIST(record.violationDateTime)}
                  </p>

                  {isOverdue(record) && (
                    <p className="mt-3 flex items-center gap-2 text-sm font-medium text-[#E5484D]">
                      <AlertTriangle size={16} />
                      Payment overdue
                    </p>
                  )}

                  <div className="mt-5 flex items-end justify-between gap-3 border-t border-gray-100 pt-4">
                    <div>
                      <p className="font-heading text-xl font-bold">
                        {formatPaise(record.amountPaise)}
                      </p>

                      <div className="mt-2">
                        <ManagementBadge value={record.paymentStatus} />
                      </div>
                    </div>

                    <button
                      onClick={() => setSelectedId(recordId(record))}
                      className={secondaryButton}
                    >
                      View details
                    </button>
                  </div>
                </Motion.article>
              ))}
            </div>
          ) : (
            <EmptyState title="No matching challans found." />
          )}
        </>
      )}

      {action && (
        <ManagementDialog
          action={action}
          onClose={() => setAction(null)}
          onSuccess={(success) => {
            setAction(null);
            setMessage(success);
            refresh();
          }}
        />
      )}
    </ManagementPage>
  );
}