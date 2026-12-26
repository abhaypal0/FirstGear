import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Link,
} from "react-router-dom";

import {
  motion,
  animate,
  useMotionValue,
  useTransform,
  useReducedMotion,
} from "motion/react";

import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CarFront,
  CheckCircle2,
  ChevronRight,
  Clock3,
  ContactRound,
  CreditCard,
  GraduationCap,
  IndianRupee,
  LayoutDashboard,
  LoaderCircle,
  Monitor,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  UsersRound,
  Wallet,
  Wrench,
} from "lucide-react";

import useApiResource from "../hooks/useApiResource.js";

import {
  getAuthSession,
} from "../../auth/services/api.js";

import {
  DASHBOARD_PERIODS,
  getOwnerDashboard,
  getOwnerDashboardDetails,
  formatDashboardMoney,
  formatDashboardNumber,
  formatDashboardPercentage,
  formatDashboardStatus,
  formatDashboardDate,
  formatDashboardTime,
  formatDashboardRange,
  formatChartDate,
  getUpcomingLessons,
  calculateAvailableCars,
  getExpiryDays,
  getUrgentLicenceCount,
  calculateCompletionRate,
} from "../services/ownerDashboardApi.js";

// ========================================
// HELPERS
// ========================================

function getGreeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "numeric",
      hourCycle: "h23",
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

function getInitials(name = "Learner") {
  return String(name || "Learner")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(
      (word) =>
        word.charAt(0).toUpperCase()
    )
    .join("");
}

function validNumber(value) {
  return (
    value !== null &&
    value !== undefined &&
    Number.isFinite(Number(value))
  );
}

function statusCount(group, status) {
  if (
    !group ||
    typeof group !== "object"
  ) {
    return null;
  }

  return group[status] ?? 0;
}

const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm font-semibold text-[#16181D] transition hover:border-[#FFB800] disabled:cursor-not-allowed disabled:opacity-50";

// ========================================
// ANIMATED COUNTERS
// ========================================

function AnimatedNumber({
  value,
  currency = false,
}) {
  const reducedMotion =
    useReducedMotion();

  const valid =
    validNumber(value);

  const target =
    valid
      ? Number(value)
      : 0;

  const count =
    useMotionValue(
      reducedMotion ? target : 0
    );

  const display =
    useTransform(
      count,
      (latest) =>
        currency
          ? formatDashboardMoney(
              Math.round(latest)
            )
          : formatDashboardNumber(
              Math.round(latest)
            )
    );

  useEffect(() => {
    if (reducedMotion) {
      count.set(target);
      return;
    }

    const animation =
      animate(
        count,
        target,
        {
          duration: 0.24,
          ease: "easeOut",
        }
      );

    return () =>
      animation.stop();
  }, [count, target, reducedMotion]);

  if (!valid) {
    return <span>—</span>;
  }

  return (
    <>
      <span className="sr-only">
        {currency
          ? formatDashboardMoney(target)
          : formatDashboardNumber(target)}
      </span>

      <motion.span
        aria-hidden="true"
        className="tabular-nums"
      >
        {display}
      </motion.span>
    </>
  );
}

// ========================================
// SHARED PANEL
// ========================================

function Panel({
  title,
  description,
  to,
  children,
  className = "",
}) {
  const reducedMotion =
    useReducedMotion();

  return (
    <motion.section
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              y: 7,
            }
      }
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        duration: 0.22,
      }}
      className={`min-w-0 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm sm:p-6 ${className}`}
    >
      <div className="mb-6 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-heading text-lg font-bold tracking-tight">
            {title}
          </h2>

          {description && (
            <p className="mt-1 text-xs leading-5 text-[#6B7280]">
              {description}
            </p>
          )}
        </div>

        {to && (
          <Link
            to={to}
            aria-label={`View ${title}`}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[#E5E7EB] transition hover:border-[#FFB800] hover:bg-[#FFB800]/5"
          >
            <ArrowUpRight size={17} />
          </Link>
        )}
      </div>

      {children}
    </motion.section>
  );
}

// ========================================
// EMPTY STATE
// ========================================

function EmptyState({
  message,
  icon: Icon = LayoutDashboard,
}) {
  return (
    <div className="grid min-h-32 place-items-center rounded-xl border border-dashed border-[#E5E7EB] p-5 text-center">
      <div>
        <Icon
          size={24}
          className="mx-auto text-[#9CA3AF]"
        />

        <p className="mt-3 text-sm text-[#6B7280]">
          {message}
        </p>
      </div>
    </div>
  );
}

// ========================================
// STAT CARD
// ========================================

