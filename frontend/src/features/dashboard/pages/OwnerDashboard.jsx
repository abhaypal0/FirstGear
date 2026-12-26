import {
  useEffect,
  useMemo,
  useState,
} from "react";

import { Link } from "react-router-dom";

import {
  motion,
  animate,
  useMotionValue,
  useTransform,
  useReducedMotion,
} from "motion/react";

import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CarFront,
  CheckCircle2,
  ChevronRight,
  Clock3,
  ContactRound,
  LoaderCircle,
  RefreshCw,
  UserRound,
  UsersRound,
  Wallet,
  Wrench,
} from "lucide-react";

import useApiResource from "../hooks/useApiResource.js";

import {
  getAuthSession,
} from "../../auth/services/api.js";

import {
  getOwnerDashboard,
  calculateDashboardMetrics,
  formatDashboardMoney,
  formatDashboardNumber,
  formatDashboardDate,
  formatDashboardTime,
  formatDashboardStatus,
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

  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";

  return "Good evening";
}

function getInitials(name = "Learner") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

// ========================================
// ANIMATED NUMBER
// ========================================

function AnimatedNumber({
  value,
  currency = false,
}) {
  const reducedMotion = useReducedMotion();

  const validValue =
    value !== null &&
    value !== undefined &&
    Number.isFinite(Number(value));

  const target = validValue ? Number(value) : 0;

  const count = useMotionValue(
    reducedMotion ? target : 0
  );

  const display = useTransform(count, (latest) =>
    currency
      ? formatDashboardMoney(Math.round(latest))
      : formatDashboardNumber(Math.round(latest))
  );

  useEffect(() => {
    if (reducedMotion) {
      count.set(target);
      return;
    }

    const animation = animate(count, target, {
      duration: 0.25,
      ease: "easeOut",
    });

    return () => animation.stop();
  }, [count, target, reducedMotion]);

  if (!validValue) {
    return <span>—</span>;
  }

  return (
    <>
      <span className="sr-only">
        {currency
          ? formatDashboardMoney(target)
          : formatDashboardNumber(target)}
      </span>

      <motion.span aria-hidden="true">
        {display}
      </motion.span>
    </>
  );
}

