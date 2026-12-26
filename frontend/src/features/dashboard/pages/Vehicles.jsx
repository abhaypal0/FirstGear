import {
  useMemo,
  useState,
} from "react";

import { Link } from "react-router-dom";

import {
  motion as Motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import {
  CarFront,
  Bike,
  Search,
  Wrench,
  ShieldCheck,
  CalendarDays,
  CircleAlert,
  CheckCircle2,
  SlidersHorizontal,
  ArrowUpRight,
  X,
  RotateCcw,
  AlertTriangle,
  Clock3,
  Gauge,
  ChevronDown,
} from "lucide-react";

import {
  getFleet,
  getFleetStats,
  updateVehicleStatus,
} from "../services/fleetApi.js";

// =====================================
// CONSTANTS
// =====================================

const STATUS_CONFIG = {
  available: {
    label: "Available",
    className:
      "bg-[#1FA971]/10 text-[#1FA971]",
  },

  maintenance: {
    label: "Maintenance",
    className:
      "bg-[#E5484D]/10 text-[#E5484D]",
  },

  breakdown: {
    label: "Breakdown",
    className:
      "bg-[#E5484D]/10 text-[#E5484D]",
  },
};

const TYPE_FILTERS = [
  { value: "all", label: "All vehicles" },
  { value: "car", label: "Cars" },
  { value: "scooter", label: "Scooters" },
];

const STATUS_FILTERS = [
  { value: "all", label: "All statuses" },
  { value: "available", label: "Available" },
  { value: "maintenance", label: "Maintenance" },
  { value: "breakdown", label: "Breakdown" },
  { value: "alerts", label: "Due / expiry alerts" },
];

// =====================================
// FORMATTING HELPERS
// =====================================

function formatDate(date) {
  if (!date) return "Not recorded";

  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) {
    return "Not recorded";
  }

  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function remainingLabel(days) {
  if (days === null) return "Not recorded";

  if (days < 0) {
    return `${Math.abs(days)} days overdue`;
  }

  if (days === 0) return "Due today";

  if (days === 1) return "1 day left";

  return `${days} days left`;
}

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

  const styles = {
    neutral: "bg-[#F1F2F4] text-[#16181D]",
    success: "bg-[#1FA971]/10 text-[#1FA971]",
    warning: "bg-[#E5484D]/10 text-[#E5484D]",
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
        reduceMotion ? undefined : { y: -3 }
      }
      transition={{ duration: 0.22 }}
      className="rounded-2xl border border-[#E8EAED] bg-white p-5 shadow-sm"
    >
      <div className="flex items-start justify-between gap-4">

        <p className="text-sm font-medium text-[#6B7280]">
          {title}
        </p>

        <div
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${styles[tone]}`}
        >
          <Icon size={21} strokeWidth={1.8} />
        </div>

      </div>

      <Motion.p
        key={value}
        initial={
          reduceMotion
            ? false
            : { opacity: 0.4, y: 7 }
        }
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="mt-1 font-heading text-4xl font-bold tracking-tight text-[#16181D]"
      >
        {value}
      </Motion.p>

      <p className="mt-2 text-xs text-[#6B7280]">
        {description}
      </p>
    </Motion.div>
  );
}

// =====================================
// VEHICLE STATUS BADGE
// =====================================

function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || {
    label: "Unknown",
    className: "bg-[#F3F4F6] text-[#6B7280]",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold ${config.className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />

      {config.label}
    </span>
  );
}

// =====================================
// SERVICE / INSURANCE INFORMATION
// =====================================

function DateInfo({
  icon: Icon,
  title,
  date,
  days,
  warning,
}) {
  return (
    <div className="flex items-center justify-between gap-3">

      <div className="flex items-center gap-3">

        <div
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
            warning
              ? "bg-[#E5484D]/10 text-[#E5484D]"
              : "bg-[#F3F4F6] text-[#6B7280]"
          }`}
        >
          <Icon size={18} />
        </div>

        <div>
          <p className="text-xs text-[#6B7280]">
            {title}
          </p>

          <p className="mt-0.5 text-sm font-semibold text-[#16181D]">
            {formatDate(date)}
          </p>
        </div>

      </div>

      <span
        className={`text-right text-xs font-semibold ${
          warning
            ? "text-[#E5484D]"
            : "text-[#6B7280]"
        }`}
      >
        {remainingLabel(days)}
      </span>

    </div>
  );
}

