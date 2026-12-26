import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  motion as Motion,
  useReducedMotion,
  AnimatePresence,
} from "motion/react";

import {
  Wallet,
  IndianRupee,
  CircleAlert,
  CheckCircle2,
  Banknote,
  CreditCard,
  Smartphone,
  Landmark,
  Search,
  Download,
  History,
  ArrowUpRight,
  Plus,
  X,
  Receipt,
  UsersRound,
  SlidersHorizontal,
  Check,
} from "lucide-react";

import {
  PAYMENT_METHODS,
  getPaymentAccounts,
  getPaymentSummary,
  getPaymentHistory,
  recordPayment,
  downloadPaymentReceipt,
  formatMoney,
  formatPaymentDate,
} from "../services/paymentsApi.js";

// =====================================
// PAYMENT CONFIGURATION
// =====================================

const STATUS_CONFIG = {
  paid: {
    label: "Paid",
    style:
      "bg-[#1FA971]/10 text-[#1FA971]",
  },

  partial: {
    label: "Partially paid",
    style:
      "bg-[#F0F1F3] text-[#525761]",
  },

  pending: {
    label: "Pending",
    style:
      "bg-[#E5484D]/10 text-[#E5484D]",
  },
};

const METHOD_ICONS = {
  Cash: Banknote,
  UPI: Smartphone,
  Card: CreditCard,
  "Bank Transfer": Landmark,
};