function StatCard({
  title,
  value,
  icon: Icon,
  description,
  currency = false,
  warning = false,
  to,
}) {
  const reducedMotion =
    useReducedMotion();

  return (
    <motion.div
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              y: 7,
            }
      }
      animate={{
        opacity: 1,
        y: 0,
      }}
      whileHover={
        reducedMotion
          ? undefined
          : { y: -3 }
      }
      transition={{
        duration: 0.2,
      }}
      className="min-w-0 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <div
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${
            warning
              ? "bg-[#E5484D]/10 text-[#E5484D]"
              : "bg-[#F3F4F6] text-[#16181D]"
          }`}
        >
          <Icon size={21} />
        </div>

        {to && (
          <Link
            to={to}
            aria-label={`View ${title}`}
            className="rounded-lg p-2 text-[#9CA3AF] transition hover:bg-[#F6F7F9] hover:text-[#16181D]"
          >
            <ArrowUpRight size={17} />
          </Link>
        )}
      </div>

      <p className="mt-4 text-xs font-medium text-[#6B7280] sm:text-sm">
        {title}
      </p>

      <p
        className={`mt-2 break-words font-heading text-2xl font-bold tracking-tight lg:text-3xl ${
          warning
            ? "text-[#E5484D]"
            : "text-[#16181D]"
        }`}
      >
        <AnimatedNumber
          value={value}
          currency={currency}
        />
      </p>

      <p className="mt-2 min-h-8 text-xs leading-5 text-[#6B7280]">
        {description}
      </p>
    </motion.div>
  );
}

// ========================================
// SMALL METRIC
// ========================================

function SmallMetric({
  label,
  value,
  currency = false,
  percentage = false,
  warning = false,
}) {
  return (
    <div className="min-w-0 rounded-xl bg-[#F6F7F9] p-4">
      <p className="text-xs leading-5 text-[#6B7280]">
        {label}
      </p>

      <p
        className={`mt-2 break-words font-heading text-xl font-semibold tabular-nums ${
          warning
            ? "text-[#E5484D]"
            : "text-[#16181D]"
        }`}
      >
        {percentage
          ? formatDashboardPercentage(value)
          : (
              <AnimatedNumber
                value={value}
                currency={currency}
              />
            )}
      </p>
    </div>
  );
}

// ========================================
// STATUS BADGE
// ========================================

function StatusBadge({
  status,
}) {
  const success = [
    "completed",
    "converted",
    "paid",
    "resolved",
    "active",
  ].includes(status);

  const warning = [
    "cancelled",
    "expired",
    "failed",
    "rejected",
    "no_show",
    "breakdown",
  ].includes(status);

  return (
    <span
      className={`inline-flex rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
        success
          ? "bg-[#1FA971]/10 text-[#146C48]"
          : warning
            ? "bg-[#E5484D]/10 text-[#E5484D]"
            : "bg-[#F3F4F6] text-[#525866]"
      }`}
    >
      {formatDashboardStatus(status)}
    </span>
  );
}

// ========================================
// DAILY REVENUE CHART
// ========================================

function DailyRevenueChart({
  finance,
  period,
}) {
  const reducedMotion =
    useReducedMotion();

  const [selectedDate, setSelectedDate] =
    useState("");

  const records =
    Array.isArray(finance?.dailyIncome)
      ? finance.dailyIncome
      : null;

  const income = useMemo(
    () =>
      records
        ? [...records].sort(
            (first, second) =>
              first.date.localeCompare(second.date)
          )
        : [],
    [records]
  );

  const maximum = Math.max(
    1,
    ...income.map(
      (item) =>
        Number(item.amountPaise) || 0
    )
  );

  const selected =
    income.find(
      (item) =>
        item.date === selectedDate
    ) ||
    [...income]
      .reverse()
      .find(
        (item) =>
          item.amountPaise > 0
      ) ||
    income[0];

  const allZero =
    income.length > 0 &&
    income.every(
      (item) =>
        Number(item.amountPaise) === 0
    );

  return (
    <Panel
      title="Revenue overview"
      description="Successful school-fee payments during the selected period"
      to="/payments"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs text-[#6B7280]">
            Collected revenue
          </p>

          <p className="mt-2 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
            <AnimatedNumber
              value={
                finance?.collectedSchoolFeesPaise
              }
              currency
            />
          </p>
        </div>

        <div className="rounded-xl bg-[#F6F7F9] px-3 py-2 text-xs font-medium">
          {formatDashboardNumber(
            finance?.totalTransactions
          )}
          {" "}
          transactions
        </div>
      </div>

      {!records ? (
        <div className="mt-6">
          <EmptyState
            message="Revenue chart is unavailable."
            icon={TrendingUp}
          />
        </div>
      ) : !income.length || allZero ? (
        <div className="mt-6">
          <EmptyState
            message="No successful school-fee payments in this period."
            icon={IndianRupee}
          />
        </div>
      ) : (
        <>
          {/* Selected day */}

          {selected && (
            <div className="mt-6 flex items-center justify-between gap-3 rounded-xl bg-[#F6F7F9] p-4">
              <div>
                <p className="text-xs text-[#6B7280]">
                  {formatChartDate(selected.date)}
                </p>

                <p className="mt-1 font-heading text-lg font-bold">
                  {formatDashboardMoney(
                    selected.amountPaise
                  )}
                </p>
              </div>

              <TrendingUp
                size={22}
                className="text-[#6B7280]"
              />
            </div>
          )}

          {/* Animated daily bars */}

          <div className="mt-6 overflow-x-auto">
            <div
              className="flex h-56 items-end gap-3 border-b border-[#E5E7EB] px-1"
              style={{
                minWidth: `${
                  Math.max(
                    240,
                    income.length * 44
                  )
                }px`,
              }}
            >
              {income.map((item) => {
                const amount =
                  Math.max(
                    0,
                    Number(item.amountPaise) || 0
                  );

                const height =
                  (
                    amount /
                    maximum
                  ) * 100;

                const isSelected =
                  selected?.date === item.date;

                return (
                  <button
                    key={item.date}
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={`${formatChartDate(item.date)}: ${formatDashboardMoney(amount)}`}
                    title={`${formatChartDate(item.date)}: ${formatDashboardMoney(amount)}`}
                    onClick={() =>
                      setSelectedDate(item.date)
                    }
                    className="group flex h-full min-w-0 flex-1 flex-col justify-end gap-2 rounded-t-lg outline-none focus-visible:ring-2 focus-visible:ring-[#FFB800]"
                  >
                    <div className="flex h-[calc(100%-28px)] items-end">
                      <motion.div
                        initial={
                          reducedMotion
                            ? false
                            : { height: 0 }
                        }
                        animate={{
                          height:
                            amount === 0
                              ? "3px"
                              : `${height}%`,
                        }}
                        transition={{
                          duration:
                            reducedMotion ? 0 : 0.24,

                          ease: "easeOut",
                        }}
                        className={`mx-auto w-full max-w-14 rounded-t-md transition-colors ${
                          isSelected
                            ? "bg-[#FFB800]"
                            : "bg-[#16181D]/80 group-hover:bg-[#FFB800]"
                        }`}
                      />
                    </div>

                    <span className="h-5 whitespace-nowrap text-center text-[10px] font-medium text-[#6B7280]">
                      {formatChartDate(item.date)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="mt-3 text-xs text-[#6B7280]">
            {period === "today"
              ? "Daily collection total."
              : "Select a day to view its exact collection."}
          </p>
        </>
      )}
    </Panel>
  );
}

// ========================================
// REVENUE BY COURSE
// ========================================

function CourseRevenueChart({
  finance,
}) {
  const reducedMotion =
    useReducedMotion();

  const records =
    Array.isArray(finance?.incomeByCourse)
      ? finance.incomeByCourse
      : null;

  const courses =
    records
      ? [...records].sort(
          (first, second) =>
            second.amountPaise -
            first.amountPaise
        )
      : [];

  const maximum = Math.max(
    1,
    ...courses.map(
      (course) =>
        Number(course.amountPaise) || 0
    )
  );

  return (
    <Panel
      title="Income by course"
      description="Revenue contributed by each course"
      to="/courses"
    >
      {!records ? (
        <EmptyState
          message="Course revenue is unavailable."
          icon={GraduationCap}
        />
      ) : !courses.length ? (
        <EmptyState
          message="No course income recorded for this period."
          icon={GraduationCap}
        />
      ) : (
        <div className="space-y-6">
          {courses.map(
            (course, index) => {
              const amount =
                Number(course.amountPaise) || 0;

              return (
                <div
                  key={`${course.course}-${index}`}
                >
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <p className="min-w-0 text-xs font-medium text-[#525866] sm:text-sm">
                      {course.course ||
                        "Unknown course"}
                    </p>

                    <p className="shrink-0 text-sm font-semibold tabular-nums">
                      {formatDashboardMoney(
                        amount
                      )}
                    </p>
                  </div>

                  <div className="h-2.5 overflow-hidden rounded-full bg-[#ECEEF1]">
                    <motion.div
                      initial={
                        reducedMotion
                          ? false
                          : { width: 0 }
                      }
                      animate={{
                        width: `${
                          Math.max(
                            0,
                            amount / maximum *
                              100
                          )
                        }%`,
                      }}
                      transition={{
                        duration:
                          reducedMotion ? 0 : 0.24,
                      }}
                      className={`h-full rounded-full ${
                        index === 0
                          ? "bg-[#FFB800]"
                          : "bg-[#16181D]"
                      }`}
                    />
                  </div>
                </div>
              );
            }
          )}
        </div>
      )}
    </Panel>
  );
}

// ========================================
// LESSON COMPLETION OVERVIEW
// ========================================

function LessonOverview({
  lessons,
}) {
  const reducedMotion =
    useReducedMotion();

  const completion =
    calculateCompletionRate(lessons);

  const completionValue =
    Math.min(
      100,
      Math.max(0, completion || 0)
    );

  const circumference =
    2 * Math.PI * 52;

  return (
    <Panel
      title="Lesson performance"
      description="Practical lesson outcomes in this period"
      to="/timetable"
    >
      {!lessons ? (
        <EmptyState
          message="Lesson statistics unavailable."
          icon={CalendarDays}
        />
      ) : (
        <>
          <div className="relative mx-auto grid h-40 w-40 place-items-center">
            <svg
              viewBox="0 0 128 128"
              className="h-full w-full"
              aria-hidden="true"
            >
              <circle
                cx="64"
                cy="64"
                r="52"
                fill="none"
                stroke="#E5E7EB"
                strokeWidth="10"
              />

              <motion.circle
                cx="64"
                cy="64"
                r="52"
                fill="none"
                stroke="#1FA971"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={
                  reducedMotion
                    ? false
                    : {
                        strokeDashoffset:
                          circumference,
                      }
                }
                animate={{
                  strokeDashoffset:
                    circumference *
                    (
                      1 -
                      completionValue / 100
                    ),
                }}
                transition={{
                  duration:
                    reducedMotion ? 0 : 0.25,
                }}
                transform="rotate(-90 64 64)"
                style={{
                  opacity:
                    completionValue > 0
                      ? 1
                      : 0,
                }}
              />
            </svg>

            <div className="absolute text-center">
              <p className="font-heading text-3xl font-bold">
                {formatDashboardPercentage(
                  completion
                )}
              </p>

              <p className="mt-1 text-xs text-[#6B7280]">
                Completed
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <SmallMetric
              label="Total lessons"
              value={lessons.total}
            />

            <SmallMetric
              label="Completed"
              value={lessons.completed}
            />

            <SmallMetric
              label="Scheduled"
              value={lessons.scheduled}
            />

            <SmallMetric
              label="Cancelled"
              value={lessons.cancelled}
              warning={
                lessons.cancelled > 0
              }
            />
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#E5E7EB] pt-4">
            <div className="flex items-center gap-2 text-xs text-[#6B7280]">
              <Clock3 size={16} />

              Completed training hours
            </div>

            <p className="font-semibold">
              {formatDashboardNumber(
                lessons.completedLessonHours
              )}
            </p>
          </div>
        </>
      )}
    </Panel>
  );
}

// ========================================
// RECENT ENQUIRIES
// ========================================

function RecentEnquiries({
  enquiries,
  loading,
}) {
  return (
    <Panel
      title="Recent enquiries"
      description="Latest enquiries across all dates"
      to="/enquiries"
    >
      {loading && !enquiries ? (
        <LoadingPanel />
      ) : enquiries === null ? (
        <EmptyState
          message="Enquiries are unavailable."
          icon={UsersRound}
        />
      ) : !enquiries.length ? (
        <EmptyState
          message="No enquiries recorded yet."
          icon={UsersRound}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-left">
            <thead>
              <tr className="border-b border-[#E5E7EB] text-xs font-medium text-[#6B7280]">
                <th className="pb-3 pr-3">
                  Learner
                </th>

                <th className="pb-3 pr-3">
                  Course
                </th>

                <th className="pb-3">
                  Status
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#F3F4F6]">
              {enquiries.map(
                (enquiry) => (
                  <tr
                    key={
                      enquiry._id ||
                      enquiry.id
                    }
                    className="transition-colors hover:bg-[#F8F9FB]"
                  >
                    <td className="py-4 pr-3">
                      <div className="flex items-center gap-3">
                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#16181D] text-xs font-semibold text-white">
                          {getInitials(
                            enquiry.name
                          )}
                        </div>

                        <div>
                          <p className="text-sm font-semibold">
                            {enquiry.name ||
                              "Learner"}
                          </p>

                          <p className="mt-1 text-xs text-[#6B7280]">
                            {formatDashboardDate(
                              enquiry.createdAt
                            )}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 pr-3 text-xs text-[#6B7280]">
                      {enquiry.interestedCourse?.name ||
                        "Not selected"}
                    </td>

                    <td className="py-4">
                      <StatusBadge
                        status={enquiry.status}
                      />
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

// ========================================
// UPCOMING LESSONS
// ========================================

function UpcomingLessons({
  lessons,
  loading,
}) {
  return (
    <Panel
      title="Upcoming lessons"
      description="Remaining scheduled sessions today"
      to="/timetable"
    >
      {loading && !lessons ? (
        <LoadingPanel />
      ) : lessons === null ? (
        <EmptyState
          message="Lesson schedule unavailable."
          icon={CalendarDays}
        />
      ) : !lessons.length ? (
        <EmptyState
          message="No upcoming lessons today."
          icon={CalendarDays}
        />
      ) : (
        <div className="divide-y divide-[#F3F4F6]">
          {lessons.map((lesson) => (
            <motion.div
              key={
                lesson._id ||
                lesson.id
              }
              className="flex items-center gap-3 py-4 first:pt-0 last:pb-0"
            >
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#F3F4F6]">
                <CarFront size={19} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {lesson.learner?.name ||
                    "Learner"}
                </p>

                <p className="mt-1 truncate text-xs text-[#6B7280]">
                  {lesson.vehicle?.registrationNumber ||
                    formatDashboardStatus(
                      lesson.vehicleType
                    )}

                  {" · "}

                  {lesson.durationMins} min
                </p>
              </div>

              <div className="shrink-0 rounded-lg bg-[#F6F7F9] px-2.5 py-2 text-xs font-semibold">
                {formatDashboardTime(
                  lesson.startTime
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </Panel>
  );
}

// ========================================
// ENQUIRY CONVERSION ANALYTICS
// ========================================

function LeadAnalytics({
  leads,
  enrollments,
}) {
  const reducedMotion =
    useReducedMotion();

  const rate =
    leads?.conversionRate;

  const percentage =
    Math.min(
      100,
      Math.max(0, Number(rate) || 0)
    );

  return (
    <Panel
      title="Admissions performance"
      description="Enquiry and admission activity in this period"
      to="/enquiries"
    >
      <div className="grid grid-cols-2 gap-3">
        <SmallMetric
          label="New enquiries"
          value={leads?.total}
        />

        <SmallMetric
          label="Converted enquiries"
          value={leads?.converted}
        />

        <SmallMetric
          label="New enrollments"
          value={enrollments?.total}
        />

        <SmallMetric
          label="Conversion rate"
          value={
            leads?.total > 0
              ? rate
              : null
          }
          percentage
        />
      </div>

      {leads?.total > 0 && (
        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-[#6B7280]">
              Enquiry conversion
            </span>

            <span className="text-sm font-semibold">
              {formatDashboardPercentage(rate)}
            </span>
          </div>

          <div className="h-2.5 overflow-hidden rounded-full bg-[#E5E7EB]">
            <motion.div
              initial={false}
              animate={{
                width: `${percentage}%`,
              }}
              transition={{
                duration:
                  reducedMotion ? 0 : 0.24,
              }}
              className="h-full rounded-full bg-[#1FA971]"
            />
          </div>
        </div>
      )}
    </Panel>
  );
}

// ========================================
// CURRENT FLEET STATUS
// ========================================

function FleetOverview({
  fleet,
  overview,
  availability,
}) {
  return (
    <Panel
      title="Fleet overview"
      description="Current vehicle status and document alerts"
      to="/vehicles"
    >
      <div className="grid grid-cols-2 gap-3">
        <SmallMetric
          label="Total vehicles"
          value={fleet?.total}
        />

        <SmallMetric
          label="Active vehicles"
          value={overview?.activeVehicles}
        />

        <SmallMetric
          label="Cars"
          value={statusCount(
            fleet?.byVehicleType,
            "car"
          )}
        />

        <SmallMetric
          label="Scooters"
          value={statusCount(
            fleet?.byVehicleType,
            "scooter"
          )}
        />

        <SmallMetric
          label="Maintenance"
          value={statusCount(
            fleet?.byStatus,
            "maintenance"
          )}
        />

        <SmallMetric
          label="Breakdown"
          value={statusCount(
            fleet?.byStatus,
            "breakdown"
          )}
          warning={
            fleet?.byStatus?.breakdown > 0
          }
        />
      </div>

      {availability && (
        <div className="mt-5 flex items-center gap-3 rounded-xl border border-[#E5E7EB] p-4">
          <CarFront
            size={22}
            className="shrink-0 text-[#6B7280]"
          />

          <div>
            <p className="text-sm font-semibold">
              {availability.freeCars}
              {" of "}
              {availability.eligibleCars}
              {" eligible cars unoccupied"}
            </p>

            <p className="mt-1 text-xs leading-5 text-[#6B7280]">
              {availability.schoolOpen
                ? "Estimated from the latest vehicle and lesson records."
                : "Outside regular training hours."}
            </p>
          </div>
        </div>
      )}
    </Panel>
  );
}

// ========================================
// INSTRUCTOR OVERVIEW
// ========================================

function InstructorOverview({
  instructors,
  overview,
  payroll,
}) {
  return (
    <Panel
      title="Instructor overview"
      description="Current instructor roster"
      to="/instructors"
    >
      <div className="grid grid-cols-2 gap-3">
        <SmallMetric
          label="Total instructors"
          value={
            instructors?.total
          }
        />

        <SmallMetric
          label="Active instructors"
          value={
            overview?.activeInstructors
          }
        />

        <SmallMetric
          label="Women instructors"
          value={statusCount(
            instructors?.byGender,
            "female"
          )}
        />

        <SmallMetric
          label="Men instructors"
          value={statusCount(
            instructors?.byGender,
            "male"
          )}
        />
      </div>

      <div className="mt-5 space-y-4 border-t border-[#E5E7EB] pt-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-[#6B7280]">
            Approved unpaid payroll
          </p>

          <p className="text-sm font-semibold">
            {formatDashboardMoney(
              payroll?.pendingSalaryPaise
            )}
          </p>
        </div>

        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-[#6B7280]">
            Salaries paid in period
          </p>

          <p className="text-sm font-semibold">
            {formatDashboardMoney(
              payroll?.paidSalaryPaise
            )}
          </p>
        </div>
      </div>
    </Panel>
  );
}

// ========================================
// FINANCIAL SUMMARY
// ========================================

function FinanceOverview({
  finance,
  fleet,
  payroll,
}) {
  return (
    <Panel
      title="Financial summary"
      description="School collections, recorded costs and current dues"
      to="/payments"
    >
      <div className="grid grid-cols-2 gap-3">
        <SmallMetric
          label="School fees collected"
          value={
            finance?.collectedSchoolFeesPaise
          }
          currency
        />

        <SmallMetric
          label="Outstanding fees · Current"
          value={
            finance?.pendingDuesPaise
          }
          currency
        />

        <SmallMetric
          label="Maintenance costs"
          value={
            fleet?.maintenanceCostPaise
          }
          currency
        />

        <SmallMetric
          label="Paid salaries"
          value={
            payroll?.paidSalaryPaise
          }
          currency
        />

        <SmallMetric
          label="Government RTO fees"
          value={
            finance?.governmentFeesPaidPaise
          }
          currency
        />

        <SmallMetric
          label="RTO receipts"
          value={
            finance?.recordedRtoReceiptPaise
          }
          currency
        />
      </div>

      <p className="mt-4 text-xs leading-5 text-[#6B7280]">
        Costs and fee records are shown separately.
        This is not a calculated profit statement.
      </p>
    </Panel>
  );
}

// ========================================
// PAYMENT METHOD BREAKDOWN
// ========================================

function PaymentMethods({
  finance,
}) {
  const reducedMotion =
    useReducedMotion();

  const records =
    finance?.paymentMethods
      ? Object.entries(
          finance.paymentMethods
        ).sort(
          (first, second) =>
            second[1] - first[1]
        )
      : null;

  const total =
    finance?.collectedSchoolFeesPaise;

  return (
    <Panel
      title="Payment methods"
      description="Collected school fees by payment method"
      to="/payments"
    >
      {!records ? (
        <EmptyState
          message="Payment breakdown unavailable."
          icon={CreditCard}
        />
      ) : !records.length ? (
        <EmptyState
          message="No successful payments in this period."
          icon={CreditCard}
        />
      ) : (
        <div className="space-y-5">
          {records.map(
            ([method, amount]) => {
              const share =
                total > 0
                  ? Math.min(
                      100,
                      Math.max(
                        0,
                        amount / total *
                          100
                      )
                    )
                  : 0;

              return (
                <div key={method}>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <p className="text-sm font-medium">
                      {formatDashboardStatus(
                        method
                      )}
                    </p>

                    <p className="text-sm font-semibold">
                      {formatDashboardMoney(
                        amount
                      )}
                    </p>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-[#ECEEF1]">
                    <motion.div
                      initial={false}
                      animate={{
                        width: `${share}%`,
                      }}
                      transition={{
                        duration:
                          reducedMotion ? 0 : 0.23,
                      }}
                      className="h-full rounded-full bg-[#16181D]"
                    />
                  </div>

                  <p className="mt-2 text-right text-xs text-[#6B7280]">
                    {formatDashboardPercentage(
                      Number(share.toFixed(1))
                    )}
                  </p>
                </div>
              );
            }
          )}
        </div>
      )}
    </Panel>
  );
}

// ========================================
// RTO ANALYTICS
// ========================================

function RTOOverview({
  rto,
}) {
  return (
    <Panel
      title="Licence performance"
      description="RTO records and first-attempt DL test outcomes"
      to="/licence"
    >
      <div className="grid grid-cols-2 gap-3">
        <SmallMetric
          label="Total RTO records"
          value={
            rto?.totalApplications
          }
        />

        <SmallMetric
          label="First test attempts"
          value={
            rto?.firstAttempts
          }
        />

        <SmallMetric
          label="Passed first attempt"
          value={
            rto?.firstAttemptPassed
          }
        />

        <SmallMetric
          label="First-attempt pass rate"
          value={
            rto?.firstAttempts > 0
              ? rto.firstAttemptPassRate
              : null
          }
          percentage
        />
      </div>
    </Panel>
  );
}

// ========================================
// LICENCE AND DOCUMENT ALERTS
// ========================================

function AlertsOverview({
  rto,
  fleet,
  alerts,
  now,
}) {
  const licenceAlerts =
    Array.isArray(rto?.llExpiryAlerts)
      ? rto.llExpiryAlerts
      : null;

  const vehicleAlerts =
    Array.isArray(fleet?.documentAlerts)
      ? fleet.documentAlerts
      : null;

  const urgentLicences =
    licenceAlerts
      ? [...licenceAlerts]
          .sort(
            (first, second) =>
              new Date(first.expiryDate) -
              new Date(second.expiryDate)
          )
          .slice(0, 5)
      : [];

  const urgentDocuments =
    vehicleAlerts
      ? [...vehicleAlerts]
          .sort(
            (first, second) =>
              new Date(first.expiryDate) -
              new Date(second.expiryDate)
          )
          .slice(0, 5)
      : [];

  function expiryLabel(alert) {
    const days =
      getExpiryDays(
        alert.expiryDate,
        now
      );

    if (days === null) {
      return "Unknown expiry";
    }

    if (
      alert.status === "expired" ||
      days < 0
    ) {
      return "Expired";
    }

    if (days === 0) {
      return "Expires today";
    }

    return `${days} days left`;
  }

  return (
    <Panel
      title="Operational alerts"
      description="Current issues and upcoming document expirations"
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SmallMetric
          label="Open disruptions"
          value={alerts?.openDisruptions}
          warning={
            alerts?.openDisruptions > 0
          }
        />

        <SmallMetric
          label="Open challans"
          value={alerts?.openChallans}
          warning={
            alerts?.openChallans > 0
          }
        />

        <SmallMetric
          label="Vehicle document alerts"
          value={
            alerts?.vehicleDocumentAlerts
          }
          warning={
            alerts?.vehicleDocumentAlerts > 0
          }
        />

        <SmallMetric
          label="Learner licence alerts"
          value={
            alerts?.learnerLicenceAlerts
          }
          warning={
            alerts?.learnerLicenceAlerts > 0
          }
        />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        {/* Licence alerts */}

        <div className="min-w-0">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">
              Licence expiry alerts
            </h3>

            <Link
              to="/licence"
              className="flex items-center gap-1 text-xs font-medium text-[#6B7280] hover:text-[#16181D]"
            >
              View all

              <ChevronRight size={15} />
            </Link>
          </div>

          {!licenceAlerts ? (
            <EmptyState message="Licence alerts unavailable." />
          ) : !urgentLicences.length ? (
            <div className="flex items-center gap-3 rounded-xl bg-[#1FA971]/5 p-4 text-sm text-[#146C48]">
              <ShieldCheck
                size={20}
                className="shrink-0"
              />

              No licence expiry alerts.
            </div>
          ) : (
            <div className="space-y-3">
              {urgentLicences.map(
                (alert, index) => (
                  <div
                    key={
                      alert.rtoId || index
                    }
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <ContactRound
                        size={20}
                        className="shrink-0 text-[#E5484D]"
                      />

                      <div className="min-w-0">
                        <p className="text-sm font-medium">
                          Learner licence
                        </p>

                        <p className="mt-1 text-xs leading-5 text-[#6B7280]">
                          {formatDashboardDate(
                            alert.expiryDate
                          )}

                          {alert.rtoId && (
                            <>
                              {" · #"}
                              {String(
                                alert.rtoId
                              ).slice(-6)}
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 rounded-lg bg-[#E5484D]/10 px-2 py-1.5 text-xs font-semibold text-[#E5484D]">
                      {expiryLabel(alert)}
                    </span>
                  </div>
                )
              )}
            </div>
          )}
        </div>

        {/* Vehicle alerts */}

        <div className="min-w-0">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">
              Vehicle document alerts
            </h3>

            <Link
              to="/vehicles"
              className="flex items-center gap-1 text-xs font-medium text-[#6B7280] hover:text-[#16181D]"
            >
              View vehicles

              <ChevronRight size={15} />
            </Link>
          </div>

          {!vehicleAlerts ? (
            <EmptyState message="Vehicle alerts unavailable." />
          ) : !urgentDocuments.length ? (
            <div className="flex items-center gap-3 rounded-xl bg-[#1FA971]/5 p-4 text-sm text-[#146C48]">
              <ShieldCheck
                size={20}
                className="shrink-0"
              />

              No vehicle document alerts.
            </div>
          ) : (
            <div className="space-y-3">
              {urgentDocuments.map(
                (alert, index) => (
                  <div
                    key={`${alert.vehicleId}-${alert.documentType}-${index}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Wrench
                        size={20}
                        className="shrink-0 text-[#E5484D]"
                      />

                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {alert.registrationNumber ||
                            "Vehicle"}
                        </p>

                        <p className="mt-1 text-xs leading-5 text-[#6B7280]">
                          {formatDashboardStatus(
                            alert.documentType
                          )}

                          {" · "}

                          {formatDashboardDate(
                            alert.expiryDate
                          )}
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 rounded-lg bg-[#E5484D]/10 px-2 py-1.5 text-xs font-semibold text-[#E5484D]">
                      {expiryLabel(alert)}
                    </span>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      </div>

      <p className="mt-5 text-xs text-[#6B7280]">
        The backend includes expired records and
        documents expiring within the next 30 days.
      </p>
    </Panel>
  );
}

