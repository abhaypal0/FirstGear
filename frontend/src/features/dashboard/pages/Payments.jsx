import {
  useCallback,
  useMemo,
  useState,
} from "react";

import {
  Link,
  useSearchParams,
} from "react-router-dom";

import {
  motion as Motion,
  useReducedMotion,
} from "motion/react";

import {
  Wallet,
  IndianRupee,
  CircleAlert,
  CheckCircle2,
  Search,
  History,
  Plus,
  RefreshCw,
  UsersRound,
  X,
} from "lucide-react";

import useApiResource from "../hooks/useApiResource.js";

import {
  PAYMENT_METHODS,
  getEnrollmentDirectory,
  getEnrollmentDetails,
  getEnrollmentPaymentHistory,
  getAllEnrollmentPayments,
  recordInstallment,
  calculatePaymentSummary,
  getLearnerName,
  getCourseName,
  getDisplayLabel,
  getDuePaise,
  formatPaise,
} from "../services/learnerPaymentsApi.js";

import {
  AnimatedPage,
  PageHeader,
  StatCard,
  StatusBadge,
  Field,
  ErrorState,
  SuccessNotice,
  LoadingCards,
  EmptyState,
  FormDialog,
  Pagination,
  inputClass,
  primaryButton,
  secondaryButton,
} from "../components/AdmissionUI.jsx";

import {
  LearnerAvatar,
  ProgressBar,
  DetailsDialog,
  TransactionList,
} from "../components/EnrollmentUI.jsx";

// =====================================
// COLLECTION OVERVIEW
// =====================================

function CollectionOverview({ summary }) {
  const percentage =
    summary.totalFeesPaise > 0
      ? (
          summary.activeCollectedPaise /
          summary.totalFeesPaise
        ) * 100
      : 0;

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <h2 className="font-heading text-lg font-bold">
            Fee collection
          </h2>

          <p className="mt-1 text-xs text-[#6B7280]">
            Non-cancelled enrollments
          </p>
        </div>

        <p className="font-heading text-2xl font-bold">
          {Math.round(percentage)}%
        </p>

      </div>

      <div className="mt-5">

        <ProgressBar
          value={percentage}
          success={percentage >= 100}
          label="Fee collection progress"
        />

      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">

        <div className="rounded-xl bg-[#F8F9FB] p-3">

          <p className="text-xs text-[#6B7280]">
            Total enrollment fees
          </p>

          <p className="mt-1 font-heading font-bold">
            {formatPaise(summary.totalFeesPaise)}
          </p>

        </div>

        <div className="rounded-xl bg-[#F8F9FB] p-3">

          <p className="text-xs text-[#6B7280]">
            Collected
          </p>

          <p className="mt-1 font-heading font-bold text-[#1FA971]">
            {formatPaise(summary.activeCollectedPaise)}
          </p>

        </div>

        <div className="rounded-xl bg-[#F8F9FB] p-3">

          <p className="text-xs text-[#6B7280]">
            Pending
          </p>

          <p className="mt-1 font-heading font-bold">
            {formatPaise(summary.totalPendingPaise)}
          </p>

        </div>

      </div>

    </div>
  );
}

// =====================================
// RECORD PAYMENT FORM
// =====================================

