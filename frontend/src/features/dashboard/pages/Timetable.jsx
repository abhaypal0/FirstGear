import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  AlertTriangle,
  CalendarDays,
  CalendarClock,
  CarFront,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  LoaderCircle,
  Plus,
  RefreshCw,
  Search,
  UsersRound,
  X,
} from "lucide-react";

import {
  motion,
  useReducedMotion,
} from "motion/react";

import gsap from "gsap";

import useApiResource from "../hooks/useApiResource.js";

import {
  BookingDialog,
  LessonDialog,
} from "../components/TimetableDialogs.jsx";

import {
  OPEN_MINUTE,
  CLOSE_MINUTE,
  SLOT_MINUTES,
  TIME_SLOTS,
  LESSON_STYLES,
  recordId,
  istDate,
  istMinutes,
  clockLabel,
  slotStart,
  formatLessonTime,
  formatStatus,
  instructorName,
  getTimetableData,
  getBookableEnrollments,
} from "../services/timetableApi.js";

const SLOT_WIDTH = 36;
const LABEL_WIDTH = 210;
const ROW_HEIGHT = 100;

const GRID_WIDTH = TIME_SLOTS.length * SLOT_WIDTH;

const TOTAL_WIDTH = LABEL_WIDTH + GRID_WIDTH;

const emptyData = {
  lessons: [],
  instructors: [],
  vehicles: [],
  enrollments: [],
};

function shiftDate(date, amount) {
  const value = new Date(`${date}T12:00:00+05:30`);

  value.setUTCDate(value.getUTCDate() + amount);

  return istDate(value);
}