// ========================================
// DASHBOARD CARD
// ========================================

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  tone = "neutral",
  currency = false,
  index = 0,
  to,
  displayOverride,
}) {
  const reducedMotion = useReducedMotion();

  const colors = {
    neutral: "bg-[#F3F4F6] text-[#16181D]",
    amber: "bg-[#FFB800]/12 text-[#946800]",
    warning: "bg-[#E5484D]/10 text-[#E5484D]",
    success: "bg-[#1FA971]/10 text-[#1FA971]",
  };

  return (
    <motion.div
      initial={
        reducedMotion
          ? false
          : { opacity: 0, y: 10 }
      }
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.2,
        delay: reducedMotion ? 0 : index * 0.02,
      }}
      whileHover={
        reducedMotion ? undefined : { y: -3 }
      }
      className="group min-w-0 rounded-2xl border border-[#E5E7EB] bg-white shadow-sm transition-shadow hover:shadow-md"
    >
      <Link
        to={to}
        className="block h-full rounded-2xl p-5 focus-visible:outline-2 focus-visible:outline-[#FFB800]"
      >
        <div className="flex items-center justify-between gap-3">
          <div
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${colors[tone]}`}
          >
            <Icon size={22} />
          </div>

          <ArrowUpRight
            size={18}
            className="text-[#9CA3AF] transition-colors group-hover:text-[#16181D]"
          />
        </div>

        <p className="mt-5 text-sm font-medium text-[#6B7280]">
          {title}
        </p>

        <p className="mt-2 break-words font-heading text-2xl font-bold tracking-tight text-[#16181D] sm:text-3xl">
          {displayOverride ?? (
            <AnimatedNumber
              value={value}
              currency={currency}
            />
          )}
        </p>

        <p className="mt-3 text-xs leading-relaxed text-[#6B7280]">
          {description}
        </p>
      </Link>
    </motion.div>
  );
}

// ========================================
// PANEL
// ========================================

function Panel({
  title,
  description,
  to,
  children,
}) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.section
      initial={
        reducedMotion
          ? false
          : { opacity: 0, y: 8 }
      }
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="min-w-0 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-heading text-lg font-bold tracking-tight text-[#16181D]">
            {title}
          </h2>

          {description && (
            <p className="mt-1 text-sm text-[#6B7280]">
              {description}
            </p>
          )}
        </div>

        {to && (
          <Link
            to={to}
            className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#16181D] transition-colors hover:text-[#946800]"
          >
            View all
            <ArrowRight size={14} />
          </Link>
        )}
      </div>

      {children}
    </motion.section>
  );
}

// ========================================
// EMPTY / UNAVAILABLE
// ========================================

function EmptyState({
  title,
  description,
  icon: Icon = CalendarDays,
}) {
  return (
    <div className="grid min-h-40 place-items-center rounded-xl border border-dashed border-[#E5E7EB] p-5 text-center">
      <div>
        <div className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-[#F3F4F6] text-[#6B7280]">
          <Icon size={21} />
        </div>

        <p className="mt-3 text-sm font-semibold text-[#16181D]">
          {title}
        </p>

        {description && (
          <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

// ========================================
// COLLECTIONS CHART
// ========================================

function RevenueChart({ courses, finance }) {
  const reducedMotion = useReducedMotion();

  const [mode, setMode] = useState("collectedPaise");

  const isCollected = mode === "collectedPaise";

  const rows = [...(courses || [])].sort(
    (a, b) => b[mode] - a[mode]
  );

  const maximum = Math.max(
    1,
    ...rows.map((course) => course[mode])
  );

  const total = isCollected
    ? finance?.collectedPaise
    : finance?.outstandingPaise;

  return (
    <Panel
      title="Course collections"
      description="All-time enrollment payment records"
      to="/payments"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#6B7280]">
            {isCollected
              ? "Amount collected"
              : "Outstanding balance"}
          </p>

          <p className="mt-2 break-words font-heading text-3xl font-bold text-[#16181D]">
            <AnimatedNumber
              value={total}
              currency
            />
          </p>
        </div>

        <div className="flex gap-1 rounded-xl bg-[#F3F4F6] p-1">
          {[
            {
              id: "collectedPaise",
              label: "Collected",
            },
            {
              id: "outstandingPaise",
              label: "Outstanding",
            },
          ].map((option) => (
            <button
              type="button"
              key={option.id}
              aria-pressed={mode === option.id}
              onClick={() => setMode(option.id)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                mode === option.id
                  ? "bg-white text-[#16181D] shadow-sm"
                  : "text-[#6B7280]"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {courses === null ? (
        <EmptyState
          title="Payment data unavailable"
          description="Refresh to try loading payment records again."
          icon={Wallet}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No course collections yet"
          description="Collections will appear after enrollments are created."
          icon={Wallet}
        />
      ) : (
        <div className="space-y-6">
          {rows.map((course) => (
            <div key={course.id}>
              <div className="mb-2 flex items-start justify-between gap-3 text-sm">
                <span className="font-semibold text-[#16181D]">
                  {course.name}
                </span>

                <span className="shrink-0 font-semibold tabular-nums text-[#16181D]">
                  {formatDashboardMoney(course[mode])}
                </span>
              </div>

              <div className="h-5 overflow-hidden rounded-lg bg-[#F3F4F6]">
                <motion.div
                  initial={
                    reducedMotion
                      ? false
                      : { width: 0 }
                  }
                  animate={{
                    width: `${Math.max(
                      0,
                      (course[mode] / maximum) * 100
                    )}%`,
                  }}
                  transition={{ duration: 0.25 }}
                  className={`h-full rounded-lg ${
                    isCollected
                      ? "bg-[#16181D]"
                      : "bg-[#E5484D]/80"
                  }`}
                />
              </div>

              <p className="mt-2 text-xs text-[#6B7280]">
                {course.enrollments} enrollment
                {course.enrollments === 1 ? "" : "s"}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 flex items-center gap-2 border-t border-[#E5E7EB] pt-4 text-xs text-[#6B7280]">
        <span
          className={`h-2.5 w-2.5 rounded-full ${
            isCollected
              ? "bg-[#16181D]"
              : "bg-[#E5484D]"
          }`}
        />

        {isCollected
          ? "Recorded collections by course"
          : "Unpaid balance excluding cancelled enrollments"}
      </div>
    </Panel>
  );
}

// ========================================
// TODAY'S LESSON PROGRESS
// ========================================

function LessonOverview({ lessons }) {
  const reducedMotion = useReducedMotion();

  if (!lessons) {
    return (
      <Panel
        title="Today's lessons"
        to="/timetable"
      >
        <EmptyState
          title="Lesson data unavailable"
          description="Unable to load the current timetable."
        />
      </Panel>
    );
  }

  const completionRate = lessons.total
    ? Math.round(
        (lessons.completed / lessons.total) * 100
      )
    : 0;

  const circumference = 2 * Math.PI * 48;

  const items = [
    {
      label: "Scheduled",
      value: lessons.scheduled,
      color: "#FFB800",
    },
    {
      label: "In progress",
      value: lessons.inProgress,
      color: "#16181D",
    },
    {
      label: "Completed",
      value: lessons.completed,
      color: "#1FA971",
    },
    {
      label: "Absent",
      value: lessons.noShow,
      color: "#E5484D",
    },
  ];

  return (
    <Panel
      title="Today's lesson progress"
      description="Practical lesson delivery"
      to="/timetable"
    >
      <div className="relative mx-auto h-40 w-40">
        <svg
          viewBox="0 0 120 120"
          className="h-full w-full -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx="60"
            cy="60"
            r="48"
            fill="none"
            stroke="#F0F1F3"
            strokeWidth="10"
          />

          <motion.circle
            cx="60"
            cy="60"
            r="48"
            fill="none"
            stroke="#1FA971"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={
              reducedMotion
                ? false
                : {
                    strokeDashoffset: circumference,
                  }
            }
            animate={{
              strokeDashoffset:
                circumference *
                (1 - completionRate / 100),
            }}
            transition={{
              duration: 0.26,
              ease: "easeOut",
            }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <p className="font-heading text-3xl font-bold text-[#16181D]">
            <AnimatedNumber value={completionRate} />%
          </p>

          <p className="mt-1 text-xs text-[#6B7280]">
            Completed
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex items-center justify-between text-sm"
          >
            <div className="flex items-center gap-2.5 text-[#6B7280]">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor: item.color,
                }}
              />

              {item.label}
            </div>

            <span className="font-semibold text-[#16181D]">
              {item.value}
            </span>
          </div>
        ))}
      </div>

      <p className="mt-5 border-t border-[#E5E7EB] pt-4 text-xs text-[#6B7280]">
        {lessons.cancelled} cancelled lesson
        {lessons.cancelled === 1 ? "" : "s"} excluded
        from completion rate.
      </p>
    </Panel>
  );
}

// ========================================
// STATUS BADGE
// ========================================

function StatusBadge({ status }) {
  const success = [
    "converted",
    "completed",
    "paid",
  ].includes(status);

  const warning = [
    "lost",
    "cancelled",
    "no_show",
    "failed",
    "expired",
  ].includes(status);

  return (
    <span
      className={`inline-flex rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${
        success
          ? "bg-[#1FA971]/10 text-[#146C48]"
          : warning
            ? "bg-[#E5484D]/10 text-[#E5484D]"
            : status === "new"
              ? "bg-[#FFB800]/12 text-[#946800]"
              : "bg-[#F3F4F6] text-[#6B7280]"
      }`}
    >
      {formatDashboardStatus(status)}
    </span>
  );
}

// ========================================
// RECENT ENQUIRIES
// ========================================

function RecentEnquiries({ enquiries }) {
  return (
    <Panel
      title="Recent enquiries"
      description="Latest prospective learners"
      to="/enquiries"
    >
      {enquiries === null ? (
        <EmptyState
          title="Enquiries unavailable"
          icon={UsersRound}
        />
      ) : !enquiries.length ? (
        <EmptyState
          title="No enquiries yet"
          description="New CRM enquiries will appear here."
          icon={UsersRound}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[440px] text-left">
            <thead className="border-b border-[#E5E7EB] text-xs text-[#6B7280]">
              <tr>
                <th className="pb-3 pr-3 font-medium">
                  Learner
                </th>

                <th className="pb-3 pr-3 font-medium">
                  Course
                </th>

                <th className="pb-3 font-medium">
                  Status
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#F3F4F6]">
              {enquiries.map((enquiry) => (
                <tr
                  key={enquiry._id || enquiry.id}
                  className="transition-colors hover:bg-[#F8F9FB]"
                >
                  <td className="py-4 pr-3">
                    <div className="flex items-center gap-3">
                      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#16181D] text-[11px] font-bold text-white">
                        {getInitials(enquiry.name)}
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-[#16181D]">
                          {enquiry.name}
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
              ))}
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

function UpcomingLessons({ lessons }) {
  return (
    <Panel
      title="Upcoming lessons"
      description="Remaining sessions today"
      to="/timetable"
    >
      {!lessons ? (
        <EmptyState
          title="Timetable unavailable"
        />
      ) : lessons.upcoming.length === 0 ? (
        <EmptyState
          title="No upcoming lessons today"
          description="New lesson bookings will appear here."
        />
      ) : (
        <div className="divide-y divide-[#F3F4F6]">
          {lessons.upcoming.map((lesson) => (
            <div
              key={lesson._id || lesson.id}
              className="flex items-center gap-3 py-4 first:pt-0 last:pb-0"
            >
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#F3F4F6]">
                <CarFront
                  size={19}
                  className="text-[#16181D]"
                />
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#16181D]">
                  {lesson.learner?.name || "Learner"}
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

              <span className="shrink-0 text-xs font-semibold text-[#16181D]">
                {formatDashboardTime(
                  lesson.startTime
                )}
              </span>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

// ========================================
// SMALL METRIC
// ========================================

function SmallMetric({
  label,
  value,
  tone = "neutral",
}) {
  const colors = {
    neutral: "text-[#16181D]",
    success: "text-[#146C48]",
    warning: "text-[#E5484D]",
  };

  return (
    <div className="rounded-xl bg-[#F8F9FB] p-4">
      <p className="text-xs font-medium text-[#6B7280]">
        {label}
      </p>

      <p
        className={`mt-2 font-heading text-2xl font-bold tabular-nums ${colors[tone]}`}
      >
        {formatDashboardNumber(value)}
      </p>
    </div>
  );
}

// ========================================
// FLEET OVERVIEW
// ========================================

function FleetOverview({ fleet }) {
  return (
    <Panel
      title="Fleet overview"
      description="Current vehicle status"
      to="/vehicles"
    >
      {!fleet ? (
        <EmptyState
          title="Vehicle data unavailable"
          icon={CarFront}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <SmallMetric
              label="Total cars"
              value={fleet.cars}
            />

            <SmallMetric
              label="Scooters"
              value={fleet.scooters}
            />

            <SmallMetric
              label="Active vehicles"
              value={fleet.active}
              tone="success"
            />

            <SmallMetric
              label="Inactive vehicles"
              value={fleet.inactive}
            />
          </div>

          <div className="mt-4 flex items-center gap-3 rounded-xl border border-[#E5E7EB] p-3">
            <Wrench
              size={20}
              className="shrink-0 text-[#6B7280]"
            />

            <div className="flex-1">
              <p className="text-sm font-medium">
                Under maintenance
              </p>

              <p className="text-xs text-[#6B7280]">
                Excluded from lesson booking
              </p>
            </div>

            <p className="font-semibold">
              {fleet.maintenance}
            </p>
          </div>

          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-[#E5484D]/8 p-3">
            <span className="flex items-center gap-2 text-xs font-medium text-[#E5484D]">
              <AlertTriangle size={16} />

              Reported breakdowns
            </span>

            <span className="font-semibold text-[#E5484D]">
              {fleet.breakdown}
            </span>
          </div>
        </>
      )}
    </Panel>
  );
}

// ========================================
// INSTRUCTOR OVERVIEW
// ========================================

function InstructorOverview({ instructors }) {
  return (
    <Panel
      title="Instructor overview"
      description="School teaching staff"
      to="/instructors"
    >
      {!instructors ? (
        <EmptyState
          title="Instructor statistics unavailable"
          icon={UsersRound}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <SmallMetric
              label="Total instructors"
              value={instructors.total}
            />

            <SmallMetric
              label="Active instructors"
              value={instructors.active}
              tone="success"
            />

            <SmallMetric
              label="Women instructors"
              value={instructors.female}
            />

            <SmallMetric
              label="On approved leave"
              value={instructors.onLeave}
            />
          </div>

          <div className="mt-5 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#6B7280]">
                Car instructors
              </span>

              <span className="font-semibold">
                {formatDashboardNumber(
                  instructors.carInstructors
                )}
              </span>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-[#6B7280]">
                Scooter instructors
              </span>

              <span className="font-semibold">
                {formatDashboardNumber(
                  instructors.scooterInstructors
                )}
              </span>
            </div>
          </div>

          {instructors.expiredLicences > 0 && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#E5484D]/8 p-3 text-xs text-[#E5484D]">
              <AlertTriangle
                size={16}
                className="shrink-0"
              />

              {instructors.expiredLicences} instructor
              licence expiry warning
              {instructors.expiredLicences === 1
                ? ""
                : "s"}.
            </div>
          )}
        </>
      )}
    </Panel>
  );
}

// ========================================
// CRM OVERVIEW
// ========================================

function CRMOverview({ crm, finance }) {
  return (
    <Panel
      title="Admissions overview"
      description="Enquiry and enrollment performance"
      to="/enquiries"
    >
      <div className="grid grid-cols-2 gap-3">
        <SmallMetric
          label="Total enquiries"
          value={crm?.totalLeads}
        />

        <SmallMetric
          label="Converted enquiries"
          value={crm?.convertedLeads}
          tone="success"
        />

        <SmallMetric
          label="Enrolled learners"
          value={finance?.totalLearners}
        />

        <SmallMetric
          label="Active enrollments"
          value={finance?.activeEnrollments}
          tone="success"
        />
      </div>

      <div className="mt-5 rounded-xl border border-[#E5E7EB] p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-[#6B7280]">
            Conversion rate
          </span>

          <span className="font-semibold">
            {crm?.conversionRate != null
              ? `${crm.conversionRate}%`
              : "—"}
          </span>
        </div>

        <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#F3F4F6]">
          <motion.div
            initial={false}
            animate={{
              width: `${Math.max(
                0,
                Math.min(
                  100,
                  Number(crm?.conversionRate) || 0
                )
              )}%`,
            }}
            transition={{ duration: 0.25 }}
            className="h-full rounded-full bg-[#1FA971]"
          />
        </div>
      </div>

      <Link
        to="/enquiries"
        className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] p-3 transition hover:border-[#FFB800]"
      >
        <span className="flex items-center gap-2 text-xs font-medium">
          <Clock3
            size={16}
            className="text-[#6B7280]"
          />

          Pending follow-ups
        </span>

        <span className="flex items-center gap-2 text-sm font-semibold">
          {formatDashboardNumber(
            crm?.pendingFollowUps
          )}

          <ChevronRight size={16} />
        </span>
      </Link>
    </Panel>
  );
}

// ========================================
// LICENCE ALERTS
// ========================================

function LicenceAlerts({ licences }) {
  return (
    <Panel
      title="Licence alerts"
      description="Expired licences and upcoming expirations"
      to="/licence"
    >
      {!licences ? (
        <EmptyState
          title="Licence data unavailable"
          description="The licence tracker API could not be loaded."
          icon={ContactRound}
        />
      ) : licences.alerts.length === 0 ? (
        <div className="flex items-start gap-4 rounded-xl border border-[#1FA971]/20 bg-[#1FA971]/8 p-5">
          <CheckCircle2
            size={24}
            className="shrink-0 text-[#1FA971]"
          />

          <div>
            <p className="text-sm font-semibold text-[#146C48]">
              No current expiry alerts
            </p>

            <p className="mt-1 text-xs text-[#146C48]">
              No recorded licences are expired or due to
              expire within 15 days.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {licences.alerts.map(({ record, expiry }) => (
            <Link
              key={record.id}
              to="/licence"
              className="flex items-center gap-3 rounded-xl border border-[#E5484D]/20 bg-[#E5484D]/5 p-4 transition hover:bg-[#E5484D]/10"
            >
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#E5484D]/10 text-[#E5484D]">
                <AlertTriangle size={20} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#16181D]">
                  {record.learnerName}
                </p>

                <p className="mt-1 text-xs text-[#6B7280]">
                  {expiry.type} ·{" "}
                  {formatDashboardDate(
                    expiry.expiryDate
                  )}
                </p>
              </div>

              <span className="shrink-0 text-xs font-semibold text-[#E5484D]">
                {expiry.expired
                  ? "Expired"
                  : expiry.days === 0
                    ? "Today"
                    : `${expiry.days} days`}
              </span>
            </Link>
          ))}
        </div>
      )}
    </Panel>
  );
}

// ========================================
// LOADING STATE
// ========================================

function DashboardLoading() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 motion-safe:animate-pulse"
          >
            <div className="h-11 w-11 rounded-xl bg-[#F3F4F6]" />

            <div className="h-4 w-24 rounded bg-[#E5E7EB]" />

            <div className="h-8 w-28 rounded bg-[#E5E7EB]" />
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="h-80 rounded-2xl border border-[#E5E7EB] bg-white motion-safe:animate-pulse lg:col-span-2" />

        <div className="h-80 rounded-2xl border border-[#E5E7EB] bg-white motion-safe:animate-pulse" />
      </div>
    </div>
  );
}

// ========================================
// MAIN OWNER DASHBOARD
// ========================================

export default function OwnerDashboard() {
  const reducedMotion = useReducedMotion();

  const [now, setNow] = useState(() => Date.now());

  const {
    data,
    loading,
    error,
    refresh,
  } = useApiResource(getOwnerDashboard);

  const session = getAuthSession();

  const ownerName =
    session?.name ||
    session?.user?.name ||
    "Owner";

  const firstName =
    ownerName.trim().split(/\s+/)[0] || "Owner";

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 15000);

    return () => window.clearInterval(timer);
  }, []);

  const metrics = useMemo(
    () => calculateDashboardMetrics(data, now),
    [data, now]
  );

  const {
    lessons,
    finance,
    courses,
    fleet,
    licences,
  } = metrics;

  const failedSources = data?.errors || [];

  const dateLabel = new Intl.DateTimeFormat(
    "en-IN",
    {
      timeZone: "Asia/Kolkata",
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  ).format(new Date(now));

  const cards = [
    {
      title: "Today's lessons",
      value: lessons?.total,

      description: lessons
        ? `${lessons.completed} completed · ${lessons.inProgress} ongoing`
        : "Lesson data unavailable",

      icon: CalendarDays,
      tone: "neutral",
      to: "/timetable",
    },

    {
      title: "Pending payments",
      value: finance?.outstandingPaise,

      description: finance
        ? `${finance.pendingLearners} learners with outstanding fees`
        : "Payment data unavailable",

      icon: Wallet,

      tone:
        finance?.outstandingPaise > 0
          ? "warning"
          : finance
            ? "success"
            : "neutral",

      currency: true,
      to: "/payments",
    },

    {
      title: "Expiring licences",
      value: licences?.expiring,

      description: licences
        ? `Within 15 days · ${licences.expired} expired`
        : "Licence data unavailable",

      icon: ContactRound,

      tone:
        licences?.expiring > 0 ||
        licences?.expired > 0
          ? "warning"
          : "neutral",

      to: "/licence",
    },

    {
      title: "Free cars now",
      value: fleet?.freeCars,

      description: fleet
        ? fleet.schoolOpen
          ? `${fleet.eligibleCars} eligible cars in fleet`
          : "School hours: 6 AM – 8 PM"
        : "Fleet data unavailable",

      displayOverride:
        fleet && !fleet.schoolOpen
          ? "Closed"
          : undefined,

      icon: CarFront,

      tone:
        fleet?.freeCars > 0 && fleet?.schoolOpen
          ? "success"
          : "neutral",

      to: "/vehicles",
    },
  ];

  return (
    <motion.main
      initial={
        reducedMotion
          ? false
          : { opacity: 0, y: 8 }
      }
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="mx-auto max-w-[1800px] space-y-6"
    >
      {/* Greeting and refresh */}

      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[#6B7280]">
            <CalendarDays size={15} />

            {dateLabel}
          </div>

          <h1 className="font-heading text-3xl font-bold tracking-tight text-[#16181D] sm:text-4xl">
            {getGreeting()}, {firstName}!

            <span className="text-[#FFB800]">.</span>
          </h1>

          <p className="mt-2 text-sm text-[#6B7280]">
            Here's what's happening at your driving
            school.
          </p>
        </div>

        <motion.button
          type="button"
          disabled={loading}
          onClick={refresh}
          whileTap={
            reducedMotion
              ? undefined
              : { scale: 0.97 }
          }
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm font-semibold text-[#16181D] transition hover:border-[#FFB800] disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={
              loading ? "animate-spin" : ""
            }
          />

          Refresh dashboard
        </motion.button>
      </header>

      {/* Quick actions */}

      <div className="flex flex-wrap gap-3">
        <Link
          to="/timetable"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFB800] px-5 py-3 text-sm font-semibold text-[#16181D] transition hover:bg-[#EBA900]"
        >
          <CalendarDays size={18} />

          Book lesson

          <ArrowRight size={16} />
        </Link>

        <Link
          to="/enquiries"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm font-semibold transition hover:border-[#FFB800]"
        >
          <UsersRound size={18} />

          Manage enquiries
        </Link>

        <Link
          to="/payments"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm font-semibold transition hover:border-[#FFB800]"
        >
          <Wallet size={18} />

          Manage payments
        </Link>
      </div>

      {/* API errors */}

      {(error || failedSources.length > 0) && (
        <div
          role="alert"
          className="rounded-xl border border-[#E5484D]/25 bg-[#E5484D]/8 p-5"
        >
          <div className="flex flex-wrap items-start gap-3">
            <AlertTriangle
              size={21}
              className="shrink-0 text-[#E5484D]"
            />

            <div className="flex-1">
              <p className="text-sm font-semibold text-[#E5484D]">
                Some dashboard data could not be loaded
              </p>

              {error && (
                <p className="mt-1 text-xs text-[#E5484D]">
                  {error.message || String(error)}
                </p>
              )}

              {failedSources.map((source) => (
                <p
                  key={source.key}
                  className="mt-1 text-xs text-[#E5484D]"
                >
                  {source.label}: {source.message}
                </p>
              ))}

              <p className="mt-2 text-xs text-[#6B7280]">
                Successfully loaded information remains
                visible below.
              </p>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={refresh}
              className="text-sm font-semibold text-[#E5484D] underline disabled:opacity-50"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {loading && !data ? (
        <DashboardLoading />
      ) : (
        <>
          {/* Main statistics */}

          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-5">
            {cards.map((card, index) => (
              <StatCard
                key={card.title}
                {...card}
                index={index}
              />
            ))}
          </div>

          {/* Analytics */}

          <div className="grid gap-5 lg:grid-cols-3">
            <div className="min-w-0 lg:col-span-2">
              <RevenueChart
                courses={courses}
                finance={finance}
              />
            </div>

            <LessonOverview lessons={lessons} />
          </div>

          {/* Recent activity */}

          <div className="grid gap-5 xl:grid-cols-5">
            <div className="min-w-0 xl:col-span-3">
              <RecentEnquiries
                enquiries={data?.enquiries ?? null}
              />
            </div>

            <div className="min-w-0 xl:col-span-2">
              <UpcomingLessons lessons={lessons} />
            </div>
          </div>

          {/* Licence expiry notifications */}

          <LicenceAlerts licences={licences} />

          {/* School operations */}

          <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
            <FleetOverview fleet={fleet} />

            <InstructorOverview
              instructors={data?.instructors}
            />

            <CRMOverview
              crm={data?.crm}
              finance={finance}
            />
          </div>
        </>
      )}

      {/* Last refresh information */}

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] py-4 text-xs text-[#6B7280]">
        <p>
          FirstGear · Driving school management
        </p>

        <div className="flex items-center gap-2">
          {loading ? (
            <>
              <LoaderCircle
                size={14}
                className="animate-spin"
              />

              Refreshing backend data...
            </>
          ) : data?.fetchedAt ? (
            <>
              <span
                className={`h-2 w-2 rounded-full ${
                  failedSources.length
                    ? "bg-[#E5484D]"
                    : "bg-[#1FA971]"
                }`}
              />

              Last refreshed{" "}
              {formatDashboardTime(data.fetchedAt)}
            </>
          ) : (
            "Backend data unavailable"
          )}
        </div>
      </footer>
    </motion.main>
  );
}