function PaymentEditor({
  enrollment,
  onClose,
  onSuccess,
}) {
  const reduced = useReducedMotion();

  const due = getDuePaise(enrollment);

  const [form, setForm] = useState({
    amount: "",
    paymentMethod: "cash",
    transactionId: "",
    remarks: "",
  });

  function change(key, value) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  const enteredAmountPaise = Math.max(
    0,
    Math.round((Number(form.amount) || 0) * 100)
  );

  const newBalance = Math.max(
    0,
    due - enteredAmountPaise
  );

  async function submitPayment() {
    // Recheck the latest balance before recording the payment.

    const latestEnrollment =
      await getEnrollmentDetails(enrollment.id);

    return recordInstallment(
      latestEnrollment,
      form
    );
  }

  return (
    <FormDialog
      title="Record installment"
      description="Record a payment already received from the learner."
      submitLabel="Record payment"
      onClose={onClose}
      onSubmit={submitPayment}
      onSuccess={onSuccess}
    >

      {/* ACCOUNT INFORMATION */}

      <div className="flex items-center gap-3 rounded-2xl bg-[#F8F9FB] p-4">

        <LearnerAvatar
          name={getLearnerName(enrollment)}
        />

        <div className="min-w-0 flex-1">

          <h3 className="font-semibold">
            {getLearnerName(enrollment)}
          </h3>

          <p className="mt-1 text-xs text-[#6B7280]">
            {getCourseName(enrollment)}
          </p>

        </div>

        <div className="text-right">

          <p className="text-xs text-[#6B7280]">
            Current due
          </p>

          <p className="mt-1 font-heading text-lg font-bold">
            {formatPaise(due)}
          </p>

        </div>

      </div>

      {/* PAYMENT AMOUNT */}

      <Field label="Payment amount (Rs)">

        <input
          type="number"
          min="0.01"
          max={due / 100}
          step="0.01"
          required
          value={form.amount}
          onChange={(event) =>
            change("amount", event.target.value)
          }
          placeholder="Enter amount received"
          className={inputClass}
        />

      </Field>

      <button
        type="button"
        onClick={() => change("amount", (due / 100).toFixed(2))}
        className="text-xs font-semibold underline decoration-[#FFB800] decoration-2 underline-offset-4"
      >
        Fill remaining balance
      </button>

      {/* PAYMENT METHOD */}

      <Field label="Payment method">

        <select
          value={form.paymentMethod}
          onChange={(event) =>
            change("paymentMethod", event.target.value)
          }
          className={inputClass}
        >

          {PAYMENT_METHODS.map((method) => (
            <option
              key={method.value}
              value={method.value}
            >
              {method.label}
            </option>
          ))}

        </select>

      </Field>

      {/* TRANSACTION REFERENCE */}

      {form.paymentMethod !== "cash" && (
        <Field label="Transaction reference">

          <input
            required
            value={form.transactionId}
            onChange={(event) =>
              change("transactionId", event.target.value)
            }
            placeholder="Enter actual transaction ID"
            className={inputClass}
          />

        </Field>
      )}

      {/* REMARKS */}

      <Field label="Remarks (optional)">

        <textarea
          rows={3}
          maxLength={500}
          value={form.remarks}
          onChange={(event) =>
            change("remarks", event.target.value)
          }
          placeholder="Second installment, fee balance, etc."
          className={inputClass}
        />

      </Field>

      {/* PAYMENT PREVIEW */}

      <div className="space-y-3 rounded-2xl bg-[#F8F9FB] p-4 text-sm">

        <div className="flex justify-between">

          <span className="text-[#6B7280]">
            Current balance
          </span>

          <span className="font-medium">
            {formatPaise(due)}
          </span>

        </div>

        <div className="flex justify-between">

          <span className="text-[#6B7280]">
            Payment to record
          </span>

          <span className="font-semibold">
            {formatPaise(enteredAmountPaise)}
          </span>

        </div>

        <div className="flex justify-between border-t border-[#E5E7EB] pt-3">

          <span className="font-semibold">
            Balance after payment
          </span>

          <Motion.span
            key={newBalance}
            initial={
              reduced
                ? false
                : { opacity: 0, y: 3 }
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: reduced ? 0 : 0.15,
            }}
            className="font-heading text-lg font-bold"
          >
            {formatPaise(newBalance)}
          </Motion.span>

        </div>

      </div>

      <div className="flex items-start gap-2 rounded-xl border border-[#E5E7EB] p-3 text-xs leading-5 text-[#6B7280]">

        <CircleAlert
          size={17}
          className="shrink-0"
        />

        <p>
          This records money already received. It does not
          process a UPI or card charge. If the connection drops
          during submission, check transaction history before
          retrying to avoid a duplicate entry.
        </p>

      </div>

    </FormDialog>
  );
}