const TABS = [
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

// =====================================
// ANIMATED STAT CARD
// =====================================

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  tone = "neutral",
}) {
  const reduceMotion = useReducedMotion();

  const colors = {
    neutral:
      "bg-[#F1F2F4] text-[#16181D]",

    success:
      "bg-[#1FA971]/10 text-[#1FA971]",

    warning:
      "bg-[#E5484D]/10 text-[#E5484D]",
  };

  return (
    <Motion.div
      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 12 }
      }
      animate={{ opacity: 1, y: 0 }}
      whileHover={
        reduceMotion
          ? undefined
          : { y: -3 }
      }
      transition={{ duration: 0.22 }}
      className="min-w-0 rounded-2xl border border-[#E8EAED] bg-white p-5 shadow-sm hover:shadow-md"
    >

      <div className="flex items-center justify-between gap-3">

        <p className="text-sm font-medium text-[#6B7280]">
          {title}
        </p>

        <div
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${colors[tone]}`}
        >
          <Icon size={21} strokeWidth={1.8} />
        </div>

      </div>

      <Motion.p
        key={value}
        initial={
          reduceMotion
            ? false
            : { opacity: 0.5, y: 5 }
        }
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="mt-3 break-words font-heading text-3xl font-bold tracking-tight text-[#16181D]"
      >
        {formatMoney(value)}
      </Motion.p>

      <p className="mt-2 text-xs leading-relaxed text-[#6B7280]">
        {description}
      </p>

    </Motion.div>
  );
}

// =====================================
// PAYMENT STATUS BADGE
// =====================================

function PaymentStatus({ status }) {
  const config =
    STATUS_CONFIG[status] ||
    STATUS_CONFIG.pending;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-semibold ${config.style}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />

      {config.label}
    </span>
  );
}

// =====================================
// LEARNER AVATAR
// =====================================

function LearnerAvatar({ name }) {
  const initials = String(name || "Learner")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) =>
      part.charAt(0).toUpperCase()
    )
    .join("");

  return (
    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#F1F2F4] font-heading text-xs font-bold text-[#16181D]">

      {initials}

    </div>
  );
}

// =====================================
// COLLECTION PROGRESS
// =====================================

function CollectionProgress({ summary }) {
  const reduceMotion = useReducedMotion();

  const learnerCount =
    summary.paidLearners +
    summary.partialLearners +
    summary.pendingLearners;

  return (
    <section className="grid gap-6 rounded-3xl border border-[#E8EAED] bg-white p-6 shadow-sm lg:grid-cols-[1.5fr_1fr]">

      <div>

        <div className="flex items-center justify-between gap-4">

          <div>

            <h2 className="font-heading text-lg font-bold text-[#16181D]">
              Collection overview
            </h2>

            <p className="mt-1 text-xs text-[#6B7280]">
              Course fees collected across all learners
            </p>

          </div>

          <Motion.span
            key={summary.collectionRate}
            initial={
              reduceMotion
                ? false
                : { opacity: 0.5, scale: 0.95 }
            }
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2 }}
            className="font-heading text-3xl font-bold text-[#16181D]"
          >
            {summary.collectionRate}%
          </Motion.span>

        </div>

        <div
          role="progressbar"
          aria-label="Fee collection percentage"
          aria-valuenow={summary.collectionRate}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-6 h-3 overflow-hidden rounded-full bg-[#EDEEF1]"
        >

          <Motion.div
            initial={
              reduceMotion
                ? false
                : { width: 0 }
            }
            animate={{
              width: `${summary.collectionRate}%`,
            }}
            transition={{
              duration: reduceMotion ? 0 : 0.25,
            }}
            className="h-full rounded-full bg-[#1FA971]"
          />

        </div>

        <div className="mt-4 flex flex-wrap justify-between gap-3 text-xs text-[#6B7280]">

          <span>
            Collected:{" "}

            <strong className="text-[#16181D]">
              {formatMoney(summary.collected)}
            </strong>
          </span>

          <span>
            Outstanding:{" "}

            <strong className="text-[#E5484D]">
              {formatMoney(summary.outstanding)}
            </strong>
          </span>

        </div>

      </div>

      <div className="grid grid-cols-3 gap-3 border-t border-[#E8EAED] pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">

        {[
          {
            label: "Paid",
            count: summary.paidLearners,
            color: "text-[#1FA971]",
          },
          {
            label: "Partial",
            count: summary.partialLearners,
            color: "text-[#16181D]",
          },
          {
            label: "Pending",
            count: summary.pendingLearners,
            color: "text-[#E5484D]",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl bg-[#F8F9FA] p-3"
          >

            <p className="text-xs text-[#6B7280]">
              {item.label}
            </p>

            <p
              className={`mt-2 font-heading text-2xl font-bold ${item.color}`}
            >
              {item.count}
            </p>

            <p className="mt-1 text-[11px] text-[#6B7280]">
              of {learnerCount} learners
            </p>

          </div>
        ))}

      </div>

    </section>
  );
}

// =====================================
// PAYMENT COLLECTION MODAL
// =====================================

function PaymentModal({
  account,
  onClose,
  onSubmit,
}) {
  const dialogRef = useRef(null);

  const reduceMotion = useReducedMotion();

  const [amount, setAmount] = useState(
    String(account.pendingAmount)
  );

  const [method, setMethod] = useState("UPI");

  const [reference, setReference] =
    useState("");

  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  const numericAmount = Number(amount);

  const remainingAfterPayment = Math.max(
    0,
    Math.round(
      (
        account.pendingAmount -
        (Number.isFinite(numericAmount)
          ? numericAmount
          : 0)
      ) * 100
    ) / 100
  );

  function handleSubmit(event) {
    event.preventDefault();

    setError("");

    const result = onSubmit({
      learnerId: account.learnerId,
      amount,
      method,
      reference,
    });

    if (!result.success) {
      setError(result.message);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="payment-modal-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl border-0 bg-white p-0 shadow-2xl backdrop:bg-black/50"
    >

      <Motion.div
        initial={
          reduceMotion
            ? false
            : {
                opacity: 0,
                scale: 0.98,
                y: 10,
              }
        }
        animate={{
          opacity: 1,
          scale: 1,
          y: 0,
        }}
        transition={{ duration: 0.2 }}
      >

        {/* MODAL HEADER */}

        <header className="flex items-start justify-between gap-4 border-b border-[#E8EAED] p-6">

          <div className="flex items-center gap-3">

            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#F3F4F6] text-[#16181D]">
              <Wallet size={23} />
            </div>

            <div>

              <h2
                id="payment-modal-title"
                className="font-heading text-xl font-bold text-[#16181D]"
              >
                Record payment
              </h2>

              <p className="mt-1 text-xs text-[#6B7280]">
                Add a payment received from a learner.
              </p>

            </div>

          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment form"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#F3F4F6] text-[#6B7280] hover:bg-[#E8EAED]"
          >
            <X size={19} />
          </button>

        </header>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 p-6"
        >

          {/* LEARNER INFORMATION */}

          <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#F8F9FA] p-4">

            <div className="flex min-w-0 items-center gap-3">

              <LearnerAvatar name={account.name} />

              <div className="min-w-0">

                <p className="font-semibold text-[#16181D]">
                  {account.name}
                </p>

                <p className="mt-1 text-xs text-[#6B7280]">
                  {account.courseName}
                </p>

              </div>

            </div>

            <div className="shrink-0 text-right">

              <p className="text-xs text-[#6B7280]">
                Outstanding
              </p>

              <p className="mt-1 font-heading text-lg font-bold text-[#E5484D]">
                {formatMoney(account.pendingAmount)}
              </p>

            </div>

          </div>

          {/* ENTER AMOUNT */}

          <div>

            <div className="mb-2 flex items-center justify-between gap-2">

              <label
                htmlFor="payment-amount"
                className="text-sm font-semibold text-[#16181D]"
              >
                Payment amount
              </label>

              <button
                type="button"
                onClick={() => {
                  setAmount(
                    String(account.pendingAmount)
                  );
                  setError("");
                }}
                className="text-xs font-semibold text-[#16181D] underline decoration-[#FFB800] decoration-2 underline-offset-4"
              >
                Pay full balance
              </button>

            </div>

            <div className="relative">

              <IndianRupee
                size={21}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#6B7280]"
              />

              <input
                id="payment-amount"
                type="number"
                inputMode="decimal"
                min="0.01"
                max={account.pendingAmount}
                step="0.01"
                required
                autoFocus
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value);
                  setError("");
                }}
                className="w-full rounded-xl border border-[#E0E2E6] py-4 pl-12 pr-4 font-heading text-2xl font-bold text-[#16181D] outline-none focus:border-[#FFB800] focus:ring-2 focus:ring-[#FFB800]/15"
              />

            </div>

            {numericAmount >
              account.pendingAmount && (
                <p className="mt-2 text-xs text-[#E5484D]">
                  Amount cannot exceed the outstanding balance.
                </p>
              )}

          </div>

          {/* PAYMENT METHODS */}

          <fieldset>

            <legend className="mb-3 text-sm font-semibold text-[#16181D]">
              Payment method
            </legend>

            <div className="grid grid-cols-2 gap-3">

              {PAYMENT_METHODS.map((item) => {
                const Icon = METHOD_ICONS[item];

                const active = method === item;

                return (
                  <label
                    key={item}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-xs font-semibold transition-colors ${
                      active
                        ? "border-[#FFB800] bg-[#FFB800]/5 text-[#16181D]"
                        : "border-[#E5E7EB] text-[#6B7280] hover:bg-[#F8F9FA]"
                    }`}
                  >

                    <input
                      type="radio"
                      name="payment-method"
                      value={item}
                      checked={active}
                      onChange={() =>
                        setMethod(item)
                      }
                      className="accent-[#FFB800]"
                    />

                    <Icon size={18} />

                    <span>{item}</span>

                  </label>
                );
              })}

            </div>

          </fieldset>

          {/* PAYMENT REFERENCE */}

          <div>

            <label
              htmlFor="payment-reference"
              className="mb-2 block text-sm font-semibold text-[#16181D]"
            >
              Transaction reference

              <span className="ml-1 text-xs font-normal text-[#9CA3AF]">
                (optional)
              </span>
            </label>

            <input
              id="payment-reference"
              type="text"
              maxLength={100}
              value={reference}
              onChange={(event) =>
                setReference(event.target.value)
              }
              placeholder="Reference or receipt number"
              autoComplete="off"
              className="w-full rounded-xl border border-[#E5E7EB] px-4 py-3 text-sm outline-none focus:border-[#FFB800]"
            />

          </div>

          {/* PAYMENT SUMMARY */}

          <div className="space-y-3 rounded-xl border border-[#E8EAED] bg-[#F8F9FA] p-4">

            <div className="flex items-center justify-between gap-3 text-sm">

              <span className="text-[#6B7280]">
                Current balance
              </span>

              <span className="font-semibold text-[#16181D]">
                {formatMoney(account.pendingAmount)}
              </span>

            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[#E8EAED] pt-3 text-sm">

              <span className="text-[#6B7280]">
                Balance after payment
              </span>

              <span className="font-bold text-[#16181D]">
                {formatMoney(remainingAfterPayment)}
              </span>

            </div>

          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#E5484D]/20 bg-[#E5484D]/5 p-3 text-xs text-[#E5484D]"
            >
              <CircleAlert
                size={16}
                className="shrink-0"
              />

              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E5E7EB] bg-white px-4 py-3.5 text-sm font-semibold text-[#16181D] hover:bg-[#F4F5F7]"
            >
              Cancel
            </button>

            <Motion.button
              type="submit"
              disabled={
                !amount ||
                !Number.isFinite(numericAmount) ||
                numericAmount <= 0 ||
                numericAmount >
                  account.pendingAmount
              }
              whileTap={
                reduceMotion
                  ? undefined
                  : { scale: 0.97 }
              }
              transition={{ duration: 0.15 }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFB800] px-4 py-3.5 text-sm font-bold text-[#16181D] hover:bg-[#E9A800] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Check size={18} />

              Record payment
            </Motion.button>

          </div>

          <p className="text-center text-xs leading-relaxed text-[#6B7280]">
            Records an already received payment. No money is transferred through this form.
          </p>

        </form>

      </Motion.div>

    </dialog>
  );
}