// =====================================
// VEHICLE CARD
// =====================================

function VehicleCard({
  vehicle,
  onStatusChange,
}) {
  const reduceMotion = useReducedMotion();

  const [nextStatus, setNextStatus] = useState(null);

  const [showLessons, setShowLessons] = useState(false);

  const isCar = vehicle.type === "car";

  const isAvailable =
    vehicle.status === "available";

  const VehicleIcon = isCar ? CarFront : Bike;

  function handleConfirm() {
    if (!nextStatus) return;

    onStatusChange(vehicle.id, nextStatus);

    setNextStatus(null);
  }

  return (
    <Motion.article
      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 12 }
      }
      animate={{ opacity: 1, y: 0 }}
      whileHover={
        reduceMotion ? undefined : { y: -3 }
      }
      transition={{ duration: 0.22 }}
      className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-[#E8EAED] bg-white shadow-sm transition-shadow hover:shadow-lg"
    >

      {/* VEHICLE VISUAL */}

      <div className="relative flex h-36 items-center justify-center overflow-hidden bg-[#F4F5F7]">

        <div
          aria-hidden="true"
          className="absolute h-32 w-32 rounded-full border border-[#16181D]/5"
        />

        <div
          aria-hidden="true"
          className="absolute h-48 w-48 rounded-full border border-[#16181D]/5"
        />

        <div
          aria-hidden="true"
          className="absolute bottom-5 left-1/2 h-2 w-28 -translate-x-1/2 rounded-full bg-[#16181D]/10 blur-sm"
        />

        <Motion.div
          whileHover={
            reduceMotion
              ? undefined
              : {
                  x: 8,
                  scale: 1.06,
                }
          }
          transition={{ duration: 0.22 }}
          className="relative text-[#343840]"
        >
          <VehicleIcon
            size={84}
            strokeWidth={1.3}
          />
        </Motion.div>

        <div className="absolute left-4 top-4 rounded-lg border border-white bg-white/90 px-3 py-1.5 text-xs font-bold text-[#16181D]">
          {vehicle.id}
        </div>

        <div className="absolute right-4 top-4">
          <StatusBadge status={vehicle.status} />
        </div>

      </div>

      {/* VEHICLE DETAILS */}

      <div className="flex flex-1 flex-col p-5">

        <div className="flex items-start justify-between gap-3">

          <div className="min-w-0">

            <p className="text-xs font-medium text-[#6B7280]">
              {vehicle.name}
            </p>

            <h2 className="mt-1 font-heading text-lg font-bold leading-tight text-[#16181D]">
              {vehicle.model}
            </h2>

          </div>

          <span className="rounded-lg border border-[#E8EAED] px-2 py-1 text-[11px] font-medium capitalize text-[#6B7280]">
            {vehicle.type}
          </span>

        </div>

        {/* REGISTRATION NUMBER */}

        <div className="mt-4 inline-flex self-start rounded-lg border border-[#E0E2E6] bg-[#F8F9FA] px-3 py-2 font-mono text-sm font-bold tracking-wider text-[#16181D]">
          {vehicle.registration}
        </div>

        {vehicle.dualControl && (
          <div className="mt-3 flex items-center gap-1.5 text-xs text-[#6B7280]">
            <ShieldCheck size={15} />

            Dual-control training vehicle
          </div>
        )}

        {/* DATE INFORMATION */}

        <div className="mt-5 space-y-4 border-y border-[#ECEEF0] py-5">

          <DateInfo
            icon={Wrench}
            title="Next service"
            date={vehicle.serviceDue}
            days={vehicle.serviceDays}
            warning={vehicle.serviceAlert}
          />

          <DateInfo
            icon={ShieldCheck}
            title="Insurance expiry"
            date={vehicle.insuranceExpiry}
            days={vehicle.insuranceDays}
            warning={vehicle.insuranceAlert}
          />

        </div>

        {/* LESSON INFORMATION */}

        <button
          type="button"
          onClick={() =>
            setShowLessons((previous) => !previous)
          }
          aria-expanded={showLessons}
          className="mt-4 flex w-full items-center justify-between gap-2 rounded-xl bg-[#F8F9FA] px-3 py-3 text-left text-xs font-medium text-[#6B7280] transition-colors hover:bg-[#F1F2F4]"
        >

          <span className="flex items-center gap-2">

            <CalendarDays size={16} />

            {vehicle.lessonCount} remaining{" "}
            {vehicle.lessonCount === 1
              ? "lesson"
              : "lessons"}{" "}
            today

          </span>

          <Motion.span
            animate={{
              rotate: showLessons ? 180 : 0,
            }}
            transition={{
              duration: reduceMotion ? 0 : 0.18,
            }}
          >
            <ChevronDown size={16} />
          </Motion.span>

        </button>

        <AnimatePresence initial={false}>

          {showLessons && (
            <Motion.div
              initial={
                reduceMotion
                  ? false
                  : { opacity: 0, height: 0 }
              }
              animate={{
                opacity: 1,
                height: "auto",
              }}
              exit={{ opacity: 0, height: 0 }}
              transition={{
                duration: reduceMotion ? 0 : 0.2,
              }}
              className="overflow-hidden"
            >
              <div className="space-y-2 pt-3">

                {vehicle.assignedLessons.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[#E5E7EB] p-3 text-xs text-[#6B7280]">
                    No remaining lessons today.
                  </p>
                ) : (
                  vehicle.assignedLessons.map((lesson) => (
                    <div
                      key={lesson.id}
                      className="rounded-xl border border-[#E8EAED] p-3"
                    >

                      <p className="text-sm font-semibold text-[#16181D]">
                        {lesson.learnerName}
                      </p>

                      <p className="mt-1 flex items-center gap-1.5 text-xs text-[#6B7280]">

                        <Clock3 size={13} />

                        {lesson.startTime} – {lesson.endTime}

                      </p>

                      <p className="mt-1 text-xs text-[#6B7280]">
                        {lesson.instructorName}
                      </p>

                    </div>
                  ))
                )}

              </div>
            </Motion.div>
          )}

        </AnimatePresence>

        {/* AFFECTED LESSON WARNING */}

        {!isAvailable &&
          vehicle.lessonCount > 0 && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#E5484D]/20 bg-[#E5484D]/5 p-3">

              <AlertTriangle
                size={17}
                className="mt-0.5 shrink-0 text-[#E5484D]"
              />

              <div>

                <p className="text-xs font-semibold text-[#E5484D]">
                  Booked lessons affected
                </p>

                <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
                  Review existing bookings and arrange
                  another vehicle if required.
                </p>

                <Link
                  to="/timetable"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#16181D] hover:underline"
                >
                  View timetable

                  <ArrowUpRight size={13} />

                </Link>

              </div>

            </div>
          )}

        {/* STATUS ACTIONS */}

        <div className="mt-auto pt-5">

          {nextStatus === null && (
            <div className="grid grid-cols-2 gap-2">

              {isAvailable ? (
                <>

                  <Motion.button
                    type="button"
                    whileTap={
                      reduceMotion
                        ? undefined
                        : { scale: 0.97 }
                    }
                    onClick={() =>
                      setNextStatus("breakdown")
                    }
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E5484D]/25 bg-white px-3 py-3 text-xs font-semibold text-[#E5484D] transition-colors hover:bg-[#E5484D]/5"
                  >
                    <AlertTriangle size={15} />

                    Breakdown

                  </Motion.button>

                  <Motion.button
                    type="button"
                    whileTap={
                      reduceMotion
                        ? undefined
                        : { scale: 0.97 }
                    }
                    onClick={() =>
                      setNextStatus("maintenance")
                    }
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-[#FFB800] px-3 py-3 text-xs font-semibold text-[#16181D] transition-colors hover:bg-[#E9A800]"
                  >
                    <Wrench size={15} />

                    Maintenance

                  </Motion.button>

                </>
              ) : (
                <Motion.button
                  type="button"
                  whileTap={
                    reduceMotion
                      ? undefined
                      : { scale: 0.97 }
                  }
                  onClick={() =>
                    setNextStatus("available")
                  }
                  className="col-span-2 flex items-center justify-center gap-2 rounded-xl bg-[#16181D] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#343840]"
                >
                  <RotateCcw size={16} />

                  Mark available

                </Motion.button>
              )}

            </div>
          )}

          {/* CONFIRMATION PANEL */}

          <AnimatePresence initial={false}>

            {nextStatus && (
              <Motion.div
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, y: 5 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: reduceMotion ? 0 : 0.18,
                }}
                className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3"
              >

                <p className="text-sm font-semibold text-[#16181D]">
                  {nextStatus === "available"
                    ? "Return vehicle to service?"
                    : nextStatus === "breakdown"
                      ? "Report a breakdown?"
                      : "Schedule maintenance?"}
                </p>

                <p className="mt-2 text-xs leading-relaxed text-[#6B7280]">
                  {nextStatus === "available"
                    ? "This vehicle can be selected for new lessons again, subject to timetable conflicts."
                    : "This vehicle will be unavailable for new bookings. Existing bookings must be reviewed separately."}
                </p>

                <div className="mt-3 grid grid-cols-2 gap-2">

                  <button
                    type="button"
                    onClick={() =>
                      setNextStatus(null)
                    }
                    className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-semibold text-[#16181D]"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={handleConfirm}
                    className="rounded-lg bg-[#FFB800] px-3 py-2 text-xs font-bold text-[#16181D]"
                  >
                    Confirm
                  </button>

                </div>

              </Motion.div>
            )}

          </AnimatePresence>

        </div>

      </div>

    </Motion.article>
  );
}