// ========================================
// SIMULATOR OVERVIEW
// ========================================

function SimulatorOverview({
  simulator,
  disruptions,
}) {
  return (
    <Panel
      title="Training operations"
      description="Simulator, theory sessions and disruption recovery"
    >
      <div className="grid grid-cols-2 gap-3">
        <SmallMetric
          label="Simulator machines · Current"
          value={simulator?.totalMachines}
        />

        <SmallMetric
          label="Available machines · Current"
          value={simulator?.availableMachines}
        />

        <SmallMetric
          label="Simulator sessions"
          value={simulator?.simulatorSessions}
        />

        <SmallMetric
          label="Completed simulator sessions"
          value={
            simulator?.completedSimulatorSessions
          }
        />

        <SmallMetric
          label="Theory sessions"
          value={simulator?.theorySessions}
        />

        <SmallMetric
          label="Reported disruptions"
          value={disruptions?.total}
          warning={
            disruptions?.total > 0
          }
        />
      </div>

      <Link
        to="/rescheduling"
        className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] px-4 py-3 text-sm font-medium transition hover:border-[#FFB800]"
      >
        Manage lesson recovery

        <ArrowRight size={17} />
      </Link>
    </Panel>
  );
}

// ========================================
// LOADING COMPONENTS
// ========================================

