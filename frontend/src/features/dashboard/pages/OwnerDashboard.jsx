import {
  useEffect,
  useMemo,
  useState,
} from "react";

import { Link } from "react-router-dom";

import {
  motion as Motion,
  animate,
  useMotionValue,
  useTransform,
  useReducedMotion,
} from "motion/react";

import {
  CalendarDays,
  CalendarCheck,
  Wallet,
  ContactRound,
  CarFront,
  ArrowUpRight,
  UsersRound,
  ChevronRight,
  Clock,
  CircleAlert,
} from "lucide-react";

import {
  getOwnerDashboard,
} from "../services/api.js";

import {
  getAuthSession,
} from "../../auth/services/api.js";

// =====================================
// FORMATTERS
// =====================================

const numberFormatter =
  new Intl.NumberFormat("en-IN");

function formatCurrency(value) {
  return `Rs ${numberFormatter.format(
    Math.round(value || 0)
  )}`;
}

function formatDate(date) {
  if (!date) return "Not available";

  const parsedDate = new Date(
    date.length === 10
      ? `${date}T00:00:00+05:30`
      : date
  );

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(parsedDate);
}

// =====================================
// GREETING
// =====================================

function getGreeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-IN", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: "Asia/Kolkata",
    }).format(new Date())
  );

  if (hour < 12) {
    return "Good morning";
  }

  if (hour < 17) {
    return "Good afternoon";
  }

  return "Good evening";
}

// =====================================
// ANIMATED COUNTER
// =====================================

function AnimatedNumber({
  value,
  currency = false,
}) {
  const reduceMotion = useReducedMotion();

  const safeValue = Number(value) || 0;

  const count = useMotionValue(
    reduceMotion ? safeValue : 0
  );

  const displayedValue = useTransform(
    count,
    (latest) =>
      currency
        ? formatCurrency(latest)
        : numberFormatter.format(
            Math.round(latest)
          )
  );

  useEffect(() => {
    if (reduceMotion) {
      count.set(safeValue);
      return;
    }

    const controls = animate(
      count,
      safeValue,
      {
        duration: 0.26,
        ease: "easeOut",
      }
    );

    return () => controls.stop();

  }, [count, safeValue, reduceMotion]);

  return (
    <>

      <span className="sr-only">
        {currency
          ? formatCurrency(safeValue)
          : safeValue}
      </span>

      <Motion.span
        aria-hidden="true"
        className="tabular-nums"
      >
        {displayedValue}
      </Motion.span>

    </>
  );
}

// =====================================
// ANIMATED STAT CARD
// =====================================