// =====================================
// MAIN VEHICLES PAGE
// =====================================

export default function Vehicles() {
  const reduceMotion = useReducedMotion();

  const [fleet, setFleet] = useState(() =>
    getFleet()
  );

  const [search, setSearch] = useState("");

  const [typeFilter, setTypeFilter] =
    useState("all");

  const [statusFilter, setStatusFilter] =
    useState("all");

  const [notification, setNotification] =
    useState(null);

  // =====================================
  // CALCULATE FLEET STATISTICS
  // =====================================

  const stats = useMemo(
    () => getFleetStats(fleet),
    [fleet]
  );

  const availabilityPercentage =
    stats.total > 0
      ? Math.round(
          (stats.available / stats.total) * 100
        )
      : 0;

  const alertCount = fleet.filter(
    (vehicle) =>
      vehicle.serviceAlert ||
      vehicle.insuranceAlert
  ).length;

  // =====================================
  // SEARCH / FILTER LOGIC
  // =====================================

  const filteredVehicles = useMemo(() => {
    const query = search.trim().toLowerCase();

    return fleet.filter((vehicle) => {
      const matchesSearch = [
        vehicle.name,
        vehicle.model,
        vehicle.registration,
        vehicle.id,
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(query)
      );

      const matchesType =
        typeFilter === "all" ||
        vehicle.type === typeFilter;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "alerts"
          ? vehicle.serviceAlert ||
            vehicle.insuranceAlert
          : vehicle.status === statusFilter);

      return (
        matchesSearch &&
        matchesType &&
        matchesStatus
      );
    });
  }, [fleet, search, typeFilter, statusFilter]);

  // =====================================
  // UPDATE VEHICLE STATUS
  // =====================================

  function handleStatusChange(
    vehicleId,
    nextStatus
  ) {
    const result = updateVehicleStatus(
      vehicleId,
      nextStatus
    );

    setNotification({
      type:
        result.success && result.persistent
          ? "success"
          : "warning",
      message: result.message,
    });

    if (result.success) {
      setFleet(getFleet());
    }
  }

  function clearFilters() {
    setSearch("");
    setTypeFilter("all");
    setStatusFilter("all");
  }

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

          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#6B7280]">

            <CarFront size={16} />

            Fleet management

          </div>

          <h1 className="font-heading text-3xl font-bold tracking-tight text-[#16181D] sm:text-4xl">
            Vehicles
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#6B7280]">
            Manage your training vehicles, track
            maintenance and keep your fleet road-ready.
          </p>

        </div>

        <Motion.div
          whileHover={
            reduceMotion ? undefined : { y: -2 }
          }
          whileTap={
            reduceMotion ? undefined : { scale: 0.98 }
          }
        >
          <Link
            to="/timetable"
            className="inline-flex items-center gap-2 rounded-xl bg-[#16181D] px-5 py-3 text-sm font-semibold text-white"
          >
            <CalendarDays size={18} />

            View timetable

            <ArrowUpRight size={15} />

          </Link>
        </Motion.div>

      </header>

      {/* NOTIFICATION */}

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
            transition={{
              duration: reduceMotion ? 0 : 0.2,
            }}
            className={`flex items-start justify-between gap-3 rounded-xl border p-4 ${
              notification.type === "success"
                ? "border-[#1FA971]/20 bg-[#1FA971]/5"
                : "border-[#E5484D]/20 bg-[#E5484D]/5"
            }`}
          >

            <div className="flex items-start gap-3">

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

              <p className="text-sm font-medium text-[#16181D]">
                {notification.message}
              </p>

            </div>

            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setNotification(null)}
              className="text-[#6B7280] hover:text-[#16181D]"
            >
              <X size={18} />
            </button>

          </Motion.div>
        )}

      </AnimatePresence>

      {/* STAT CARDS */}

      <section
        aria-label="Fleet statistics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >

        <StatCard
          title="Total fleet"
          value={stats.total}
          description={`${stats.cars} cars · ${stats.scooters} scooters`}
          icon={CarFront}
        />

        <StatCard
          title="Operational vehicles"
          value={stats.available}
          description="Eligible for scheduling"
          icon={CheckCircle2}
          tone="success"
        />

        <StatCard
          title="Unavailable"
          value={stats.maintenance + stats.breakdown}
          description={`${stats.maintenance} maintenance · ${stats.breakdown} breakdown`}
          icon={Wrench}
          tone={
            stats.maintenance + stats.breakdown > 0
              ? "warning"
              : "neutral"
          }
        />

        <StatCard
          title="Upcoming alerts"
          value={alertCount}
          description={`${stats.serviceDue} service · ${stats.insuranceDue} insurance`}
          icon={CircleAlert}
          tone={
            alertCount > 0
              ? "warning"
              : "neutral"
          }
        />

      </section>

      {/* FLEET AVAILABILITY */}

      <section className="rounded-3xl border border-[#E8EAED] bg-white p-5 shadow-sm sm:p-6">

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div className="flex items-center gap-3">

            <div className="grid h-12 w-12 place-items-center rounded-xl bg-[#F3F4F6] text-[#16181D]">

              <Gauge size={25} strokeWidth={1.7} />

            </div>

            <div>

              <h2 className="font-heading text-lg font-bold text-[#16181D]">
                Fleet availability
              </h2>

              <p className="mt-1 text-xs text-[#6B7280]">
                {stats.available} of {stats.total} vehicles operational
              </p>

            </div>

          </div>

          <span className="font-heading text-3xl font-bold text-[#16181D]">
            {availabilityPercentage}%
          </span>

        </div>

        {/* ANIMATED PROGRESS BAR */}

        <div
          role="progressbar"
          aria-label="Operational fleet percentage"
          aria-valuenow={availabilityPercentage}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-5 h-2.5 overflow-hidden rounded-full bg-[#EDEEF1]"
        >

          <Motion.div
            initial={
              reduceMotion
                ? false
                : { width: 0 }
            }
            animate={{
              width: `${availabilityPercentage}%`,
            }}
            transition={{
              duration: reduceMotion ? 0 : 0.25,
            }}
            className="h-full rounded-full bg-[#1FA971]"
          />

        </div>

        <p className="mt-3 text-xs text-[#6B7280]">
          Operational does not mean currently free.
          Timetable conflicts are checked separately.
        </p>

      </section>

      {/* SERVICE ALERT BANNER */}

      {alertCount > 0 && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5484D]/20 bg-white p-4">

          <div className="flex items-center gap-3">

            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#E5484D]/10 text-[#E5484D]">

              <AlertTriangle size={21} />

            </div>

            <div>

              <p className="text-sm font-semibold text-[#16181D]">
                {alertCount}{" "}
                {alertCount === 1
                  ? "vehicle needs"
                  : "vehicles need"}{" "}
                attention
              </p>

              <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
                Service due within 7 days or insurance
                expiring within 15 days, including overdue records.
              </p>

            </div>

          </div>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              setTypeFilter("all");
              setStatusFilter("alerts");
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#FFB800] px-4 py-2.5 text-xs font-bold text-[#16181D] transition-colors hover:bg-[#E9A800]"
          >
            Review alerts

            <ArrowUpRight size={15} />

          </button>

        </section>
      )}

      {/* FILTER TOOLBAR */}

      <section className="space-y-4">

        <div className="flex flex-wrap items-center justify-between gap-3">

          <div>

            <h2 className="font-heading text-xl font-bold text-[#16181D]">
              Your vehicles
            </h2>

            <p className="mt-1 text-xs text-[#6B7280]">
              Showing {filteredVehicles.length} of {stats.total} vehicles
            </p>

          </div>

          <button
            type="button"
            onClick={() => {
              setFleet(getFleet());
              setNotification(null);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-semibold text-[#16181D] hover:bg-[#F4F5F7]"
          >
            <RotateCcw size={14} />

            Refresh

          </button>

        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8EAED] bg-white p-3">

          {/* ANIMATED TYPE FILTERS */}

          <div className="flex flex-wrap gap-1 rounded-xl bg-[#F3F4F6] p-1">

            {TYPE_FILTERS.map((filter) => {
              const active =
                typeFilter === filter.value;

              return (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setTypeFilter(filter.value)
                  }
                  className={`relative rounded-lg px-3 py-2.5 text-xs font-semibold transition-colors sm:px-4 ${
                    active
                      ? "text-white"
                      : "text-[#6B7280] hover:text-[#16181D]"
                  }`}
                >

                  {active && (
                    <Motion.span
                      layoutId={
                        reduceMotion
                          ? undefined
                          : "fleet-active-filter"
                      }
                      transition={{
                        duration: reduceMotion ? 0 : 0.2,
                      }}
                      className="absolute inset-0 rounded-lg bg-[#16181D]"
                    />
                  )}

                  <span className="relative z-10">
                    {filter.label}
                  </span>

                </button>
              );
            })}

          </div>

          {/* SEARCH AND STATUS FILTER */}

          <div className="flex w-full flex-wrap gap-2 lg:w-auto">

            <div className="relative min-w-0 flex-1 lg:w-64">

              <Search
                size={17}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]"
              />

              <input
                type="search"
                aria-label="Search vehicles"
                placeholder="Search vehicle or number..."
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2.5 pl-10 pr-3 text-sm text-[#16181D] outline-none transition-colors placeholder:text-[#9CA3AF] focus:border-[#FFB800]"
              />

            </div>

            <div className="relative">

              <SlidersHorizontal
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280]"
              />

              <select
                value={statusFilter}
                aria-label="Filter by vehicle status"
                onChange={(event) =>
                  setStatusFilter(event.target.value)
                }
                className="h-full max-w-full cursor-pointer rounded-xl border border-[#E5E7EB] bg-white py-2.5 pl-9 pr-3 text-xs font-medium text-[#16181D] outline-none focus:border-[#FFB800]"
              >
                {STATUS_FILTERS.map((filter) => (
                  <option
                    key={filter.value}
                    value={filter.value}
                  >
                    {filter.label}
                  </option>
                ))}
              </select>

            </div>

          </div>

        </div>

      </section>

      {/* VEHICLE GRID */}

      {filteredVehicles.length > 0 ? (
        <section
          aria-label="Vehicles"
          className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3"
        >

          {filteredVehicles.map((vehicle) => (
            <VehicleCard
              key={vehicle.id}
              vehicle={vehicle}
              onStatusChange={handleStatusChange}
            />
          ))}

        </section>
      ) : (

        /* EMPTY STATE */

        <Motion.div
          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: 8 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="flex flex-col items-center rounded-3xl border border-dashed border-[#D1D5DB] bg-white px-6 py-16 text-center"
        >

          <div className="grid h-16 w-16 place-items-center rounded-2xl bg-[#F3F4F6] text-[#6B7280]">

            <Search size={28} strokeWidth={1.5} />

          </div>

          <h3 className="mt-5 font-heading text-xl font-bold text-[#16181D]">
            No vehicles found
          </h3>

          <p className="mt-2 max-w-sm text-sm text-[#6B7280]">
            Try another search term or change
            your selected filters.
          </p>

          <button
            type="button"
            onClick={clearFilters}
            className="mt-5 rounded-xl bg-[#FFB800] px-5 py-3 text-sm font-semibold text-[#16181D]"
          >
            Reset filters
          </button>

        </Motion.div>
      )}

    </Motion.main>
  );
}