// =====================================
// PAYMENT ACCOUNT CARD
// =====================================

function PaymentAccountCard({
  enrollment,
  onRecord,
  onHistory,
}) {
  const reduced = useReducedMotion();

  const total = Number(
    enrollment.totalFeePaise || 0
  );

  const paid = Number(
    enrollment.paidAmountPaise || 0
  );

  const due = getDuePaise(enrollment);

  const percentage =
    total > 0
      ? Math.min(100, (paid / total) * 100)
      : enrollment.paymentStatus === "paid"
        ? 100
        : 0;

  const canRecord =
    enrollment.status !== "cancelled" &&
    due > 0;

  return (
    <Motion.article
      initial={
        reduced
          ? false
          : { opacity: 0, y: 6 }
      }
      animate={{
        opacity: 1,
        y: 0,
      }}
      whileHover={
        reduced
          ? undefined
          : { y: -3 }
      }
      transition={{
        duration: 0.2,
      }}
      className="flex flex-col rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
    >

      {/* ACCOUNT HEADER */}

      <div className="flex items-start gap-3">

        <LearnerAvatar
          name={getLearnerName(enrollment)}
        />

        <div className="min-w-0 flex-1">

          <h3 className="break-words font-heading font-bold">
            {getLearnerName(enrollment)}
          </h3>

          <p className="mt-1 text-xs text-[#6B7280]">
            {getCourseName(enrollment)}
          </p>

        </div>

        <StatusBadge
          status={enrollment.paymentStatus}
        >
          {enrollment.paymentStatus === "partial"
            ? "Partial"
            : getDisplayLabel(enrollment.paymentStatus)}
        </StatusBadge>

      </div>

      <p className="mt-4 break-all text-[11px] text-[#6B7280]">
        {enrollment.enrollmentNumber}
      </p>

      {/* FINANCIAL DETAILS */}

      <div className="mt-4 space-y-4 rounded-xl bg-[#F8F9FB] p-4">

        <div className="flex justify-between gap-3 text-sm">

          <span className="text-[#6B7280]">
            Total fee
          </span>

          <span className="font-semibold">
            {formatPaise(total)}
          </span>

        </div>

        <div className="flex justify-between gap-3 text-sm">

          <span className="text-[#6B7280]">
            Amount paid
          </span>

          <span className="font-semibold text-[#1FA971]">
            {formatPaise(paid)}
          </span>

        </div>

        <div className="flex justify-between gap-3 border-t border-[#E5E7EB] pt-3">

          <span className="text-sm font-semibold">
            Outstanding
          </span>

          <span className={`font-heading font-bold ${
            due > 0 && enrollment.status !== "cancelled"
              ? "text-[#E5484D]"
              : "text-[#16181D]"
          }`}>
            {formatPaise(due)}
          </span>

        </div>

        <ProgressBar
          value={percentage}
          success={percentage >= 100}
          label="Payment completion"
        />

      </div>

      {enrollment.status === "cancelled" && (
        <p className="mt-3 text-xs text-[#E5484D]">
          Cancelled enrollment — payment recording disabled.
        </p>
      )}

      {/* ACTIONS */}

      <div className="mt-auto flex flex-wrap gap-2 pt-5">

        <button
          type="button"
          onClick={() => onHistory(enrollment)}
          className={`${secondaryButton} flex-1`}
        >
          <History size={16} />

          History
        </button>

        {canRecord ? (
          <button
            type="button"
            onClick={() => onRecord(enrollment)}
            className={`${primaryButton} flex-1`}
          >
            <Plus size={17} />

            Payment
          </button>
        ) : enrollment.paymentStatus === "paid" ? (
          <span className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#1FA971]/10 px-3 py-2 text-sm font-semibold text-[#1FA971]">

            <CheckCircle2 size={16} />

            Fully paid

          </span>
        ) : null}

      </div>

    </Motion.article>
  );
}