function LoadingPanel() {
  return (
    <div className="grid min-h-36 place-items-center rounded-xl bg-[#F6F7F9]">
      <div className="text-center">
        <LoaderCircle
          size={25}
          className="mx-auto animate-spin text-[#FFB800]"
        />

        <p
          role="status"
          className="mt-3 text-xs text-[#6B7280]"
        >
          Loading records...
        </p>
      </div>
    </div>
  );
}

function DashboardLoading() {
  return (
    <div
      role="status"
      aria-label="Loading dashboard analytics"
      className="space-y-5"
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from(
          { length: 8 },
          (_, index) => (
            <div
              key={index}
              className="rounded-2xl border border-[#E5E7EB] bg-white p-5"
            >
              <div className="motion-safe:animate-pulse">
                <div className="h-11 w-11 rounded-xl bg-[#E5E7EB]" />

                <div className="mt-5 h-3 w-28 rounded bg-[#E5E7EB]" />

                <div className="mt-3 h-8 w-24 rounded bg-[#E5E7EB]" />

                <div className="mt-4 h-3 w-full rounded bg-[#F3F4F6]" />
              </div>
            </div>
          )
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <LoadingPanel />
        </div>

        <LoadingPanel />
      </div>
    </div>
  );
}

// ========================================
// ERROR NOTICE
// ========================================

function ErrorNotice({
  title,
  message,
  onRetry,
  loading,
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-start gap-3 rounded-2xl border border-[#E5484D]/20 bg-[#E5484D]/5 p-5"
    >
      <AlertTriangle
        size={21}
        className="mt-0.5 shrink-0 text-[#E5484D]"
      />

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-[#E5484D]">
          {title}
        </p>

        <p className="mt-2 text-xs leading-5 text-[#6B7280]">
          {message}
        </p>
      </div>

      {onRetry && (
        <button
          type="button"
          disabled={loading}
          onClick={onRetry}
          className="rounded-lg border border-[#E5484D]/20 bg-white px-3 py-2 text-xs font-semibold text-[#E5484D] disabled:opacity-50"
        >
          Retry
        </button>
      )}
    </div>
  );
}

// ========================================
// DASHBOARD MAIN PAGE
// ========================================

export default function OwnerDashboard() {
  const user =
    getAuthSession();

  const reducedMotion =
    useReducedMotion();

  const [period, setPeriod] =
    useState("today");

  // ========================================
  // SUMMARY API
  // ========================================

  const summaryLoader =
    useCallback(
      (signal) =>
        getOwnerDashboard(
          period,
          signal
        ),
      [period]
    );

  const summaryResource =
    useApiResource(summaryLoader);

  // Do not display the old period's data
  // when Today / Week / Month changes.

  const summary =
    summaryResource.data?.period === period
      ? summaryResource.data
      : null;

  // ========================================
  // INDEPENDENT DETAIL API REQUESTS
  // ========================================

  const detailResource =
    useApiResource(
      getOwnerDashboardDetails
    );

  const details =
    detailResource.data;

  const snapshotTime =
    details?.fetchedAt
      ? new Date(details.fetchedAt).getTime()
      : Date.now();

  const availability = useMemo(
    () =>
      calculateAvailableCars(
        details?.vehicles,
        details?.lessons,
        snapshotTime
      ),
    [
      details,
      snapshotTime,
    ]
  );

  const upcomingLessons = useMemo(
    () =>
      getUpcomingLessons(
        details?.lessons,
        snapshotTime
      ),
    [
      details,
      snapshotTime,
    ]
  );

  const now =
    summary?.fetchedAt
      ? new Date(summary.fetchedAt).getTime()
      : Date.now();

  const urgentLicences =
    getUrgentLicenceCount(
      summary?.rto?.llExpiryAlerts,
      now
    );

  const currentPeriod =
    DASHBOARD_PERIODS.find(
      (item) =>
        item.id === period
    )?.label;

  const loading =
    summaryResource.loading ||
    detailResource.loading;

  function refreshDashboard() {
    summaryResource.refresh();
    detailResource.refresh();
  }

  const firstName =
    user?.name
      ?.trim()
      .split(/\s+/)[0] ||
    "Owner";

  // ========================================
  // STAT CARD CONFIGURATION
  // ========================================

  const cards = [
    {
      title:
        period === "today"
          ? "Today's lessons"
          : `${currentPeriod} lessons`,

      value:
        summary?.lessons?.total,

      icon:
        CalendarDays,

      description:
        "All lesson records in selected period",

      to:
        "/timetable",
    },

    {
      title:
        "Collected revenue",

      value:
        summary?.finance?.collectedSchoolFeesPaise,

      icon:
        IndianRupee,

      currency:
        true,

      description:
        `${currentPeriod} · Successful school payments`,

      to:
        "/payments",
    },

    {
      title:
        "Pending dues",

      value:
        summary?.finance?.pendingDuesPaise,

      icon:
        Wallet,

      currency:
        true,

      description:
        "Current outstanding enrollment balance",

      to:
        "/payments",
    },

    {
      title:
        "Free cars",

      value:
        availability?.freeCars,

      icon:
        CarFront,

      description:
        availability
          ? availability.schoolOpen
            ? "Current unoccupied eligible cars"
            : "Outside school hours"
          : "Availability unavailable",

      to:
        "/vehicles",
    },

    {
      title:
        "Active learners",

      value:
        summary?.overview?.activeLearners,

      icon:
        UsersRound,

      description:
        "Current verified active learners",

      to:
        "/learners",
    },

    {
      title:
        "Expiring licences",

      value:
        urgentLicences,

      icon:
        ContactRound,

      warning:
        urgentLicences > 0,

      description:
        "Learner licences expiring within 15 days",

      to:
        "/licence",
    },

    {
      title:
        "New enquiries",

      value:
        summary?.leads?.total,

      icon:
        TrendingUp,

      description:
        `${currentPeriod} · New CRM enquiries`,

      to:
        "/enquiries",
    },

    {
      title:
        "Completed lessons",

      value:
        summary?.lessons?.completed,

      icon:
        CheckCircle2,

      description:
        `${currentPeriod} · Completed practical sessions`,

      to:
        "/timetable",
    },
  ];

  return (
    <motion.div
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              y: 8,
            }
      }
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        duration: 0.24,
      }}
      className="space-y-6 pb-16 text-[#16181D]"
    >
      {/* ========================================
          DASHBOARD HEADER
      ======================================== */}

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#6B7280]">
            FIRSTGEAR WORKSPACE
          </p>

          <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
            {getGreeting()}, {firstName}.
          </h1>

          <p className="mt-3 text-sm text-[#6B7280]">
            Here is your driving school's
            performance and operational overview.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={refreshDashboard}
          className={buttonClass}
        >
          <RefreshCw
            size={17}
            className={
              loading
                ? "animate-spin"
                : ""
            }
          />

          {loading
            ? "Refreshing..."
            : "Refresh data"}
        </button>
      </header>

      {/* ========================================
          PERIOD FILTER
      ======================================== */}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#F3F4F6]">
            <CalendarDays size={19} />
          </div>

          <div>
            <p className="text-sm font-semibold">
              Analytics period
            </p>

            <p className="mt-1 text-xs text-[#6B7280]">
              {summary
                ? formatDashboardRange(
                    summary.dateRange
                  )
                : `${currentPeriod} · Asia/Kolkata`}
            </p>
          </div>
        </div>

        <div
          role="group"
          aria-label="Dashboard analytics period"
          className="flex gap-1 rounded-xl bg-[#F3F4F6] p-1"
        >
          {DASHBOARD_PERIODS.map(
            (item) => (
              <button
                type="button"
                key={item.id}
                aria-pressed={
                  period === item.id
                }
                onClick={() =>
                  setPeriod(item.id)
                }
                className={`relative isolate rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors sm:px-5 ${
                  period === item.id
                    ? "text-[#16181D]"
                    : "text-[#6B7280] hover:text-[#16181D]"
                }`}
              >
                {period === item.id && (
                  <motion.span
                    layoutId="dashboard-period"
                    transition={{
                      duration:
                        reducedMotion ? 0 : 0.2,
                    }}
                    className="absolute inset-0 -z-10 rounded-lg bg-[#FFB800]"
                  />
                )}

                {item.label}
              </button>
            )
          )}
        </div>
      </div>

      {/* ========================================
          QUICK ACTIONS
      ======================================== */}

      <div className="flex flex-wrap gap-3">
        <Link
          to="/timetable"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFB800] px-4 py-3 text-sm font-semibold text-[#16181D] transition hover:bg-[#F0AD00]"
        >
          <CalendarDays size={18} />

          Manage timetable
        </Link>

        <Link
          to="/enquiries"
          className={buttonClass}
        >
          <UsersRound size={18} />

          Manage enquiries
        </Link>

        <Link
          to="/payments"
          className={buttonClass}
        >
          <Wallet size={18} />

          Manage payments
        </Link>
      </div>

      {/* ========================================
          API ERRORS
      ======================================== */}

      {summaryResource.error &&
        !summaryResource.loading && (
          <ErrorNotice
            title="Dashboard summary unavailable"
            message={
              `${summaryResource.error}${
                summary
                  ? " Showing the last successfully fetched summary for this period."
                  : ""
              }`
            }
            loading={summaryResource.loading}
            onRetry={summaryResource.refresh}
          />
        )}

      {detailResource.error && (
        <ErrorNotice
          title="Dashboard details unavailable"
          message={detailResource.error}
          loading={detailResource.loading}
          onRetry={detailResource.refresh}
        />
      )}

      {details?.errors?.map(
        (error) => (
          <ErrorNotice
            key={error.key}
            title={error.label}
            message={error.message}
            loading={detailResource.loading}
            onRetry={detailResource.refresh}
          />
        )
      )}

      {/* ========================================
          MAIN STATISTICS
      ======================================== */}

      {!summary &&
        !summaryResource.error ? (
          <DashboardLoading />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {cards.map((card) => (
                <StatCard
                  key={card.title}
                  {...card}
                />
              ))}
            </div>

            {/* ========================================
                REVENUE AND COURSE ANALYTICS
            ======================================== */}

            <div className="grid gap-5 xl:grid-cols-3">
              <div className="min-w-0 xl:col-span-2">
                <DailyRevenueChart
                  key={period}
                  finance={summary?.finance}
                  period={period}
                />
              </div>

              <CourseRevenueChart
                finance={summary?.finance}
              />
            </div>

            {/* ========================================
                LESSON AND ADMISSION ANALYTICS
            ======================================== */}

            <div className="grid gap-5 lg:grid-cols-2">
              <LessonOverview
                lessons={summary?.lessons}
              />

              <LeadAnalytics
                leads={summary?.leads}
                enrollments={summary?.enrollments}
              />
            </div>

            {/* ========================================
                FINANCIAL ANALYTICS
            ======================================== */}

            <div className="grid gap-5 xl:grid-cols-2">
              <FinanceOverview
                finance={summary?.finance}
                fleet={summary?.fleet}
                payroll={summary?.payroll}
              />

              <PaymentMethods
                finance={summary?.finance}
              />
            </div>

            {/* ========================================
                BUSINESS OPERATIONS
            ======================================== */}

            <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
              <FleetOverview
                fleet={summary?.fleet}
                overview={summary?.overview}
                availability={availability}
              />

              <InstructorOverview
                instructors={summary?.instructors}
                overview={summary?.overview}
                payroll={summary?.payroll}
              />

              <RTOOverview
                rto={summary?.rto}
              />
            </div>

            {/* ========================================
                CRITICAL ALERTS
            ======================================== */}

            <AlertsOverview
              rto={summary?.rto}
              fleet={summary?.fleet}
              alerts={summary?.alerts}
              now={now}
            />

            {/* ========================================
                TRAINING OPERATIONS
            ======================================== */}

            <SimulatorOverview
              simulator={summary?.simulator}
              disruptions={summary?.disruptions}
            />
          </>
        )}

      {/* ========================================
          RECENT ACTIVITY
      ======================================== */}

      <div className="grid gap-5 xl:grid-cols-5">
        <div className="min-w-0 xl:col-span-3">
          <RecentEnquiries
            enquiries={
              details?.enquiries ?? null
            }
            loading={detailResource.loading}
          />
        </div>

        <div className="min-w-0 xl:col-span-2">
          <UpcomingLessons
            lessons={upcomingLessons}
            loading={detailResource.loading}
          />
        </div>
      </div>

      {/* ========================================
          FOOTER
      ======================================== */}

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pb-4 pt-5 text-xs text-[#6B7280]">
        <p>
          FirstGear · Driving school management
        </p>

        <div className="flex items-center gap-2">
          {loading ? (
            <>
              <LoaderCircle
                size={15}
                className="animate-spin"
              />

              Loading backend data...
            </>
          ) : summary?.fetchedAt ? (
            <>
              <span
                className={`h-2 w-2 rounded-full ${
                  summaryResource.error ||
                  detailResource.error ||
                  details?.errors?.length
                    ? "bg-[#E5484D]"
                    : "bg-[#1FA971]"
                }`}
              />

              Summary refreshed at
              {" "}

              {formatDashboardTime(
                summary.fetchedAt
              )}
            </>
          ) : (
            "Dashboard summary unavailable"
          )}
        </div>
      </footer>
    </motion.div>
  );
}