// =====================================
// LEARNER BALANCE ROW
// =====================================

function LearnerPaymentRow({
  account,
  onCollect,
}) {
  const reduceMotion = useReducedMotion();

  return (
    <Motion.tr
      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 5 }
      }
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="border-b border-[#ECEEF0] transition-colors last:border-b-0 hover:bg-[#F8F9FA]"
    >

      <td className="px-5 py-4">

        <div className="flex items-center gap-3">

          <LearnerAvatar name={account.name} />

          <div>

            <p className="whitespace-nowrap text-sm font-semibold text-[#16181D]">
              {account.name}
            </p>

            <p className="mt-1 text-xs text-[#6B7280]">
              {account.location}
            </p>

          </div>

        </div>

      </td>

      <td className="px-4 py-4 text-sm text-[#6B7280]">
        {account.courseName}
      </td>

      <td className="whitespace-nowrap px-4 py-4 text-sm font-semibold text-[#16181D]">
        {formatMoney(account.totalFee)}
      </td>

      <td className="whitespace-nowrap px-4 py-4 text-sm font-semibold text-[#1FA971]">
        {formatMoney(account.paidAmount)}
      </td>

      <td
        className={`whitespace-nowrap px-4 py-4 text-sm font-semibold ${
          account.pendingAmount > 0
            ? "text-[#E5484D]"
            : "text-[#6B7280]"
        }`}
      >
        {formatMoney(account.pendingAmount)}
      </td>

      <td className="px-4 py-4">

        <PaymentStatus status={account.status} />

        <div
          role="progressbar"
          aria-label={`${account.name} fee payment progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={account.progress}
          className="mt-2 h-1.5 w-24 overflow-hidden rounded-full bg-[#E5E7EB]"
        >

          <Motion.div
            initial={false}
            animate={{
              width: `${account.progress}%`,
            }}
            transition={{
              duration: reduceMotion ? 0 : 0.25,
            }}
            className="h-full rounded-full bg-[#1FA971]"
          />

        </div>

      </td>

      <td className="px-5 py-4 text-right">

        {account.pendingAmount > 0 ? (
          <Motion.button
            type="button"
            onClick={() => onCollect(account)}
            whileTap={
              reduceMotion
                ? undefined
                : { scale: 0.96 }
            }
            transition={{ duration: 0.15 }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#FFB800] px-3 py-2.5 text-xs font-bold text-[#16181D] hover:bg-[#E9A800]"
          >
            <Plus size={15} />

            Record
          </Motion.button>
        ) : (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-[#1FA971]">

            <CheckCircle2 size={16} />

            Settled

          </span>
        )}

      </td>

    </Motion.tr>
  );
}

// =====================================
// TRANSACTION HISTORY ROW
// =====================================

function TransactionRow({
  transaction,
  onDownload,
}) {
  const reduceMotion = useReducedMotion();

  const MethodIcon =
    METHOD_ICONS[transaction.method] ||
    Wallet;

  return (
    <Motion.tr
      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 5 }
      }
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="border-b border-[#ECEEF0] last:border-b-0 hover:bg-[#F8F9FA]"
    >

      <td className="px-5 py-4">

        <div className="flex items-center gap-3">

          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#1FA971]/10 text-[#1FA971]">

            <ArrowUpRight size={20} />

          </div>

          <div>

            <p className="whitespace-nowrap font-mono text-xs font-semibold text-[#16181D]">
              {transaction.id}
            </p>

            <p className="mt-1 whitespace-nowrap text-xs text-[#6B7280]">
              {formatPaymentDate(transaction.date)}
            </p>

          </div>

        </div>

      </td>

      <td className="px-4 py-4">

        <p className="whitespace-nowrap text-sm font-semibold text-[#16181D]">
          {transaction.learnerName}
        </p>

        <p className="mt-1 text-xs text-[#6B7280]">
          {transaction.courseName}
        </p>

      </td>

      <td className="px-4 py-4">

        <span className="inline-flex items-center gap-2 whitespace-nowrap text-sm text-[#6B7280]">

          <MethodIcon size={16} />

          {transaction.method || "Not recorded"}

        </span>

      </td>

      <td className="max-w-48 break-all px-4 py-4 text-xs text-[#6B7280]">
        {transaction.reference || "—"}
      </td>

      <td className="whitespace-nowrap px-4 py-4 text-sm font-bold text-[#1FA971]">
        {formatMoney(transaction.amount)}
      </td>

      <td className="px-5 py-4 text-right">

        <Motion.button
          type="button"
          onClick={() =>
            onDownload(transaction.id)
          }
          whileTap={
            reduceMotion
              ? undefined
              : { scale: 0.96 }
          }
          transition={{ duration: 0.15 }}
          className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#E5E7EB] bg-white px-3 py-2.5 text-xs font-semibold text-[#16181D] hover:bg-[#F1F2F4]"
        >
          <Download size={15} />

          Receipt
        </Motion.button>

      </td>

    </Motion.tr>
  );
}

// =====================================
// EMPTY STATE
// =====================================

function EmptyState({ onReset }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">

      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[#F3F4F6] text-[#6B7280]">

        <Search size={25} />

      </div>

      <h3 className="mt-4 font-heading text-lg font-bold text-[#16181D]">
        No matching records
      </h3>

      <p className="mt-2 text-sm text-[#6B7280]">
        Try changing your search or filters.
      </p>

      <button
        type="button"
        onClick={onReset}
        className="mt-4 rounded-xl bg-[#FFB800] px-4 py-2.5 text-sm font-semibold text-[#16181D]"
      >
        Reset filters
      </button>

    </div>
  );
}

// =====================================
// MAIN PAYMENTS PAGE
// =====================================

export default function Payments() {
  const reduceMotion = useReducedMotion();

  const [accounts, setAccounts] = useState(
    getPaymentAccounts
  );

  const [transactions, setTransactions] =
    useState(getPaymentHistory);

  const [activeTab, setActiveTab] =
    useState("accounts");

  const [search, setSearch] =
    useState("");

  const [statusFilter, setStatusFilter] =
    useState("all");

  const [selectedAccount, setSelectedAccount] =
    useState(null);

  const [notification, setNotification] =
    useState(null);

  const summary = useMemo(
    () => getPaymentSummary(accounts),
    [accounts]
  );

  // =====================================
  // FILTER LEARNER ACCOUNTS
  // =====================================

  const filteredAccounts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return accounts.filter((account) => {
      const matchesSearch = [
        account.name,
        account.location,
        account.courseName,
        account.learnerId,
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(query)
      );

      const matchesStatus =
        statusFilter === "all" ||
        account.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [accounts, search, statusFilter]);

  // =====================================
  // FILTER TRANSACTIONS
  // =====================================

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLowerCase();

    return transactions.filter((transaction) =>
      [
        transaction.id,
        transaction.learnerName,
        transaction.courseName,
        transaction.method,
        transaction.reference,
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(query)
      )
    );
  }, [transactions, search]);

  // =====================================
  // RECORD PAYMENT
  // =====================================

  function handlePayment(formData) {
    const result = recordPayment(formData);

    if (result.success) {
      setAccounts(getPaymentAccounts());

      setTransactions(getPaymentHistory());

      setSelectedAccount(null);

      setNotification({
        type: "success",
        message: result.message,
        receiptId: result.transaction.id,
      });
    }

    return result;
  }

  // =====================================
  // DOWNLOAD RECEIPT
  // =====================================

  function handleDownload(paymentId) {
    const result =
      downloadPaymentReceipt(paymentId);

    if (!result.success) {
      setNotification({
        type: "warning",
        message: result.message,
      });
    }
  }

  function resetFilters() {
    setSearch("");
    setStatusFilter("all");
  }

  function changeTab(tabId) {
    setActiveTab(tabId);
    resetFilters();
  }

  const visibleCount =
    activeTab === "accounts"
      ? filteredAccounts.length
      : filteredTransactions.length;

  // =====================================
  // RENDER PAGE
  // =====================================

  return (
    <Motion.main
      initial={
        reduceMotion ? false : { opacity: 0 }
      }
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="mx-auto w-full max-w-[1600px] space-y-6"
    >

      {/* PAGE HEADER */}

      <header className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <h1 className="font-heading text-3xl font-bold tracking-tight text-[#16181D] sm:text-4xl">
            Payments
          </h1>

          <p className="mt-2 text-sm text-[#6B7280]">
            Track learner fees, record payments and manage your revenue.
          </p>

        </div>

        <Motion.button
          type="button"
          disabled={summary.outstanding <= 0}
          whileHover={
            reduceMotion
              ? undefined
              : { y: -2 }
          }
          whileTap={
            reduceMotion
              ? undefined
              : { scale: 0.97 }
          }
          transition={{ duration: 0.18 }}
          onClick={() => {
            setActiveTab("accounts");
            setSearch("");
            setStatusFilter("all");

            const firstPending = accounts.find(
              (account) =>
                account.pendingAmount > 0
            );

            if (firstPending) {
              setSelectedAccount(firstPending);
            }
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-[#FFB800] px-5 py-3 text-sm font-bold text-[#16181D] hover:bg-[#E9A800] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={19} />

          Record payment
        </Motion.button>

      </header>

      {/* PAYMENT NOTIFICATION */}

      <AnimatePresence initial={false}>

        {notification && (
          <Motion.div
            role="status"
            initial={
              reduceMotion
                ? false
                : { opacity: 0, y: -8 }
            }
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${
              notification.type === "success"
                ? "border-[#1FA971]/20 bg-[#1FA971]/5"
                : "border-[#E5484D]/20 bg-[#E5484D]/5"
            }`}
          >

            <div className="flex items-center gap-3">

              {notification.type === "success" ? (
                <CheckCircle2
                  size={21}
                  className="shrink-0 text-[#1FA971]"
                />
              ) : (
                <CircleAlert
                  size={21}
                  className="shrink-0 text-[#E5484D]"
                />
              )}

              <span className="text-sm font-medium text-[#16181D]">
                {notification.message}
              </span>

            </div>

            <div className="flex items-center gap-3">

              {notification.receiptId && (
                <button
                  type="button"
                  onClick={() =>
                    handleDownload(
                      notification.receiptId
                    )
                  }
                  className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-semibold text-[#16181D]"
                >
                  <Download size={15} />

                  Download receipt
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  setNotification(null)
                }
                aria-label="Dismiss notification"
                className="text-[#6B7280]"
              >
                <X size={18} />
              </button>

            </div>

          </Motion.div>
        )}

      </AnimatePresence>

      {/* STATISTICS */}

      <section
        aria-label="Payment statistics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >

        <StatCard
          title="Total course fees"
          value={summary.totalFees}
          description="Combined fees of all learners"
          icon={Wallet}
        />

        <StatCard
          title="Total collected"
          value={summary.collected}
          description="Payments received to date"
          icon={CheckCircle2}
          tone="success"
        />

        <StatCard
          title="Outstanding fees"
          value={summary.outstanding}
          description={`${
            summary.partialLearners +
            summary.pendingLearners
          } learners with unpaid balances`}
          icon={CircleAlert}
          tone={
            summary.outstanding > 0
              ? "warning"
              : "neutral"
          }
        />

        <StatCard
          title="Collected today"
          value={summary.collectedToday}
          description="Today's recorded payments"
          icon={IndianRupee}
          tone="success"
        />

      </section>

      {/* COLLECTION OVERVIEW */}

      <CollectionProgress summary={summary} />

      {/* RECORDS SECTION */}

      <section className="overflow-hidden rounded-3xl border border-[#E8EAED] bg-white shadow-sm">

        <div className="border-b border-[#E8EAED] p-5">

          <div className="flex flex-wrap items-center justify-between gap-4">

            {/* ANIMATED TABS */}

            <div className="flex flex-wrap gap-1 rounded-xl bg-[#F3F4F6] p-1">

              {TABS.map((tab) => {
                const Icon = tab.icon;

                const active =
                  activeTab === tab.id;

                return (
                  <button
                    type="button"
                    key={tab.id}
                    aria-pressed={active}
                    onClick={() =>
                      changeTab(tab.id)
                    }
                    className={`relative flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs font-semibold sm:px-4 ${
                      active
                        ? "text-white"
                        : "text-[#6B7280]"
                    }`}
                  >

                    {active && (
                      <Motion.span
                        layoutId={
                          reduceMotion
                            ? undefined
                            : "payments-active-tab"
                        }
                        transition={{
                          duration: reduceMotion
                            ? 0
                            : 0.2,
                        }}
                        className="absolute inset-0 rounded-lg bg-[#16181D]"
                      />
                    )}

                    <Icon
                      size={16}
                      className="relative z-10"
                    />

                    <span className="relative z-10">
                      {tab.label}
                    </span>

                  </button>
                );
              })}

            </div>

            {/* SEARCH AND FILTER */}

            <div className="flex w-full flex-wrap gap-2 lg:w-auto">

              <div className="relative min-w-0 flex-1 lg:w-64">

                <Search
                  size={17}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]"
                />

                <input
                  type="search"
                  aria-label="Search payment records"
                  placeholder={
                    activeTab === "accounts"
                      ? "Search learner..."
                      : "Search transactions..."
                  }
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  className="w-full rounded-xl border border-[#E5E7EB] py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#FFB800]"
                />

              </div>

              {activeTab === "accounts" && (
                <div className="relative">

                  <SlidersHorizontal
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280]"
                  />

                  <select
                    aria-label="Filter payment status"
                    value={statusFilter}
                    onChange={(event) =>
                      setStatusFilter(
                        event.target.value
                      )
                    }
                    className="h-full rounded-xl border border-[#E5E7EB] bg-white py-2.5 pl-9 pr-3 text-xs font-medium text-[#16181D] outline-none focus:border-[#FFB800]"
                  >
                    <option value="all">
                      All statuses
                    </option>

                    <option value="paid">
                      Paid
                    </option>

                    <option value="partial">
                      Partially paid
                    </option>

                    <option value="pending">
                      Pending
                    </option>
                  </select>

                </div>
              )}

            </div>

          </div>

          <p className="mt-4 text-xs text-[#6B7280]">
            Showing {visibleCount}{" "}
            {activeTab === "accounts"
              ? "learner records"
              : "transactions"}
          </p>

        </div>

        {/* LEARNER BALANCE TABLE */}

        {activeTab === "accounts" && (
          filteredAccounts.length > 0 ? (
            <div className="overflow-x-auto">

              <table className="w-full min-w-[900px] text-left">

                <thead className="bg-[#F8F9FA] text-xs font-semibold text-[#6B7280]">

                  <tr>
                    <th className="px-5 py-4">
                      Learner
                    </th>

                    <th className="px-4 py-4">
                      Course
                    </th>

                    <th className="px-4 py-4">
                      Course fee
                    </th>

                    <th className="px-4 py-4">
                      Paid
                    </th>

                    <th className="px-4 py-4">
                      Balance
                    </th>

                    <th className="px-4 py-4">
                      Status
                    </th>

                    <th className="px-5 py-4 text-right">
                      Action
                    </th>
                  </tr>

                </thead>

                <tbody>

                  {filteredAccounts.map((account) => (
                    <LearnerPaymentRow
                      key={account.learnerId}
                      account={account}
                      onCollect={setSelectedAccount}
                    />
                  ))}

                </tbody>

              </table>

            </div>
          ) : (
            <EmptyState onReset={resetFilters} />
          )
        )}

        {/* TRANSACTION HISTORY TABLE */}

        {activeTab === "history" && (
          filteredTransactions.length > 0 ? (
            <div className="overflow-x-auto">

              <table className="w-full min-w-[800px] text-left">

                <thead className="bg-[#F8F9FA] text-xs font-semibold text-[#6B7280]">

                  <tr>

                    <th className="px-5 py-4">
                      Transaction
                    </th>

                    <th className="px-4 py-4">
                      Learner
                    </th>

                    <th className="px-4 py-4">
                      Method
                    </th>

                    <th className="px-4 py-4">
                      Reference
                    </th>

                    <th className="px-4 py-4">
                      Amount
                    </th>

                    <th className="px-5 py-4 text-right">
                      Receipt
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {filteredTransactions.map(
                    (transaction) => (
                      <TransactionRow
                        key={transaction.id}
                        transaction={transaction}
                        onDownload={handleDownload}
                      />
                    )
                  )}

                </tbody>

              </table>

            </div>
          ) : (
            <EmptyState onReset={resetFilters} />
          )
        )}

        <footer className="flex items-center gap-2 border-t border-[#E8EAED] px-5 py-4 text-xs text-[#6B7280]">

          <Receipt size={16} />

          Payment records are stored locally for the FirstGear demo.

        </footer>

      </section>

      {/* RECORD PAYMENT MODAL */}

      {selectedAccount && (
        <PaymentModal
          key={selectedAccount.learnerId}
          account={selectedAccount}
          onClose={() =>
            setSelectedAccount(null)
          }
          onSubmit={handlePayment}
        />
      )}

    </Motion.main>
  );
}