// =====================================
// SINGLE ENROLLMENT PAYMENT HISTORY
// =====================================

function PaymentHistoryDialog({
  enrollment,
  onClose,
}) {
  const loader = useCallback(
    (signal) =>
      getEnrollmentPaymentHistory(
        enrollment.id,
        signal
      ),
    [enrollment.id]
  );

  const resource = useApiResource(loader);

  const payments = (
    resource.data?.payments || []
  ).map((payment) => ({
    ...payment,

    learnerName: getLearnerName(enrollment),

    courseName: getCourseName(enrollment),

    enrollmentNumber: enrollment.enrollmentNumber,
  }));

  const summary = resource.data?.summary;

  return (
    <DetailsDialog
      title="Payment history"
      description={getLearnerName(enrollment)}
      onClose={onClose}
    >

      {resource.error ? (
        <ErrorState
          message={resource.error}
          onRetry={resource.refresh}
        />
      ) : resource.loading ? (
        <LoadingCards />
      ) : (
        <>

          {summary && (
            <div className="grid gap-3 sm:grid-cols-3">

              <div className="rounded-xl bg-[#F8F9FB] p-4">

                <p className="text-xs text-[#6B7280]">
                  Total fees
                </p>

                <p className="mt-2 font-heading font-bold">
                  {formatPaise(summary.totalFeePaise)}
                </p>

              </div>

              <div className="rounded-xl bg-[#F8F9FB] p-4">

                <p className="text-xs text-[#6B7280]">
                  Total paid
                </p>

                <p className="mt-2 font-heading font-bold text-[#1FA971]">
                  {formatPaise(summary.paidAmountPaise)}
                </p>

              </div>

              <div className="rounded-xl bg-[#F8F9FB] p-4">

                <p className="text-xs text-[#6B7280]">
                  Remaining
                </p>

                <p className="mt-2 font-heading font-bold">
                  {formatPaise(summary.dueAmountPaise)}
                </p>

              </div>

            </div>
          )}

          <TransactionList payments={payments} />

        </>
      )}

    </DetailsDialog>
  );
}

// =====================================
// GLOBAL TRANSACTION HISTORY
// =====================================

const HISTORY_PAGE_SIZE = 15;