function readableDate(date) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${date}T12:00:00+05:30`));
}

function parseClock(value, fallback) {
  if (!value) return fallback;

  const [hours, minutes] = value
    .split(":")
    .map(Number);

  const total = hours * 60 + minutes;

  return Number.isFinite(total)
    ? total
    : fallback;
}

function initials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function TimetableStat({
  title,
  value,
  icon: Icon,
  index,
  tone = "default",
}) {
  const reducedMotion = useReducedMotion();

  const tones = {
    default: "bg-[#F3F4F6] text-[#16181D]",
    amber: "bg-[#FFB800]/12 text-[#946800]",
    success: "bg-[#1FA971]/10 text-[#1FA971]",
    warning: "bg-[#E5484D]/10 text-[#E5484D]",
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
        reducedMotion ? undefined : { y: -2 }
      }
      className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-[#6B7280]">
          {title}
        </p>

        <div
          className={`grid h-10 w-10 place-items-center rounded-xl ${tones[tone]}`}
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
        className="mt-4 font-heading text-3xl font-bold text-[#16181D]"
      >
        {value}
      </motion.p>
    </motion.div>
  );
}

function InstructorLabel({ instructor }) {
  const name = instructorName(instructor);

  return (
    <div
      className="sticky left-0 z-20 flex shrink-0 items-center gap-3 border-b border-r border-[#E5E7EB] bg-white px-4"
      style={{
        width: LABEL_WIDTH,
        height: ROW_HEIGHT,
      }}
    >
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#16181D] text-xs font-bold text-white">
        {initials(name)}
      </div>

      <div className="min-w-0">
        <p
          title={name}
          className="truncate text-sm font-semibold text-[#16181D]"
        >
          {name}
        </p>

        <p className="mt-1 truncate text-xs text-[#6B7280]">
          {instructor.workingHours?.startTime &&
          instructor.workingHours?.endTime
            ? `${instructor.workingHours.startTime} – ${instructor.workingHours.endTime}`
            : "Hours unavailable"}
        </p>

        {instructor.status !== "active" && (
          <p className="mt-1 text-xs text-[#E5484D]">
            {formatStatus(instructor.status)}
          </p>
        )}
      </div>
    </div>
  );
}

function LessonBlock({ lesson, onClick }) {
  const start = istMinutes(lesson.startTime);
  const end = istMinutes(lesson.endTime);

  const left =
    ((start - OPEN_MINUTE) / SLOT_MINUTES) *
    SLOT_WIDTH;

  const width =
    ((end - start) / SLOT_MINUTES) * SLOT_WIDTH;

  const disrupted = Boolean(
    lesson.currentDisruption ||
      (
        lesson.disruptionStatus &&
        lesson.disruptionStatus !== "none"
      )
  );

  const styles =
    LESSON_STYLES[lesson.status] ||
    LESSON_STYLES.scheduled;

  const title = [
    lesson.learner?.name || "Learner",
    `${formatLessonTime(
      lesson.startTime
    )} – ${formatLessonTime(lesson.endTime)}`,
    lesson.vehicle?.registrationNumber,
    formatStatus(lesson.status),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <button
      type="button"
      data-lesson-block
      onClick={() => onClick(lesson)}
      title={title}
      aria-label={title}
      className={`absolute z-10 flex flex-col justify-center overflow-hidden rounded-lg border px-2 py-2 text-left shadow-sm transition-shadow duration-150 hover:z-[15] hover:shadow-md focus-visible:outline-2 focus-visible:outline-[#FFB800] ${
        disrupted
          ? "border-[#E5484D] bg-[#FFF0F0] text-[#E5484D]"
          : styles
      }`}
      style={{
        left: left + 2,
        width: Math.max(width - 4, 20),
        top: 12,
        height: ROW_HEIGHT - 24,
      }}
    >
      <span className="flex items-center gap-1 text-[10px] font-medium">
        {disrupted && (
          <AlertTriangle
            size={12}
            className="shrink-0"
          />
        )}

        <span className="truncate">
          {formatLessonTime(lesson.startTime)}
        </span>
      </span>

      <span className="mt-1 w-full truncate text-xs font-bold">
        {lesson.learner?.name || "Learner"}
      </span>

      <span className="mt-1 w-full truncate text-[10px] opacity-75">
        {lesson.vehicle?.registrationNumber ||
          formatStatus(lesson.vehicleType)}
      </span>
    </button>
  );
}

function TimetableRow({
  instructor,
  lessons,
  date,
  now,
  canBook,
  onBook,
  onLessonClick,
}) {
  const workStart = parseClock(
    instructor.workingHours?.startTime,
    OPEN_MINUTE
  );

  const workEnd = parseClock(
    instructor.workingHours?.endTime,
    CLOSE_MINUTE
  );

  const weekday = new Intl.DateTimeFormat(
    "en-GB",
    {
      timeZone: "Asia/Kolkata",
      weekday: "long",
    }
  )
    .format(new Date(`${date}T12:00:00+05:30`))
    .toLowerCase();

  const weeklyOff = (
    instructor.weeklyOffs || []
  ).includes(weekday);

  return (
    <div className="flex" style={{ height: ROW_HEIGHT }}>
      <InstructorLabel instructor={instructor} />

      <div
        className="relative flex shrink-0 border-b border-[#E5E7EB]"
        style={{
          width: GRID_WIDTH,
          height: ROW_HEIGHT,
        }}
      >
        {TIME_SLOTS.map((minute, index) => {
          const occupied = lessons.some(
            (lesson) =>
              minute < istMinutes(lesson.endTime) &&
              minute + SLOT_MINUTES >
                istMinutes(lesson.startTime)
          );

          const past =
            new Date(
              slotStart(date, minute)
            ).getTime() <= now;

          const outsideWorkingHours =
            minute < workStart ||
            minute + SLOT_MINUTES > workEnd;

          const unavailable =
            past ||
            weeklyOff ||
            outsideWorkingHours ||
            instructor.status !== "active" ||
            minute + 30 > CLOSE_MINUTE;

          const disabled =
            !canBook || occupied || unavailable;

          return (
            <button
              key={minute}
              type="button"
              disabled={disabled}
              aria-label={`Book ${instructorName(
                instructor
              )} at ${clockLabel(minute)}`}
              title={
                occupied
                  ? "Existing lesson"
                  : unavailable
                    ? "Unavailable"
                    : `Book at ${clockLabel(minute)}`
              }
              onClick={() =>
                onBook({
                  date,
                  minutes: minute,
                  instructorId: recordId(instructor),
                })
              }
              className={`group grid shrink-0 place-items-center border-r transition-colors duration-150 ${
                index % 4 === 3
                  ? "border-[#E5E7EB]"
                  : "border-[#F0F1F3]"
              } ${
                unavailable
                  ? "bg-[#F3F4F6]"
                  : "bg-white"
              } ${
                disabled
                  ? "cursor-default"
                  : "cursor-pointer hover:bg-[#FFB800]/12 focus-visible:bg-[#FFB800]/15 focus-visible:outline-[#FFB800]"
              }`}
              style={{ width: SLOT_WIDTH }}
            >
              {!disabled && (
                <Plus
                  size={16}
                  className="text-[#946800] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                />
              )}
            </button>
          );
        })}

        {lessons.map((lesson) => (
          <LessonBlock
            key={recordId(lesson)}
            lesson={lesson}
            onClick={onLessonClick}
          />
        ))}
      </div>
    </div>
  );
}

function TimetableBoard({
  instructors,
  lessons,
  date,
  now,
  canBook,
  onBook,
  onLessonClick,
}) {
  const boardRef = useRef(null);
  const reducedMotion = useReducedMotion();

  useLayoutEffect(() => {
    if (reducedMotion || !boardRef.current) return;

    const context = gsap.context(() => {
      const blocks = boardRef.current.querySelectorAll(
        "[data-lesson-block]"
      );

      if (blocks.length === 0) return;

      gsap.fromTo(
        blocks,
        {
          opacity: 0,
          y: 5,
        },
        {
          opacity: 1,
          y: 0,
          duration: 0.22,
          stagger: {
            amount: 0.04,
          },
          ease: "power2.out",
        }
      );
    }, boardRef);

    return () => context.revert();
  }, [date, lessons, instructors, reducedMotion]);

  const hours = Array.from(
    { length: 14 },
    (_, index) => OPEN_MINUTE + index * 60
  );

  const showCurrentTime =
    date === istDate(now) &&
    istMinutes(now) >= OPEN_MINUTE &&
    istMinutes(now) < CLOSE_MINUTE;

  const currentTimeLeft =
    LABEL_WIDTH +
    (
      (istMinutes(now) - OPEN_MINUTE) /
      SLOT_MINUTES
    ) *
      SLOT_WIDTH;

  return (
    <div
      ref={boardRef}
      className="relative max-h-[680px] overflow-auto"
    >
      <div
        className="relative"
        style={{ minWidth: TOTAL_WIDTH }}
      >
        {/* Time header */}

        <div className="sticky top-0 z-30 flex h-14 border-b border-[#E5E7EB] bg-[#F8F9FB]">
          <div
            className="sticky left-0 z-40 flex shrink-0 items-center border-r border-[#E5E7EB] bg-[#F8F9FB] px-4 text-xs font-bold uppercase tracking-wider text-[#6B7280]"
            style={{ width: LABEL_WIDTH }}
          >
            Instructors
          </div>

          <div
            className="relative flex shrink-0"
            style={{ width: GRID_WIDTH }}
          >
            {hours.map((hour) => (
              <div
                key={hour}
                className="flex shrink-0 items-center border-r border-[#E5E7EB] px-2 text-xs font-semibold text-[#6B7280]"
                style={{
                  width: SLOT_WIDTH * 4,
                }}
              >
                {clockLabel(hour)}
              </div>
            ))}

            <span className="absolute bottom-1 right-1 text-[10px] font-semibold text-[#6B7280]">
              8 PM
            </span>
          </div>
        </div>

        {/* Instructor rows */}

        {instructors.map((instructor) => {
          const instructorLessons = lessons.filter(
            (lesson) =>
              recordId(lesson.instructor) ===
              recordId(instructor)
          );

          return (
            <TimetableRow
              key={recordId(instructor)}
              instructor={instructor}
              lessons={instructorLessons}
              date={date}
              now={now}
              canBook={canBook}
              onBook={onBook}
              onLessonClick={onLessonClick}
            />
          );
        })}

        {/* Current-time indicator */}

        {showCurrentTime && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 top-14 z-[16] w-px bg-[#FFB800]"
            style={{ left: currentTimeLeft }}
          >
            <div className="absolute -left-1 -top-1 h-2 w-2 rounded-full bg-[#FFB800]" />
          </div>
        )}
      </div>
    </div>
  );
}

export default function Timetable() {
  const reducedMotion = useReducedMotion();

  const [date, setDate] = useState(() => istDate());

  const [now, setNow] = useState(() => Date.now());

  const [search, setSearch] = useState("");

  const [booking, setBooking] = useState(null);

  const [selectedLesson, setSelectedLesson] =
    useState(null);

  const [notice, setNotice] = useState("");

  const {
    data,
    loading,
    error,
    refresh,
  } = useApiResource(getTimetableData);

  const {
    lessons,
    instructors,
    vehicles,
    enrollments,
  } = data || emptyData;

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 15000);

    return () => window.clearInterval(timer);
  }, []);

  const dayLessons = useMemo(
    () =>
      lessons.filter(
        (lesson) =>
          istDate(lesson.startTime) === date
      ),
    [lessons, date]
  );

  const boardLessons = useMemo(
    () =>
      dayLessons.filter(
        (lesson) => lesson.status !== "cancelled"
      ),
    [dayLessons]
  );

  const cancelledLessons = dayLessons.filter(
    (lesson) => lesson.status === "cancelled"
  );

  const visibleInstructors = useMemo(() => {
    const directory = new Map(
      instructors.map((instructor) => [
        recordId(instructor),
        instructor,
      ])
    );

    // Keep historical lessons visible even if their
    // instructor is absent from the current directory.
    boardLessons.forEach((lesson) => {
      const id = recordId(lesson.instructor);

      if (id && !directory.has(id)) {
        directory.set(id, {
          id,
          employeeId:
            lesson.instructor?.employeeId ||
            "Former instructor",
          status: "inactive",
        });
      }
    });

    const query = search.trim().toLowerCase();

    return [...directory.values()]
      .filter(
        (instructor) =>
          instructorName(instructor)
            .toLowerCase()
            .includes(query) ||
          String(instructor.employeeId || "")
            .toLowerCase()
            .includes(query)
      )
      .sort((a, b) =>
        instructorName(a).localeCompare(
          instructorName(b)
        )
      );
  }, [instructors, boardLessons, search]);

  const availableEnrollments =
    getBookableEnrollments(enrollments);

  const canBook =
    Boolean(data) &&
    !loading &&
    !error &&
    availableEnrollments.length > 0;

  const nextSlot = TIME_SLOTS.find(
    (minute) =>
      minute + 30 <= CLOSE_MINUTE &&
      new Date(slotStart(date, minute)).getTime() >
        now
  );

  function openNewBooking() {
    if (!canBook || nextSlot === undefined) {
      return;
    }

    setBooking({
      date,
      minutes: nextSlot,
      instructorId: "",
    });
  }

  function handleSuccess(message, updatedDate) {
    setBooking(null);
    setSelectedLesson(null);
    setNotice(message);

    if (updatedDate) {
      setDate(updatedDate);
    }

    refresh();
  }

  const scheduledCount = dayLessons.filter(
    (lesson) => lesson.status === "scheduled"
  ).length;

  const completedCount = dayLessons.filter(
    (lesson) => lesson.status === "completed"
  ).length;

  const ongoingCount = dayLessons.filter(
    (lesson) => lesson.status === "in_progress"
  ).length;

  const disruptionCount = dayLessons.filter(
    (lesson) =>
      lesson.currentDisruption ||
      (
        lesson.disruptionStatus &&
        lesson.disruptionStatus !== "none"
      )
  ).length;

  return (
    <motion.main
      initial={
        reducedMotion ? false : { opacity: 0, y: 8 }
      }
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="mx-auto max-w-[1800px] space-y-6"
    >
      {/* Page heading */}

      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[#6B7280]">
            <CalendarDays size={15} />

            Lesson management
          </div>

          <h1 className="font-heading text-3xl font-bold tracking-tight text-[#16181D] sm:text-4xl">
            Timetable
          </h1>

          <p className="mt-2 text-sm text-[#6B7280]">
            Schedule driving lessons and manage
            instructor and vehicle availability.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <motion.button
            type="button"
            disabled={loading}
            onClick={refresh}
            whileTap={
              reducedMotion
                ? undefined
                : { scale: 0.97 }
            }
            className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm font-medium text-[#16181D] transition hover:bg-[#F3F4F6] disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />

            Refresh
          </motion.button>

          <motion.button
            type="button"
            onClick={openNewBooking}
            disabled={
              !canBook || nextSlot === undefined
            }
            whileTap={
              reducedMotion
                ? undefined
                : { scale: 0.97 }
            }
            className="inline-flex items-center gap-2 rounded-xl bg-[#FFB800] px-5 py-3 text-sm font-semibold text-[#16181D] transition hover:bg-[#EBA900] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={19} />

            Book lesson
          </motion.button>
        </div>
      </div>

      {/* Feedback */}

      {notice && (
        <motion.div
          initial={
            reducedMotion ? false : { opacity: 0, y: -5 }
          }
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 rounded-xl border border-[#1FA971]/25 bg-[#1FA971]/8 p-4 text-sm text-[#146C48]"
          role="status"
        >
          <CheckCircle2 size={20} />

          <span className="flex-1">{notice}</span>

          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setNotice("")}
          >
            <X size={18} />
          </button>
        </motion.div>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E5484D]/25 bg-[#E5484D]/8 p-4 text-sm text-[#E5484D]"
        >
          <AlertTriangle size={20} />

          <span className="flex-1">
            {error.message || String(error)}
          </span>

          <button
            type="button"
            onClick={refresh}
            className="font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Summary cards */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-5">
        <TimetableStat
          title="Scheduled"
          value={data ? scheduledCount : "—"}
          icon={CalendarClock}
          index={0}
          tone="amber"
        />

        <TimetableStat
          title="In progress"
          value={data ? ongoingCount : "—"}
          icon={CarFront}
          index={1}
        />

        <TimetableStat
          title="Completed"
          value={data ? completedCount : "—"}
          icon={CheckCircle2}
          index={2}
          tone="success"
        />

        <TimetableStat
          title="Disrupted lessons"
          value={data ? disruptionCount : "—"}
          icon={AlertTriangle}
          index={3}
          tone={disruptionCount ? "warning" : "default"}
        />
      </div>

      {/* Timetable card */}

      <section className="min-w-0 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
        {/* Calendar controls */}

        <div className="flex flex-col justify-between gap-4 border-b border-[#E5E7EB] p-5 2xl:flex-row 2xl:items-center">
          <div>
            <h2 className="font-heading text-lg font-bold text-[#16181D]">
              {readableDate(date)}
            </h2>

            <p className="mt-1 flex items-center gap-2 text-xs text-[#6B7280]">
              <Clock3 size={14} />

              6:00 AM – 8:00 PM (IST)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setDate((value) => shiftDate(value, -1))
              }
              aria-label="Previous day"
              className="grid h-10 w-10 place-items-center rounded-lg border border-[#E5E7EB] transition hover:bg-[#F3F4F6]"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              type="button"
              onClick={() => setDate(istDate())}
              className="h-10 rounded-lg border border-[#E5E7EB] px-4 text-sm font-medium transition hover:bg-[#F3F4F6]"
            >
              Today
            </button>

            <button
              type="button"
              onClick={() =>
                setDate((value) => shiftDate(value, 1))
              }
              aria-label="Next day"
              className="grid h-10 w-10 place-items-center rounded-lg border border-[#E5E7EB] transition hover:bg-[#F3F4F6]"
            >
              <ChevronRight size={18} />
            </button>

            <input
              aria-label="Timetable date"
              type="date"
              value={date}
              onChange={(event) => {
                if (event.target.value) {
                  setDate(event.target.value);
                }
              }}
              className="h-10 rounded-lg border border-[#E5E7EB] px-3 text-sm outline-none focus:border-[#FFB800]"
            />

            <div className="flex h-10 w-full items-center gap-2 rounded-lg border border-[#E5E7EB] px-3 focus-within:border-[#FFB800] sm:w-auto">
              <Search
                size={17}
                className="text-[#6B7280]"
              />

              <input
                aria-label="Search instructors"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Find instructor"
                className="min-w-0 flex-1 bg-transparent text-sm outline-none sm:w-36"
              />

              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Status legend */}

        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-[#E5E7EB] px-5 py-4 text-xs font-medium text-[#6B7280]">
          {[
            ["Scheduled", "#FFB800"],
            ["In progress", "#16181D"],
            ["Completed", "#1FA971"],
            ["Absent / disrupted", "#E5484D"],
            ["Unavailable", "#D1D5DB"],
          ].map(([label, color]) => (
            <div
              key={label}
              className="flex items-center gap-2"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: color }}
              />

              {label}
            </div>
          ))}
        </div>

        {/* Loading and empty states */}

        {loading && !data ? (
          <div className="grid min-h-72 place-items-center">
            <div className="text-center">
              <LoaderCircle
                size={30}
                className="mx-auto animate-spin text-[#FFB800]"
              />

              <p className="mt-4 text-sm text-[#6B7280]">
                Loading timetable...
              </p>
            </div>
          </div>
        ) : !data ? (
          <div className="grid min-h-64 place-items-center px-6 text-center text-sm text-[#6B7280]">
            Timetable data is unavailable.
          </div>
        ) : visibleInstructors.length === 0 ? (
          <div className="grid min-h-64 place-items-center px-6 text-center">
            <div>
              <UsersRound
                size={34}
                className="mx-auto text-[#6B7280]"
              />

              <h3 className="mt-4 font-heading font-semibold">
                No instructors found
              </h3>

              <p className="mt-2 text-sm text-[#6B7280]">
                {search
                  ? "Try a different instructor name."
                  : "Add instructor profiles in Instructor Management first."}
              </p>
            </div>
          </div>
        ) : (
          <TimetableBoard
            instructors={visibleInstructors}
            lessons={boardLessons}
            date={date}
            now={now}
            canBook={canBook}
            onBook={setBooking}
            onLessonClick={setSelectedLesson}
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] bg-[#F8F9FB] px-5 py-4 text-xs text-[#6B7280]">
          <span>
            {visibleInstructors.length} instructors ·{" "}
            {dayLessons.length} lessons
          </span>

          <span>
            {loading
              ? "Refreshing timetable…"
              : "Scroll horizontally to view all timings."}
          </span>
        </div>
      </section>

      {/* No credits notice */}

      {data &&
        !loading &&
        availableEnrollments.length === 0 && (
          <div className="flex items-start gap-3 rounded-xl border border-[#E5E7EB] bg-white p-5">
            <AlertTriangle
              size={20}
              className="shrink-0 text-[#E5484D]"
            />

            <div>
              <p className="text-sm font-semibold">
                No bookable enrollments
              </p>

              <p className="mt-1 text-sm text-[#6B7280]">
                An enrollment must be active and have
                available practical lesson credits before
                its learner can book a lesson.
              </p>
            </div>
          </div>
        )}

      {/* Cancelled lessons */}

      {cancelledLessons.length > 0 && (
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
          <h2 className="font-heading text-lg font-bold">
            Cancelled lessons
          </h2>

          <p className="mt-1 text-sm text-[#6B7280]">
            Released slots are not shown as occupied on
            the timetable.
          </p>

          <div className="mt-4 divide-y divide-[#E5E7EB]">
            {cancelledLessons.map((lesson) => (
              <button
                type="button"
                key={recordId(lesson)}
                onClick={() =>
                  setSelectedLesson(lesson)
                }
                className="flex w-full items-center justify-between gap-3 py-4 text-left transition hover:bg-[#F8F9FB]"
              >
                <div>
                  <p className="text-sm font-semibold">
                    {lesson.learner?.name || "Learner"}
                  </p>

                  <p className="mt-1 text-xs text-[#6B7280]">
                    {formatLessonTime(lesson.startTime)}
                    {" · "}
                    {formatStatus(lesson.creditStatus)}
                  </p>
                </div>

                <span className="rounded-lg bg-[#F3F4F6] px-3 py-1.5 text-xs font-medium text-[#6B7280]">
                  Cancelled
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Dialogs */}

      {booking && (
        <BookingDialog
          selection={booking}
          instructors={instructors}
          vehicles={vehicles}
          enrollments={enrollments}
          onClose={() => setBooking(null)}
          onSuccess={handleSuccess}
        />
      )}

      {selectedLesson && (
        <LessonDialog
          lesson={selectedLesson}
          instructors={instructors}
          onClose={() => setSelectedLesson(null)}
          onSuccess={handleSuccess}
        />
      )}
    </motion.main>
  );
}