function StatCard({
  label,
  value,
  icon: Icon,
  description,
  currency = false,
  tone = "neutral",
  to,
  index = 0,
}) {
  const reduceMotion = useReducedMotion();

  const iconStyles = {
    neutral:
      "bg-[#F3F4F6] text-[#16181D]",

    success:
      "bg-[#1FA971]/10 text-[#1FA971]",

    warning:
      "bg-[#E5484D]/10 text-[#E5484D]",
  };

  return (
    <Motion.article
      initial={
        reduceMotion
          ? false
          : {
              opacity: 0,
              y: 12,
            }
      }
      animate={{
        opacity: 1,
        y: 0,
      }}
      whileHover={
        reduceMotion
          ? undefined
          : {
              y: -4,
              boxShadow:
                "0 12px 28px rgba(22,24,29,0.08)",
            }
      }
      transition={{
        duration: reduceMotion ? 0 : 0.2,
        delay: reduceMotion ? 0 : index * 0.02,
        ease: "easeOut",
      }}
      className="group relative overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm"
    >

      <Link
        to={to}
        className="block h-full rounded-2xl p-5 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FFB800]"
      >

        <div className="flex items-start justify-between gap-3">

          <div className={`grid h-11 w-11 place-items-center rounded-xl ${iconStyles[tone]}`}>

            <Icon
              size={21}
              strokeWidth={1.8}
            />

          </div>

          <ArrowUpRight
            size={17}
            className="text-[#9CA3AF] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#16181D] motion-reduce:transform-none"
          />

        </div>

        <p className="mt-5 text-sm font-medium text-[#6B7280]">

          {label}

        </p>

        <div className="mt-2 font-heading text-3xl font-bold tracking-tight text-[#16181D]">

          <AnimatedNumber
            value={value}
            currency={currency}
          />

        </div>

        <p className="mt-3 text-xs leading-5 text-[#6B7280]">

          {description}

        </p>

        {/* HOVER ACCENT */}

        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[3px] origin-left scale-x-0 bg-[#FFB800] transition-transform duration-200 group-hover:scale-x-100 group-focus-within:scale-x-100 motion-reduce:transition-none"
        />

      </Link>

    </Motion.article>
  );
}

// =====================================
// PERIOD SELECTOR
// =====================================

const periods = [
  { id: "today", label: "Today" },
  { id: "week", label: "7 days" },
  { id: "month", label: "30 days" },
];

function PeriodSelector({
  period,
  onChange,
}) {
  const reduceMotion = useReducedMotion();

  return (
    <div
      role="group"
      aria-label="Revenue period"
      className="inline-flex rounded-xl border border-[#E5E7EB] bg-[#F3F4F6] p-1"
    >

      {periods.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onChange(item.id)}
          aria-pressed={period === item.id}
          className={`relative isolate rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
            period === item.id
              ? "text-[#16181D]"
              : "text-[#6B7280] hover:text-[#16181D]"
          }`}
        >

          {period === item.id && (
            reduceMotion ? (
              <span className="absolute inset-0 -z-10 rounded-lg bg-white shadow-sm" />
            ) : (
              <Motion.span
                layoutId="dashboard-period"
                className="absolute inset-0 -z-10 rounded-lg bg-white shadow-sm"
                transition={{
                  duration: 0.2,
                }}
              />
            )
          )}

          {item.label}

        </button>
      ))}

    </div>
  );
}

// =====================================
// ANIMATED REVENUE CHART
// =====================================

function RevenueChart({
  income,
  totalIncome,
  period,
  onPeriodChange,
}) {
  const reduceMotion = useReducedMotion();

  const maximum = Math.max(
    1,
    ...income.map((item) => item.amount)
  );

  return (
    <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm sm:p-6">

      {/* CHART HEADER */}

      <div className="flex flex-wrap items-start justify-between gap-4">

        <div>

          <h2 className="font-heading text-lg font-bold text-[#16181D]">
            Course revenue
          </h2>

          <p className="mt-1 text-xs text-[#6B7280]">
            Payments received by course
          </p>

        </div>

        <PeriodSelector
          period={period}
          onChange={onPeriodChange}
        />

      </div>

      {/* TOTAL INCOME */}

      <div className="my-7">

        <p className="text-xs font-medium text-[#6B7280]">
          Total income
        </p>

        <div className="mt-2 font-heading text-3xl font-bold tracking-tight">

          <AnimatedNumber
            value={totalIncome}
            currency
          />

        </div>

      </div>

      {/* REVENUE BARS */}

      <div className="space-y-6">

        {income.map((course, index) => {

          const percentage =
            (course.amount / maximum) * 100;

          const isHighest =
            course.amount > 0 &&
            course.amount === maximum;

          return (
            <div key={course.id}>

              <div className="mb-2 flex items-center justify-between gap-3">

                <span className="text-sm font-medium text-[#525866]">

                  {course.name}

                </span>

                <span className="text-sm font-semibold text-[#16181D]">

                  {formatCurrency(course.amount)}

                </span>

              </div>

              <div
                role="img"
                aria-label={`${course.name}: ${formatCurrency(course.amount)}`}
                className="h-3 overflow-hidden rounded-full bg-[#F1F2F4]"
              >

                <Motion.div
                  key={`${period}-${course.id}`}
                  initial={
                    reduceMotion
                      ? false
                      : { width: "0%" }
                  }
                  animate={{
                    width: `${percentage}%`,
                  }}
                  transition={{
                    duration: reduceMotion
                      ? 0
                      : 0.22,
                    delay: reduceMotion
                      ? 0
                      : index * 0.02,
                    ease: "easeOut",
                  }}
                  className={`h-full rounded-full ${
                    isHighest
                      ? "bg-[#FFB800]"
                      : "bg-[#292C32]"
                  }`}
                />

              </div>

            </div>
          );
        })}

        {totalIncome === 0 && (
          <p className="text-center text-sm text-[#6B7280]">
            No payments recorded for this period.
          </p>
        )}

      </div>

    </section>
  );
}