function AllTransactions({
  enrollments,
  search,
  selectedEnrollmentId,
}) {
  const [page, setPage] = useState(1);

  const loader = useCallback(
    (signal) =>
      getAllEnrollmentPayments(enrollments, signal),
    [enrollments]
  );

  const resource = useApiResource(loader);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return (resource.data || []).filter((payment) => {
      if (
        selectedEnrollmentId &&
        payment.enrollmentId !== selectedEnrollmentId
      ) {
        return false;
      }

      const searchable = [
        payment.learnerName,
        payment.courseName,
        payment.receiptNumber,
        payment.transactionId,
        payment.paymentMethod,
        payment.enrollmentNumber,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return !query || searchable.includes(query);
    });

  }, [
    resource.data,
    search,
    selectedEnrollmentId,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / HISTORY_PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  if (resource.error) {
    return (
      <ErrorState
        message={resource.error}
        onRetry={resource.refresh}
      />
    );
  }

  if (resource.loading) {
    return (
      <div className="space-y-4">

        <p
          role="status"
          className="text-sm text-[#6B7280]"
        >
          Loading payment history from the backend...
        </p>

        <LoadingCards />

      </div>
    );
  }

  return (
    <div className="space-y-4">

      <div className="flex items-center justify-between">

        <p className="text-sm font-medium text-[#6B7280]">
          {filtered.length} transactions
        </p>

        <button
          type="button"
          onClick={resource.refresh}
          className={secondaryButton}
        >
          <RefreshCw size={16} />

          Refresh history
        </button>

      </div>

      <TransactionList
        payments={filtered.slice(
          (currentPage - 1) * HISTORY_PAGE_SIZE,
          currentPage * HISTORY_PAGE_SIZE
        )}
      />

      {filtered.length > 0 && (
        <Pagination
          page={currentPage}
          totalPages={totalPages}
          onChange={setPage}
        />
      )}

    </div>
  );
}

// =====================================
// MAIN PAYMENTS PAGE
// =====================================

const PAGE_SIZE = 12;

const tabs = [
  {
    id: "accounts",
    label: "Learner balances",
    icon: UsersRound,
  },
  {
    id: "history",
    label: "Transaction history",
    icon: History,
  },
];

export default function Payments() {
  const reduced = useReducedMotion();

  const [searchParams, setSearchParams] =
    useSearchParams();

  const selectedEnrollmentId =
    searchParams.get("enrollment") || "";

  const resource = useApiResource(
    getEnrollmentDirectory
  );

  const [view, setView] = useState("accounts");

  const [search, setSearch] = useState("");

  const [status, setStatus] = useState("all");

  const [page, setPage] = useState(1);

  const [editor, setEditor] = useState(null);

  const [history, setHistory] = useState(null);

  const [notice, setNotice] = useState("");

  const enrollments = resource.data || [];

  const summary = useMemo(
    () =>
      calculatePaymentSummary(
        resource.data || []
      ),
    [resource.data]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return (resource.data || []).filter((enrollment) => {

      if (
        selectedEnrollmentId &&
        enrollment.id !== selectedEnrollmentId
      ) {
        return false;
      }

      if (
        status !== "all" &&
        enrollment.paymentStatus !== status
      ) {
        return false;
      }

      const searchable = [
        getLearnerName(enrollment),
        getCourseName(enrollment),
        enrollment.learner?.phone,
        enrollment.learner?.email,
        enrollment.enrollmentNumber,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return !query || searchable.includes(query);
    });

  }, [
    resource.data,
    search,
    status,
    selectedEnrollmentId,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  function clearSelection() {
    setSearchParams(
      (previous) => {
        const updated = new URLSearchParams(previous);

        updated.delete("enrollment");

        return updated;
      },
      { replace: true }
    );

    setPage(1);
  }

  function handleSaved(response) {
    setEditor(null);

    const receiptNumber =
      response.payment?.receiptNumber;

    setNotice(
      receiptNumber
        ? `Payment recorded successfully. Receipt: ${receiptNumber}`
        : response.message || "Payment recorded successfully."
    );

    resource.refresh();
  }

  return (
    <AnimatedPage>

      <PageHeader
        title="Payments"
        description="Track actual course fees, outstanding balances and recorded transactions."
      >

        <Link
          to="/learners"
          className={secondaryButton}
        >
          <UsersRound size={16} />

          Learners
        </Link>

        <button
          type="button"
          onClick={resource.refresh}
          disabled={resource.loading}
          className={primaryButton}
        >
          <RefreshCw size={16} />

          Refresh
        </button>

      </PageHeader>

      {/* STATISTICS */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <StatCard
          title="Total recorded collections"
          value={
            resource.data
              ? formatPaise(summary.totalCollectedPaise)
              : null
          }
          icon={IndianRupee}
        />

        <StatCard
          title="Outstanding fees"
          value={
            resource.data
              ? formatPaise(summary.totalPendingPaise)
              : null
          }
          icon={Wallet}
        />

        <StatCard
          title="Fully paid accounts"
          value={
            resource.data
              ? summary.fullyPaid
              : null
          }
          icon={CheckCircle2}
        />

        <StatCard
          title="Accounts with dues"
          value={
            resource.data
              ? summary.pendingAccounts
              : null
          }
          icon={CircleAlert}
        />

      </div>

      {/* COLLECTION OVERVIEW */}

      {resource.data && !resource.error && (
        <CollectionOverview summary={summary} />
      )}

      <SuccessNotice
        message={notice}
        onDismiss={() => setNotice("")}
      />

      {/* SELECTED LEARNER FILTER */}

      {selectedEnrollmentId && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-white p-4">

          <p className="text-sm">

            Showing selected enrollment.

            <span className="ml-2 font-semibold">
              {enrollments.find(
                (item) => item.id === selectedEnrollmentId
              )?.learner?.name || ""}
            </span>

          </p>

          <button
            type="button"
            onClick={clearSelection}
            className={secondaryButton}
          >

            <X size={16} />

            Clear filter

          </button>

        </div>
      )}

      {/* TABS AND SEARCH */}

      <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-4">

        <div className="inline-flex max-w-full gap-1 rounded-xl bg-[#F3F4F6] p-1">

          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              onClick={() => {
                setView(id);
                setSearch("");
                setPage(1);
              }}
              className={`relative rounded-lg px-3 py-2.5 text-xs font-semibold sm:text-sm ${
                id === view
                  ? "text-[#16181D]"
                  : "text-[#6B7280]"
              }`}
            >

              {id === view && (
                <Motion.span
                  layoutId={
                    reduced
                      ? undefined
                      : "payments-active-tab"
                  }
                  transition={{
                    duration: reduced ? 0 : 0.2,
                  }}
                  className="absolute inset-0 rounded-lg bg-white shadow-sm"
                />
              )}

              <span className="relative flex items-center gap-2">

                <Icon size={17} />

                {label}

              </span>

            </button>
          ))}

        </div>

        <div className="flex flex-col gap-3 sm:flex-row">

          <div className="relative flex-1">

            <Search
              size={19}
              className="pointer-events-none absolute left-3 top-3 text-[#9CA3AF]"
            />

            <input
              type="search"
              aria-label="Search payment records"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder={
                view === "history"
                  ? "Search learner, receipt or transaction ID"
                  : "Search learner, course or enrollment"
              }
              className={`${inputClass} pl-10`}
            />

          </div>

          {view === "accounts" && (
            <select
              aria-label="Filter payment status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className={`${inputClass} sm:max-w-[200px]`}
            >

              <option value="all">
                All payment statuses
              </option>

              <option value="paid">
                Paid
              </option>

              <option value="partial">
                Partially paid
              </option>

              <option value="unpaid">
                Unpaid
              </option>

            </select>
          )}

        </div>

      </div>

      {/* REAL BACKEND DATA */}

      {resource.error ? (
        <ErrorState
          message={resource.error}
          onRetry={resource.refresh}
        />
      ) : resource.loading ? (
        <LoadingCards />
      ) : view === "history" ? (
        <AllTransactions
          enrollments={enrollments}
          search={search}
          selectedEnrollmentId={selectedEnrollmentId}
        />
      ) : visible.length === 0 ? (
        <EmptyState
          title="No payment accounts found"
          description="Complete an admission or change your filters to view learner payment accounts."
        >

          <Link
            to="/enquiries"
            className={primaryButton}
          >
            Manage admissions
          </Link>

        </EmptyState>
      ) : (
        <>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">

            {visible.map((enrollment) => (
              <PaymentAccountCard
                key={enrollment.id}
                enrollment={enrollment}
                onRecord={setEditor}
                onHistory={setHistory}
              />
            ))}

          </div>

          <Pagination
            page={currentPage}
            totalPages={totalPages}
            onChange={setPage}
          />

        </>
      )}

      {/* PAYMENT DIALOG */}

      {editor && (
        <PaymentEditor
          key={editor.id}
          enrollment={editor}
          onClose={() => setEditor(null)}
          onSuccess={handleSaved}
        />
      )}

      {/* PAYMENT HISTORY DIALOG */}

      {history && (
        <PaymentHistoryDialog
          key={history.id}
          enrollment={history}
          onClose={() => setHistory(null)}
        />
      )}

    </AnimatedPage>
  );
}