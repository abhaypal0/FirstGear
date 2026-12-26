import {
  useMemo,
  useState,
} from "react";

import {
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  FileCheck2,
  IdCard,
  LoaderCircle,
  RefreshCw,
  Search,
  ShieldAlert,
  Trophy,
  X,
} from "lucide-react";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";

import useApiResource from "../hooks/useApiResource.js";

import LicenceDetails from "../components/LicenceDetails.jsx";

import {
  LICENCE_STAGES,
  getRTORecords,
  getLicenceStage,
  getExpiry,
  getNextAppointment,
  calculateRTOStats,
  formatStatus,
  formatDate,
} from "../services/rtoApi.js";

const STAGE_ICONS = {
  documents: ClipboardCheck,
  ll: IdCard,
  waiting: Clock3,
  dl: CalendarClock,
  passed: Trophy,
  attention: ShieldAlert,
};

const STAGE_STYLES = {
  documents: {
    icon: "bg-[#F3F4F6] text-[#16181D]",
    border: "border-t-[#9CA3AF]",
  },

  ll: {
    icon: "bg-[#F3F4F6] text-[#16181D]",
    border: "border-t-[#16181D]",
  },

  waiting: {
    icon: "bg-[#FFB800]/12 text-[#946800]",
    border: "border-t-[#FFB800]",
  },

  dl: {
    icon: "bg-[#F3F4F6] text-[#16181D]",
    border: "border-t-[#16181D]",
  },

  passed: {
    icon: "bg-[#1FA971]/10 text-[#1FA971]",
    border: "border-t-[#1FA971]",
  },

  attention: {
    icon: "bg-[#E5484D]/10 text-[#E5484D]",
    border: "border-t-[#E5484D]",
  },
};

function Avatar({ name }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return (
    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#16181D] text-xs font-bold text-white">
      {initials}
    </div>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
  tone = "default",
  index = 0,
}) {
  const reducedMotion = useReducedMotion();

  const colors = {
    default: "bg-[#F3F4F6] text-[#16181D]",
    amber: "bg-[#FFB800]/12 text-[#946800]",
    warning: "bg-[#E5484D]/10 text-[#E5484D]",
    success: "bg-[#1FA971]/10 text-[#1FA971]",
  };

  return (
    <motion.div
      initial={
        reducedMotion ? false : { opacity: 0, y: 8 }
      }
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.2,
        delay: reducedMotion ? 0 : index * 0.025,
      }}
      whileHover={
        reducedMotion ? undefined : { y: -3 }
      }
      className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-[#6B7280]">
          {title}
        </p>

        <div
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${colors[tone]}`}
        >
          <Icon size={20} />
        </div>
      </div>

      <motion.p
        key={value}
        initial={
          reducedMotion ? false : { opacity: 0, y: 4 }
        }
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.15 }}
        className="mt-4 font-heading text-3xl font-bold tracking-tight text-[#16181D]"
      >
        {value}
      </motion.p>
    </motion.div>
  );
}

function ExpiryBadge({ record }) {
  const expiry = getExpiry(record);

  if (expiry.days === null) return null;

  if (expiry.expired) {
    return (
      <span className="flex items-center gap-1.5 rounded-lg bg-[#E5484D]/10 px-2.5 py-2 text-xs font-semibold text-[#E5484D]">
        <AlertTriangle size={13} />

        {expiry.type} expired
      </span>
    );
  }

  return (
    <span
      className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium ${
        expiry.warning
          ? "bg-[#E5484D]/10 text-[#E5484D]"
          : "bg-[#F3F4F6] text-[#6B7280]"
      }`}
    >
      <CalendarClock size={13} />

      {expiry.type} ·{" "}
      {expiry.days === 0
        ? "Expires today"
        : `${expiry.days} days left`}
    </span>
  );
}