// =====================================
// LESSON PROGRESS
// =====================================

function LessonProgress({
  total,
  completed,
}) {
  const reduceMotion = useReducedMotion();

  const percentage =
    total > 0
      ? Math.min(
          100,
          Math.round((completed / total) * 100)
        )
      : 0;

  return (
    <section className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm">

      <div className="flex items-center justify-between">

        <h2 className="font-heading text-lg font-bold">
          Lesson progress
        </h2>

        <CalendarCheck
          size={20}
          className="text-[#6B7280]"
        />

      </div>

      {/* ANIMATED PROGRESS RING */}

      <div className="relative mx-auto my-7 grid h-40 w-40 place-items-center">

        <svg
          viewBox="0 0 120 120"
          className="absolute inset-0 h-full w-full -rotate-90"
          aria-hidden="true"
        >

          <circle
            cx="60"
            cy="60"
            r="52"
            fill="none"
            stroke="#F0F1F3"
            strokeWidth="9"
          />

          <Motion.circle
            cx="60"
            cy="60"
            r="52"
            fill="none"
            stroke="#1FA971"
            strokeWidth="9"
            strokeLinecap="round"
            initial={
              reduceMotion
                ? false
                : { pathLength: 0 }
            }
            animate={{
              pathLength: percentage / 100,
            }}
            transition={{
              duration: reduceMotion
                ? 0
                : 0.28,
              ease: "easeOut",
            }}
          />

        </svg>

        <div className="text-center">

          <div className="font-heading text-3xl font-bold">

            <AnimatedNumber
              value={percentage}
            />

            %

          </div>

          <p className="mt-1 text-xs text-[#6B7280]">
            Completed
          </p>

        </div>

      </div>

      {/* PROGRESS DETAILS */}

      <div className="space-y-3">

        <div className="flex items-center justify-between text-sm">

          <span className="text-[#6B7280]">
            Total lessons
          </span>

          <span className="font-semibold">
            {total}
          </span>

        </div>

        <div className="flex items-center justify-between text-sm">

          <span className="flex items-center gap-2 text-[#6B7280]">

            <span className="h-2 w-2 rounded-full bg-[#1FA971]" />

            Completed

          </span>

          <span className="font-semibold text-[#1FA971]">

            {completed}

          </span>

        </div>

        <div className="flex items-center justify-between text-sm">

          <span className="flex items-center gap-2 text-[#6B7280]">

            <span className="h-2 w-2 rounded-full bg-[#FFB800]" />

            Remaining

          </span>

          <span className="font-semibold">

            {Math.max(0, total - completed)}

          </span>

        </div>

      </div>

      <Link
        to="/timetable"
        className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] py-3 text-sm font-semibold transition-colors hover:border-[#FFB800] hover:bg-[#FFB800]/5"
      >

        Open timetable

        <ChevronRight size={16} />

      </Link>

    </section>
  );
}

// =====================================
// ENQUIRY STATUS
// =====================================

function EnquiryStatus({ status }) {
  const normalized = String(
    status || ""
  ).toLowerCase();

  const converted =
    normalized === "converted" ||
    normalized === "enrolled";

  const label = normalized
    ? normalized
        .replace(/[-_]/g, " ")
        .replace(/\b\w/g, (letter) =>
          letter.toUpperCase()
        )
    : "Not recorded";

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium ${
        converted
          ? "bg-[#1FA971]/10 text-[#1FA971]"
          : normalized === "new"
            ? "bg-[#FFB800]/15 text-[#755500]"
            : "bg-[#F3F4F6] text-[#6B7280]"
      }`}
    >
      {label}
    </span>
  );
}

// =====================================
// RECENT ENQUIRIES
// =====================================

function RecentEnquiries({ enquiries }) {
  return (
    <section className="rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">

      <div className="flex items-center justify-between border-b border-[#F0F1F3] p-5 sm:p-6">

        <div>

          <h2 className="font-heading text-lg font-bold">
            Recent enquiries
          </h2>

          <p className="mt-1 text-xs text-[#6B7280]">
            Latest course enquiries
          </p>

        </div>

        <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#F3F4F6]">

          <UsersRound
            size={19}
            className="text-[#6B7280]"
          />

        </div>

      </div>

      <div className="overflow-x-auto">

        <table className="w-full min-w-[650px] text-left">

          <thead className="bg-[#F8F9FB] text-xs text-[#6B7280]">

            <tr>
              <th className="px-6 py-4 font-medium">
                Name
              </th>

              <th className="px-6 py-4 font-medium">
                Course
              </th>

              <th className="px-6 py-4 font-medium">
                Contact
              </th>

              <th className="px-6 py-4 font-medium">
                Date
              </th>

              <th className="px-6 py-4 font-medium">
                Status
              </th>
            </tr>

          </thead>

          <tbody className="divide-y divide-[#F0F1F3]">

            {enquiries.map((enquiry, index) => {
              const name =
                enquiry.name ||
                enquiry.fullName ||
                enquiry.learnerName ||
                "Unknown";

              const initials = name
                .split(/\s+/)
                .slice(0, 2)
                .map((word) => word.charAt(0))
                .join("")
                .toUpperCase();

              return (
                <tr
                  key={enquiry.id || index}
                  className="transition-colors duration-150 hover:bg-[#F8F9FB]"
                >

                  <td className="px-6 py-4">

                    <div className="flex items-center gap-3">

                      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#F1F2F4] text-xs font-semibold">

                        {initials}

                      </div>

                      <div>

                        <p className="whitespace-nowrap text-sm font-semibold">

                          {name}

                        </p>

                        <p className="mt-1 text-xs text-[#6B7280]">

                          {enquiry.area || "Pune"}

                        </p>

                      </div>

                    </div>

                  </td>

                  <td className="px-6 py-4 text-sm text-[#525866]">

                    {enquiry.courseName ||
                      "Not specified"}

                  </td>

                  <td className="whitespace-nowrap px-6 py-4 text-sm text-[#525866]">

                    {enquiry.phone ||
                      enquiry.email ||
                      "Not available"}

                  </td>

                  <td className="whitespace-nowrap px-6 py-4 text-xs text-[#6B7280]">

                    {formatDate(enquiry.date)}

                  </td>

                  <td className="px-6 py-4">

                    <EnquiryStatus
                      status={enquiry.status}
                    />

                  </td>

                </tr>
              );
            })}

            {enquiries.length === 0 && (
              <tr>

                <td
                  colSpan={5}
                  className="p-8 text-center text-sm text-[#6B7280]"
                >

                  No recent enquiries.

                </td>

              </tr>
            )}

          </tbody>

        </table>

      </div>

    </section>
  );
}

// =====================================
// OWNER DASHBOARD
// =====================================

export default function OwnerDashboard() {
  const reduceMotion = useReducedMotion();

  const [period, setPeriod] =
    useState("month");

  const data = useMemo(
    () => getOwnerDashboard(period),
    [period]
  );

  const owner = getAuthSession();

  const firstName =
    owner?.name?.trim().split(/\s+/)[0] ||
    "Owner";

  const stats = [
    {
      label: "Today's lessons",
      value: data.todayLessons,
      icon: CalendarDays,
      description:
        `${data.completedLessons} completed today`,
      tone: "neutral",
      to: "/timetable",
    },
    {
      label: "Pending payments",
      value: data.pendingPayments,
      icon: Wallet,
      currency: true,
      description:
        `${data.pendingLearners} learners with outstanding fees`,
      tone:
        data.pendingPayments > 0
          ? "warning"
          : "success",
      to: "/payments",
    },
    {
      label: "Expiring licences",
      value: data.expiringLicences,
      icon: ContactRound,
      description:
        `${data.expiredLicences || 0} already expired`,
      tone:
        data.expiringLicences > 0 ||
        data.expiredLicences > 0
          ? "warning"
          : "neutral",
      to: "/licence",
    },
    {
      label: "Free cars",
      value: data.freeCars,
      icon: CarFront,
      description:
        `Out of ${data.totalCars} registered cars`,
      tone:
        data.freeCars > 0
          ? "success"
          : "neutral",
      to: "/vehicles",
    },
  ];

  return (
    <div className="space-y-7">

      {/* DASHBOARD HEADER */}

      <Motion.div
        initial={
          reduceMotion
            ? false
            : {
                opacity: 0,
                y: -8,
              }
        }
        animate={{
          opacity: 1,
          y: 0,
        }}
        transition={{
          duration: 0.24,
          ease: "easeOut",
        }}
        className="flex flex-wrap items-center justify-between gap-4"
      >

        <div>

          <h1 className="font-heading text-3xl font-bold tracking-tight text-[#16181D] sm:text-4xl">

            {getGreeting()}, {firstName}.

          </h1>

          <p className="mt-2 text-sm leading-6 text-[#6B7280]">

            Here's what's happening at your driving school today.

          </p>

          <div className="mt-3 flex items-center gap-2 text-xs text-[#6B7280]">

            <Clock size={14} />

            Demo snapshot: {data.snapshotTime}

          </div>

        </div>

        <Motion.div
          whileHover={
            reduceMotion
              ? undefined
              : { y: -2 }
          }
          whileTap={
            reduceMotion
              ? undefined
              : { scale: 0.98 }
          }
          transition={{ duration: 0.15 }}
        >

          <Link
            to="/timetable"
            className="inline-flex items-center gap-3 rounded-xl bg-[#FFB800] px-5 py-3 text-sm font-semibold text-[#16181D] transition-colors hover:bg-[#F0AD00]"
          >

            <CalendarDays size={18} />

            View timetable

          </Link>

        </Motion.div>

      </Motion.div>

      {/* STATISTICS */}

      <section
        aria-label="Driving school statistics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >

        {stats.map((stat, index) => (
          <StatCard
            key={stat.label}
            {...stat}
            index={index}
          />
        ))}

      </section>

      {/* LICENCE ALERT */}

      {(data.expiringLicences > 0 ||
        data.expiredLicences > 0) && (

        <Motion.div
          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: 6 }
          }
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{ duration: 0.2 }}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5484D]/15 bg-[#E5484D]/5 px-5 py-4"
        >

          <div className="flex items-center gap-3">

            <CircleAlert
              size={20}
              className="shrink-0 text-[#E5484D]"
            />

            <div>

              <p className="text-sm font-semibold text-[#16181D]">

                Licence attention required

              </p>

              <p className="mt-1 text-xs text-[#6B7280]">

                {data.expiringLicences} expiring within
                15 days and {data.expiredLicences || 0} expired.

              </p>

            </div>

          </div>

          <Link
            to="/licence"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#E5484D]"
          >

            Review licences

            <ChevronRight size={17} />

          </Link>

        </Motion.div>

      )}

      {/* CHARTS */}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">

        <RevenueChart
          income={data.income}
          totalIncome={data.totalIncome}
          period={period}
          onPeriodChange={setPeriod}
        />

        <LessonProgress
          total={data.todayLessons}
          completed={data.completedLessons}
        />

      </div>

      {/* RECENT ENQUIRIES */}

      <RecentEnquiries
        enquiries={data.recentEnquiries}
      />

    </div>
  );
}