function WaitingProgress({ remaining }) {
  if (remaining === null) return null;

  const progress = Math.max(
    0,
    Math.min(100, ((30 - remaining) / 30) * 100)
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-[#6B7280]">
          Waiting period
        </span>

        <span className="font-semibold text-[#946800]">
          {Math.max(0, remaining)} days left
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-[#F3F4F6]">
        <motion.div
          initial={false}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.2 }}
          className="h-full rounded-full bg-[#FFB800]"
        />
      </div>
    </div>
  );
}

function DocumentProgress({ record }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-[#6B7280]">
          Listed documents
        </span>

        <span className="font-semibold">
          {record.verifiedDocuments}/
          {record.documents.length}
        </span>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-[#F3F4F6]">
        <motion.div
          initial={false}
          animate={{
            width: `${record.documentProgress || 0}%`,
          }}
          transition={{ duration: 0.2 }}
          className="h-full rounded-full bg-[#1FA971]"
        />
      </div>
    </div>
  );
}

function StatusLine({ label, status }) {
  const warning = [
    "cancelled",
    "rejected",
    "expired",
    "on_hold",
    "test_failed",
  ].includes(status);

  const success = [
    "licence_issued",
    "test_passed",
    "documents_verified",
  ].includes(status);

  return (
    <div className="flex items-start justify-between gap-3 text-xs">
      <span className="shrink-0 text-[#6B7280]">
        {label}
      </span>

      <span
        className={`text-right font-semibold ${
          warning
            ? "text-[#E5484D]"
            : success
              ? "text-[#146C48]"
              : "text-[#16181D]"
        }`}
      >
        {formatStatus(status)}
      </span>
    </div>
  );
}

function LicenceCard({ record, onOpen }) {
  const reducedMotion = useReducedMotion();

  const stage = getLicenceStage(record);
  const expiry = getExpiry(record);
  const nextAppointment = getNextAppointment(record);

  return (
    <motion.button
      type="button"
      layout={reducedMotion ? false : "position"}
      initial={
        reducedMotion ? false : { opacity: 0, y: 6 }
      }
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      whileHover={
        reducedMotion ? undefined : { y: -2 }
      }
      transition={{ duration: 0.18 }}
      onClick={() => onOpen(record.id)}
      className={`w-full rounded-xl border bg-white p-4 text-left shadow-sm transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-[#FFB800] ${
        expiry.warning || expiry.expired
          ? "border-[#E5484D]/35"
          : "border-[#E5E7EB]"
      }`}
    >
      <div className="flex items-start gap-3">
        <Avatar name={record.learnerName} />

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-[#16181D]">
            {record.learnerName}
          </p>

          <p className="mt-1 truncate text-xs text-[#6B7280]">
            {record.courseName}
          </p>
        </div>

        <ArrowUpRight
          size={16}
          className="shrink-0 text-[#9CA3AF]"
        />
      </div>

      <div className="mt-4 flex flex-wrap gap-2 text-xs">
        <span className="rounded-md border border-[#E5E7EB] px-2 py-1 font-semibold">
          {record.licenceClass}
        </span>

        {record.rtoCode && (
          <span className="rounded-md bg-[#F3F4F6] px-2 py-1 text-[#6B7280]">
            {record.rtoCode}
          </span>
        )}
      </div>

      <div className="mt-4 space-y-2 border-t border-[#F3F4F6] pt-4">
        <StatusLine
          label="LL"
          status={record.learnerLicence.status}
        />

        <StatusLine
          label="DL"
          status={record.drivingLicence.status}
        />
      </div>

      {stage === "documents" && (
        <div className="mt-4">
          <DocumentProgress record={record} />
        </div>
      )}

      {stage === "waiting" && (
        <div className="mt-4">
          <WaitingProgress remaining={record.waitingDays} />

          <p className="mt-2 text-xs text-[#6B7280]">
            Eligibility date:{" "}
            {formatDate(record.eligibilityDate)}
          </p>
        </div>
      )}

      {nextAppointment && (
        <div className="mt-4 flex items-start gap-2 rounded-lg bg-[#F8F9FB] p-3">
          <CalendarClock
            size={16}
            className="shrink-0 text-[#6B7280]"
          />

          <div>
            <p className="text-xs font-semibold">
              {nextAppointment.testType} appointment
            </p>

            <p className="mt-1 text-xs text-[#6B7280]">
              {formatDate(
                nextAppointment.appointmentDate
              )}
            </p>
          </div>
        </div>
      )}

      {stage === "passed" && (
        <div className="mt-4 flex items-center gap-2 rounded-lg bg-[#1FA971]/10 p-3 text-xs font-semibold text-[#146C48]">
          <CheckCircle2 size={16} />

          {record.drivingLicence.status === "licence_issued"
            ? "Driving licence issued"
            : record.drivingLicence.status === "test_passed"
              ? "Driving test passed"
              : "Learner licence issued"}
        </div>
      )}

      {expiry.days !== null && (
        <div className="mt-4">
          <ExpiryBadge record={record} />
        </div>
      )}
    </motion.button>
  );
}

function StageColumn({
  stage,
  records,
  onOpen,
  expanded = false,
}) {
  const Icon = STAGE_ICONS[stage.id];
  const styles = STAGE_STYLES[stage.id];

  return (
    <section
      className={`min-w-0 rounded-2xl border border-t-4 border-[#E5E7EB] bg-[#F8F9FB] ${styles.border} ${
        expanded
          ? "w-full"
          : "xl:w-[300px] xl:shrink-0"
      }`}
    >
      <div className="flex items-start gap-3 border-b border-[#E5E7EB] p-4">
        <div
          className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${styles.icon}`}
        >
          <Icon size={19} />
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="font-heading text-sm font-bold text-[#16181D]">
            {stage.title}
          </h2>

          <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
            {stage.description}
          </p>
        </div>

        <span className="rounded-md border border-[#E5E7EB] bg-white px-2 py-1 text-xs font-semibold">
          {records.length}
        </span>
      </div>

      <div
        className={
          expanded
            ? "grid gap-3 p-3 sm:grid-cols-2 2xl:grid-cols-3"
            : "min-h-44 space-y-3 p-3"
        }
      >
        <AnimatePresence initial={false}>
          {records.map((record) => (
            <LicenceCard
              key={record.id}
              record={record}
              onOpen={onOpen}
            />
          ))}
        </AnimatePresence>

        {records.length === 0 && (
          <div className="grid min-h-32 place-items-center rounded-xl border border-dashed border-[#D1D5DB] p-4 text-center">
            <div>
              <Icon
                size={23}
                className="mx-auto text-[#9CA3AF]"
              />

              <p className="mt-2 text-xs text-[#6B7280]">
                No records in this stage
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function LoadingState() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }, (_, index) => (
        <div
          key={index}
          className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 motion-safe:animate-pulse"
        >
          <div className="h-6 w-32 rounded-lg bg-[#E5E7EB]" />

          <div className="h-24 rounded-xl bg-[#F3F4F6]" />

          <div className="h-24 rounded-xl bg-[#F3F4F6]" />
        </div>
      ))}
    </div>
  );
}

export default function LicenceTracker() {
  const reducedMotion = useReducedMotion();

  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [expiryFilter, setExpiryFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(null);

  const {
    data,
    loading,
    error,
    refresh,
  } = useApiResource(getRTORecords);

  const records = data || [];

  const stats = calculateRTOStats(records);

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();

    return (data || []).filter((record) => {
      const searchableText = [
        record.learnerName,
        record.learnerPhone,
        record.courseName,
        record.licenceClass,
        record.rtoCode,
        record.learnerLicence.licenceNumber,
        record.drivingLicence.licenceNumber,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (
        query &&
        !searchableText.includes(query)
      ) {
        return false;
      }

      if (
        stageFilter !== "all" &&
        getLicenceStage(record) !== stageFilter
      ) {
        return false;
      }

      const expiry = getExpiry(record);

      if (
        expiryFilter === "expiring" &&
        !expiry.warning
      ) {
        return false;
      }

      if (
        expiryFilter === "expired" &&
        !expiry.expired
      ) {
        return false;
      }

      return true;
    });
  }, [data, search, stageFilter, expiryFilter]);

  const visibleStages = LICENCE_STAGES.filter(
    (stage) =>
      stageFilter === "all" ||
      stage.id === stageFilter
  );

  const alerts = stats.expiring + stats.expired;

  const filtersActive =
    Boolean(search.trim()) ||
    stageFilter !== "all" ||
    expiryFilter !== "all";

  function resetFilters() {
    setSearch("");
    setStageFilter("all");
    setExpiryFilter("all");
  }

  return (
    <motion.main
      initial={
        reducedMotion ? false : { opacity: 0, y: 8 }
      }
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="mx-auto max-w-[1800px] space-y-6"
    >
      {/* Page header */}

      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 flex items-center gap-2 text-xs font-medium text-[#6B7280]">
            <IdCard size={15} />

            RTO management
          </p>

          <h1 className="font-heading text-3xl font-bold tracking-tight text-[#16181D] sm:text-4xl">
            Licence tracker
          </h1>

          <p className="mt-2 text-sm text-[#6B7280]">
            Track learner licences, document verification
            and driving test progress.
          </p>
        </div>

        <motion.button
          type="button"
          onClick={refresh}
          disabled={loading}
          whileTap={
            reducedMotion
              ? undefined
              : { scale: 0.97 }
          }
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFB800] px-5 py-3 text-sm font-semibold text-[#16181D] transition hover:bg-[#EBA900] disabled:opacity-50"
        >
          <RefreshCw
            size={18}
            className={
              loading ? "animate-spin" : ""
            }
          />

          Refresh records
        </motion.button>
      </header>

      {/* Statistics */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-5">
        <StatCard
          title="Total RTO records"
          value={data ? stats.total : "—"}
          icon={FileCheck2}
          index={0}
        />

        <StatCard
          title="Waiting period"
          value={data ? stats.waiting : "—"}
          icon={Clock3}
          tone="amber"
          index={1}
        />

        <StatCard
          title="Expiring within 15 days"
          value={data ? stats.expiring : "—"}
          icon={AlertTriangle}
          tone={stats.expiring ? "warning" : "default"}
          index={2}
        />

        <StatCard
          title="Passed / issued"
          value={data ? stats.passed : "—"}
          icon={Trophy}
          tone="success"
          index={3}
        />
      </div>

      {/* Expiry warning */}

      <AnimatePresence>
        {alerts > 0 && (
          <motion.div
            initial={
              reducedMotion
                ? false
                : { opacity: 0, y: -5 }
            }
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            role="alert"
            className="flex flex-col items-start justify-between gap-4 rounded-xl border border-[#E5484D]/20 bg-[#E5484D]/8 p-5 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle
                size={22}
                className="shrink-0 text-[#E5484D]"
              />

              <div>
                <p className="font-semibold text-[#E5484D]">
                  Licence expiry warning
                </p>

                <p className="mt-1 text-sm text-[#E5484D]">
                  {stats.expiring} expiring within 15
                  days and {stats.expired} already
                  expired.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStageFilter("all");

                setExpiryFilter(
                  stats.expiring > 0
                    ? "expiring"
                    : "expired"
                );
              }}
              className="shrink-0 rounded-lg border border-[#E5484D]/30 px-4 py-2 text-sm font-semibold text-[#E5484D] transition hover:bg-[#E5484D]/10"
            >
              Review licences
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* API error */}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E5484D]/20 bg-[#E5484D]/8 p-5 text-sm text-[#E5484D]"
        >
          <AlertTriangle
            size={20}
            className="shrink-0"
          />

          <span className="flex-1">
            {error.message || String(error)}
          </span>

          <button
            type="button"
            onClick={refresh}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Filters */}

      <section className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-[#E5E7EB] px-4 py-3 transition focus-within:border-[#FFB800]">
            <Search
              size={19}
              className="shrink-0 text-[#6B7280]"
            />

            <input
              aria-label="Search licence records"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search learner, licence number, phone..."
              className="w-full min-w-0 bg-transparent text-sm outline-none"
            />

            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch("")}
              >
                <X size={17} />
              </button>
            )}
          </div>

          <select
            aria-label="Licence stage"
            value={stageFilter}
            onChange={(event) =>
              setStageFilter(event.target.value)
            }
            className="rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm outline-none focus:border-[#FFB800]"
          >
            <option value="all">
              All licence stages
            </option>

            {LICENCE_STAGES.map((stage) => (
              <option
                key={stage.id}
                value={stage.id}
              >
                {stage.title}
              </option>
            ))}
          </select>

          <select
            aria-label="Expiry filter"
            value={expiryFilter}
            onChange={(event) =>
              setExpiryFilter(event.target.value)
            }
            className="rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm outline-none focus:border-[#FFB800]"
          >
            <option value="all">
              All expiry statuses
            </option>

            <option value="expiring">
              Expiring within 15 days
            </option>

            <option value="expired">
              Already expired
            </option>
          </select>

          {filtersActive && (
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-xl border border-[#E5E7EB] px-4 py-3 text-sm font-medium text-[#16181D] transition hover:bg-[#F3F4F6]"
            >
              Clear filters
            </button>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 text-xs text-[#6B7280]">
          <span>
            {filteredRecords.length} of {records.length} records
          </span>

          {loading && (
            <span className="flex items-center gap-2">
              <LoaderCircle
                size={14}
                className="animate-spin"
              />

              Refreshing
            </span>
          )}
        </div>
      </section>

      {/* Animated Kanban board */}

      {loading && !data ? (
        <LoadingState />
      ) : !data ? (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-12 text-center text-sm text-[#6B7280]">
          Licence records are currently unavailable.
        </div>
      ) : records.length === 0 ? (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-12 text-center shadow-sm">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#F3F4F6]">
            <IdCard
              size={30}
              className="text-[#6B7280]"
            />
          </div>

          <h2 className="mt-5 font-heading text-lg font-semibold">
            No licence records yet
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm text-[#6B7280]">
            RTO records will appear here when they are
            created in the backend.
          </p>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-10 text-center">
          <Search
            size={28}
            className="mx-auto text-[#9CA3AF]"
          />

          <p className="mt-3 font-semibold">
            No matching licence records
          </p>

          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-xl bg-[#FFB800] px-4 py-2 text-sm font-semibold"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-bold">
              Licence pipeline
            </h2>

            {stageFilter === "all" && (
              <p className="hidden text-xs text-[#6B7280] xl:block">
                Scroll horizontally to view all stages
              </p>
            )}
          </div>

          <div
            className={
              stageFilter === "all"
                ? "grid min-w-0 grid-cols-1 items-start gap-4 pb-4 sm:grid-cols-2 lg:grid-cols-3 xl:flex xl:overflow-x-auto"
                : "min-w-0"
            }
          >
            {visibleStages.map((stage) => (
              <StageColumn
                key={stage.id}
                stage={stage}
                records={filteredRecords.filter(
                  (record) =>
                    getLicenceStage(record) === stage.id
                )}
                expanded={stageFilter !== "all"}
                onOpen={setSelectedId}
              />
            ))}
          </div>
        </div>
      )}

      {/* Details modal */}

      {selectedId && (
        <LicenceDetails
          key={selectedId}
          recordId={selectedId}
          onClose={() => setSelectedId(null)}
        />
      )}
    </motion.main>
  );
}