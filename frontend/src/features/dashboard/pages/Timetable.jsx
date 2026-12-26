import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  motion as Motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import gsap from "gsap";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Search,
  Plus,
  X,
  Clock,
  UsersRound,
  CarFront,
  UserRound,
  BookOpen,
  CircleCheck,
  CircleAlert,
  CalendarCheck,
} from "lucide-react";

import {
  TODAY,
  dateOffset,
  timeToMinutes,
  minutesToTime,
  getTimetable,
  validateBooking,
  createBooking,
  hasTimeOverlap,
} from "../services/api.js";

// =====================================
// TIMETABLE CONFIGURATION
// =====================================

const START_MINUTES = 6 * 60;
const END_MINUTES = 20 * 60;

const SLOT_MINUTES = 15;
const SLOT_WIDTH = 36;

const PIXELS_PER_MINUTE =
  SLOT_WIDTH / SLOT_MINUTES;

const SLOT_COUNT =
  (END_MINUTES - START_MINUTES) /
  SLOT_MINUTES;

const BOARD_WIDTH =
  SLOT_COUNT * SLOT_WIDTH;

const INSTRUCTOR_WIDTH = 190;
const ROW_HEIGHT = 92;

const slots = Array.from(
  { length: SLOT_COUNT },
  (_, index) =>
    START_MINUTES + index * SLOT_MINUTES
);

const hours = Array.from(
  { length: 14 },
  (_, index) => index + 6
);

// =====================================
// STATUS CONFIGURATION
// =====================================

const STATUS_CONFIG = {
  scheduled: {
    label: "Scheduled",
    color: "#16181D",
    classes:
      "border-[#E2E4E8] bg-[#F3F4F6] text-[#16181D]",
  },

  "in-progress": {
    label: "In progress",
    color: "#FFB800",
    classes:
      "border-[#FFB800]/30 bg-[#FFB800]/10 text-[#16181D]",
  },

  completed: {
    label: "Completed",
    color: "#1FA971",
    classes:
      "border-[#1FA971]/20 bg-[#1FA971]/10 text-[#16181D]",
  },
};

// =====================================
// HELPERS
// =====================================

function getStatusConfig(status) {
  return (
    STATUS_CONFIG[status] || {
      label: status || "Unknown",
      color: "#16181D",
      classes:
        "border-[#E2E4E8] bg-[#F3F4F6] text-[#16181D]",
    }
  );
}

function formatDate(date) {
  return new Intl.DateTimeFormat(
    "en-IN",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }
  ).format(
    new Date(`${date}T00:00:00Z`)
  );
}

function formatHour(hour) {
  const suffix =
    hour >= 12 ? "PM" : "AM";

  const displayHour =
    hour % 12 || 12;

  return `${displayHour} ${suffix}`;
}

function formatTime(time) {
  if (!time) return "Not available";

  const [hours, minutes] =
    time.split(":").map(Number);

  const suffix =
    hours >= 12 ? "PM" : "AM";

  return `${hours % 12 || 12}:${String(
    minutes
  ).padStart(2, "0")} ${suffix}`;
}

function getInitials(name) {
  return String(name || "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();
}

function getShiftLabel(instructor) {
  if (typeof instructor.shift === "string") {
    return (
      instructor.shift.charAt(0).toUpperCase() +
      instructor.shift.slice(1)
    );
  }

  if (
    instructor.shiftStart &&
    instructor.shiftEnd
  ) {
    return `${formatTime(
      instructor.shiftStart
    )} – ${formatTime(instructor.shiftEnd)}`;
  }

  return "Instructor";
}

function getVehicleStatus(vehicle) {
  if (vehicle.status === "available") {
    return "";
  }

  return ` — ${vehicle.status || "Unavailable"}`;
}

// =====================================
// ANIMATED SUMMARY CARD
// =====================================

function SummaryCard({
  label,
  value,
  icon: Icon,
  tone = "neutral",
  index = 0,
}) {
  const reduceMotion = useReducedMotion();

  const tones = {
    neutral:
      "bg-[#F3F4F6] text-[#16181D]",

    amber:
      "bg-[#FFB800]/10 text-[#9A7000]",

    success:
      "bg-[#1FA971]/10 text-[#1FA971]",
  };

  return (
    <Motion.article
      initial={
        reduceMotion
          ? false
          : {
              opacity: 0,
              y: 10,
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
              y: -3,
              boxShadow:
                "0 8px 22px rgba(22,24,29,0.06)",
            }
      }
      transition={{
        duration: 0.2,
        delay: reduceMotion
          ? 0
          : index * 0.02,
      }}
      className="flex items-center justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
    >

      <div>

        <p className="text-sm text-[#6B7280]">
          {label}
        </p>

        <p className="mt-2 font-heading text-3xl font-bold tabular-nums text-[#16181D]">

          {value}

        </p>

      </div>

      <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${tones[tone]}`}>

        <Icon size={21} />

      </div>

    </Motion.article>
  );
}

// =====================================
// STATUS LEGEND
// =====================================

function StatusLegend() {
  return (
    <div className="flex flex-wrap items-center gap-5">

      {Object.entries(STATUS_CONFIG).map(
        ([status, config]) => (
          <div
            key={status}
            className="flex items-center gap-2"
          >

            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{
                backgroundColor:
                  config.color,
              }}
            />

            <span className="text-xs font-medium text-[#6B7280]">

              {config.label}

            </span>

          </div>
        )
      )}

    </div>
  );
}

// =====================================
// ANIMATED MODAL
// =====================================

function Modal({
  title,
  subtitle,
  onClose,
  children,
}) {
  const dialogRef = useRef(null);

  const titleId = useId();

  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (
          event.target ===
          event.currentTarget
        ) {
          onClose();
        }
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-3xl border-none bg-transparent p-0 shadow-2xl backdrop:bg-[#16181D]/50 backdrop:backdrop-blur-sm"
    >

      <Motion.div
        initial={
          reduceMotion
            ? false
            : {
                opacity: 0,
                scale: 0.97,
                y: 12,
              }
        }
        animate={{
          opacity: 1,
          scale: 1,
          y: 0,
        }}
        transition={{
          duration: 0.23,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="overflow-hidden rounded-3xl bg-white text-[#16181D]"
      >

        <header className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] p-6">

          <div>

            <h2
              id={titleId}
              className="font-heading text-xl font-bold"
            >

              {title}

            </h2>

            {subtitle && (
              <p className="mt-2 text-sm text-[#6B7280]">

                {subtitle}

              </p>
            )}

          </div>

          <Motion.button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            whileTap={
              reduceMotion
                ? undefined
                : { scale: 0.9 }
            }
            transition={{
              duration: 0.15,
            }}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#F3F4F6] text-[#6B7280] transition-colors hover:bg-[#E5E7EB] hover:text-[#16181D]"
          >

            <X size={19} />

          </Motion.button>

        </header>

        {children}

      </Motion.div>

    </dialog>
  );
}

// =====================================
// SELECT FIELD
// =====================================

function SelectField({
  label,
  name,
  value,
  onChange,
  disabled,
  placeholder,
  children,
}) {
  return (
    <div className="space-y-2">

      <label
        htmlFor={name}
        className="block text-sm font-semibold"
      >

        {label}

      </label>

      <div className="relative">

        <select
          id={name}
          name={name}
          value={value}
          onChange={onChange}
          disabled={disabled}
          required
          className="h-12 w-full appearance-none rounded-xl border border-[#E2E4E8] bg-white px-3.5 pr-10 text-sm text-[#16181D] outline-none transition-all duration-200 focus:border-[#FFB800] focus:ring-4 focus:ring-[#FFB800]/10 disabled:opacity-60"
        >

          <option value="">
            {placeholder}
          </option>

          {children}

        </select>

        <ChevronDown
          size={17}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]"
        />

      </div>

    </div>
  );
}

// =====================================
// BOOKING FORM
// Existing API remains responsible
// for validation and conflict checking.
// =====================================

function BookingModal({
  draft,
  data,
  onClose,
  onBooked,
}) {
  const reduceMotion = useReducedMotion();

  const [form, setForm] = useState({
    learnerId: draft.learnerId || "",
    instructorId: draft.instructorId || "",
    vehicleId: draft.vehicleId || "",
    date: draft.date,
    startTime: draft.startTime || "06:00",
  });

  const [submitting, setSubmitting] =
    useState(false);

  const [submitErrors, setSubmitErrors] =
    useState([]);

  // =====================================
  // SELECTED COURSE
  // =====================================

  const learner = data.learners.find(
    (item) => item.id === form.learnerId
  );

  const course = data.courses.find(
    (item) => item.id === learner?.courseId
  );

  const completeForm = Boolean(
    form.learnerId &&
    form.instructorId &&
    form.vehicleId &&
    form.date &&
    form.startTime
  );

  // =====================================
  // EXISTING VALIDATION
  // =====================================

  const validation = useMemo(() => {
    if (!completeForm) {
      return null;
    }

    return validateBooking(form);

  }, [form, completeForm]);

  const errors = [
    ...new Set([
      ...(validation?.errors || []),
      ...submitErrors,
    ]),
  ];

  const duration =
    validation?.durationMinutes ||
    course?.durationMinutes ||
    0;

  const endTime =
    validation?.endTime ||
    (
      duration > 0 && form.startTime
        ? minutesToTime(
            timeToMinutes(form.startTime) +
              duration
          )
        : ""
    );

  const canBook =
    completeForm &&
    validation?.valid === true &&
    !submitting;

  // =====================================
  // FORM HANDLER
  // =====================================

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setSubmitErrors([]);
  }

  // =====================================
  // SAVE BOOKING
  // =====================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (!canBook) return;

    // Validate again immediately before saving.

    const latestValidation =
      validateBooking(form);

    if (!latestValidation.valid) {
      setSubmitErrors(
        latestValidation.errors || [
          "This booking is not available.",
        ]
      );

      return;
    }

    setSubmitting(true);

    try {
      // Existing booking API.
      // Do not change the booking logic here.

      const result =
        await createBooking(form);

      if (!result.success) {
        setSubmitErrors(
          result.errors || [
            "Unable to create booking.",
          ]
        );

        return;
      }

      onBooked(result.lesson);

    } catch (error) {
      setSubmitErrors([
        error.message ||
          "Unable to create booking.",
      ]);

    } finally {
      setSubmitting(false);
    }
  }

  function handleClose() {
    if (!submitting) {
      onClose();
    }
  }

  // =====================================
  // BOOKING FORM UI
  // =====================================

  return (
    <Modal
      title="Book a driving lesson"
      subtitle={formatDate(form.date)}
      onClose={handleClose}
    >

      <form
        onSubmit={handleSubmit}
        aria-busy={submitting}
      >

        <div className="space-y-5 p-6">

          {/* LEARNER */}

          <SelectField
            label="Learner"
            name="learnerId"
            value={form.learnerId}
            onChange={handleChange}
            disabled={submitting}
            placeholder="Select a learner"
          >

            {data.learners.map((item) => (
              <option
                key={item.id}
                value={item.id}
              >

                {item.name}

              </option>
            ))}

          </SelectField>

          {/* COURSE DETAILS */}

          <AnimatePresence initial={false}>

            {course && (
              <Motion.div
                initial={
                  reduceMotion
                    ? false
                    : {
                        opacity: 0,
                        y: -5,
                      }
                }
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 0.18,
                }}
                className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] p-3.5"
              >

                <BookOpen
                  size={20}
                  className="text-[#6B7280]"
                />

                <div>

                  <p className="text-sm font-semibold">

                    {course.name}

                  </p>

                  <p className="mt-1 text-xs text-[#6B7280]">

                    {course.durationMinutes} minute lesson

                  </p>

                </div>

              </Motion.div>
            )}

          </AnimatePresence>

          {/* INSTRUCTOR */}

          <SelectField
            label="Instructor"
            name="instructorId"
            value={form.instructorId}
            onChange={handleChange}
            disabled={submitting}
            placeholder="Select an instructor"
          >

            {data.instructors.map((item) => (
              <option
                key={item.id}
                value={item.id}
              >

                {item.name} — {getShiftLabel(item)}

              </option>
            ))}

          </SelectField>

          {/* VEHICLE */}

          <SelectField
            label="Vehicle"
            name="vehicleId"
            value={form.vehicleId}
            onChange={handleChange}
            disabled={submitting}
            placeholder="Select a car or scooter"
          >

            {data.vehicles.map((item) => (
              <option
                key={item.id}
                value={item.id}
              >

                {item.name} — {item.registration}

                {getVehicleStatus(item)}

              </option>
            ))}

          </SelectField>

          {/* TIME */}

          <div className="grid grid-cols-2 gap-4">

            <div className="space-y-2">

              <label
                htmlFor="startTime"
                className="block text-sm font-semibold"
              >

                Start time

              </label>

              <input
                id="startTime"
                name="startTime"
                type="time"
                step="900"
                value={form.startTime}
                onChange={handleChange}
                disabled={submitting}
                required
                className="h-12 w-full rounded-xl border border-[#E2E4E8] px-3 text-sm outline-none transition-all duration-200 focus:border-[#FFB800] focus:ring-4 focus:ring-[#FFB800]/10"
              />

            </div>

            <div className="space-y-2">

              <label className="block text-sm font-semibold">

                End time

              </label>

              <div className="flex h-12 items-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] px-3 text-sm text-[#6B7280]">

                <Clock size={16} />

                {endTime
                  ? formatTime(endTime)
                  : "Automatic"}

              </div>

            </div>

          </div>

          {/* CONFLICT WARNING */}

          <AnimatePresence initial={false}>

            {errors.length > 0 && (
              <Motion.div
                role="alert"
                initial={
                  reduceMotion
                    ? false
                    : {
                        opacity: 0,
                        y: -6,
                      }
                }
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 0.2,
                }}
                className="rounded-xl border border-[#E5484D]/25 bg-[#E5484D]/5 p-4"
              >

                <div className="flex items-start gap-3">

                  <CircleAlert
                    size={21}
                    className="mt-0.5 shrink-0 text-[#E5484D]"
                  />

                  <div>

                    <p className="text-sm font-bold text-[#E5484D]">

                      Booking unavailable

                    </p>

                    <ul className="mt-2 space-y-1.5 text-sm leading-5 text-[#E5484D]">

                      {errors.map((message, index) => (
                        <li key={index}>

                          {message}

                        </li>
                      ))}

                    </ul>

                  </div>

                </div>

              </Motion.div>
            )}

          </AnimatePresence>

          {/* AVAILABLE BOOKING STATUS */}

          <AnimatePresence initial={false}>

            {validation?.valid &&
              errors.length === 0 && (

              <Motion.div
                initial={
                  reduceMotion
                    ? false
                    : {
                        opacity: 0,
                        y: 6,
                      }
                }
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 0.18,
                }}
                className="flex items-center gap-2 rounded-xl bg-[#1FA971]/10 p-3 text-sm font-medium text-[#1FA971]"
              >

                <CircleCheck size={19} />

                Instructor, vehicle and learner are available.

              </Motion.div>
            )}

          </AnimatePresence>

        </div>

        {/* FORM ACTIONS */}

        <footer className="flex items-center justify-end gap-3 border-t border-[#E5E7EB] bg-[#F8F9FB] p-5">

          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm font-semibold transition-colors hover:bg-[#F3F4F6]"
          >

            Cancel

          </button>

          <Motion.button
            type="submit"
            disabled={!canBook}
            whileHover={
              reduceMotion || !canBook
                ? undefined
                : { y: -2 }
            }
            whileTap={
              reduceMotion || !canBook
                ? undefined
                : { scale: 0.98 }
            }
            transition={{
              duration: 0.15,
            }}
            className="flex items-center gap-2 rounded-xl bg-[#FFB800] px-5 py-3 text-sm font-bold text-[#16181D] disabled:cursor-not-allowed disabled:opacity-40"
          >

            <CalendarCheck size={18} />

            {submitting
              ? "Booking..."
              : "Confirm booking"}

          </Motion.button>

        </footer>

      </form>

    </Modal>
  );
}

// =====================================
// LESSON DETAILS MODAL
// =====================================

function LessonDetailsModal({
  lesson,
  data,
  onClose,
}) {
  const learner = data.learners.find(
    (item) => item.id === lesson.learnerId
  );

  const instructor = data.instructors.find(
    (item) => item.id === lesson.instructorId
  );

  const vehicle = data.vehicles.find(
    (item) => item.id === lesson.vehicleId
  );

  const course = data.courses.find(
    (item) => item.id === learner?.courseId
  );

  const status = getStatusConfig(
    lesson.status
  );

  const details = [
    {
      icon: UserRound,
      label: "Learner",
      value: learner?.name || "Unknown",
    },
    {
      icon: UsersRound,
      label: "Instructor",
      value: instructor?.name || "Unknown",
    },
    {
      icon: BookOpen,
      label: "Course",
      value: course?.name || "Not specified",
    },
    {
      icon: CarFront,
      label: "Vehicle",
      value: vehicle
        ? `${vehicle.name} — ${vehicle.registration}`
        : "Not assigned",
    },
    {
      icon: CalendarDays,
      label: "Date",
      value: formatDate(lesson.date),
    },
    {
      icon: Clock,
      label: "Lesson timing",
      value:
        `${formatTime(lesson.startTime)} – ${formatTime(lesson.endTime)}`,
    },
  ];

  return (
    <Modal
      title="Lesson details"
      subtitle={learner?.name}
      onClose={onClose}
    >

      <div className="space-y-5 p-6">

        <span
          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold ${status.classes}`}
        >

          <span
            className="h-2 w-2 rounded-full"
            style={{
              backgroundColor: status.color,
            }}
          />

          {status.label}

        </span>

        {details.map(
          ({ icon: Icon, label, value }) => (

            <div
              key={label}
              className="flex items-center gap-4"
            >

              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#F3F4F6] text-[#6B7280]">

                <Icon size={19} />

              </div>

              <div>

                <p className="text-xs text-[#6B7280]">

                  {label}

                </p>

                <p className="mt-1 text-sm font-semibold">

                  {value}

                </p>

              </div>

            </div>
          )
        )}

      </div>

      <footer className="flex justify-end border-t border-[#E5E7EB] p-5">

        <button
          type="button"
          onClick={onClose}
          className="rounded-xl bg-[#16181D] px-5 py-3 text-sm font-semibold text-white"
        >

          Close

        </button>

      </footer>

    </Modal>
  );
}

// =====================================
// LESSON BLOCK
// =====================================

function LessonBlock({
  lesson,
  learner,
  vehicle,
  onClick,
}) {
  const reduceMotion = useReducedMotion();

  const status = getStatusConfig(
    lesson.status
  );

  const start = Math.max(
    START_MINUTES,
    timeToMinutes(lesson.startTime)
  );

  const end = Math.min(
    END_MINUTES,
    timeToMinutes(lesson.endTime)
  );

  if (end <= start) {
    return null;
  }

  const left =
    (start - START_MINUTES) *
    PIXELS_PER_MINUTE;

  const width =
    (end - start) *
    PIXELS_PER_MINUTE;

  const name =
    learner?.name || "Learner";

  return (
    <div
      data-lesson-block
      className="absolute bottom-2.5 top-2.5 z-10 hover:z-20"
      style={{
        left: left + 2,
        width: Math.max(width - 4, 1),
      }}
    >

      <Motion.button
        type="button"
        onClick={onClick}
        title={`${name} — ${formatTime(
          lesson.startTime
        )} to ${formatTime(
          lesson.endTime
        )}`}
        aria-label={`View lesson for ${name}, ${formatTime(
          lesson.startTime
        )}`}
        whileHover={
          reduceMotion
            ? undefined
            : {
                y: -2,
                scale: 1.02,
              }
        }
        whileTap={
          reduceMotion
            ? undefined
            : { scale: 0.98 }
        }
        transition={{
          duration: 0.15,
        }}
        className={`relative flex h-full w-full flex-col justify-center overflow-hidden rounded-lg border px-2.5 text-left shadow-sm ${status.classes}`}
      >

        {/* STATUS ACCENT */}

        <span
          className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full"
          style={{
            backgroundColor: status.color,
          }}
        />

        {/* LEARNER NAME */}

        <p className="truncate text-xs font-bold">

          {name}

        </p>

        {/* LESSON TIME */}

        <p className="mt-1 truncate text-[10px]">

          {lesson.startTime}–{lesson.endTime}

        </p>

        {/* VEHICLE */}

        {vehicle && (
          <p className="mt-1 truncate text-[10px] opacity-65">

            {vehicle.name}

          </p>
        )}

      </Motion.button>

    </div>
  );
}

// =====================================
// INSTRUCTOR ROW
// =====================================

function InstructorRow({
  instructor,
  lessons,
  learners,
  vehicles,
  onBook,
  onLessonClick,
}) {
  const rowLessons = lessons.filter(
    (lesson) =>
      lesson.instructorId === instructor.id
  );

  // Existing overlap helper.
  // No change to scheduling logic.

  const occupiedSlots = slots.map(
    (start) =>
      rowLessons.some((lesson) =>
        hasTimeOverlap(
          minutesToTime(start),
          minutesToTime(start + SLOT_MINUTES),
          lesson.startTime,
          lesson.endTime
        )
      )
  );

  const firstAvailableSlot =
    occupiedSlots.findIndex(
      (occupied) => !occupied
    );

  // Keyboard support for empty slots.

  function handleSlotKeyDown(
    event,
    index
  ) {
    if (
      event.key !== "ArrowRight" &&
      event.key !== "ArrowLeft"
    ) {
      return;
    }

    event.preventDefault();

    const direction =
      event.key === "ArrowRight"
        ? 1
        : -1;

    let nextIndex = index + direction;

    while (
      nextIndex >= 0 &&
      nextIndex < SLOT_COUNT
    ) {

      if (!occupiedSlots[nextIndex]) {
        const row =
          event.currentTarget.parentElement;

        row
          ?.querySelector(
            `[data-slot-index="${nextIndex}"]`
          )
          ?.focus();

        break;
      }

      nextIndex += direction;
    }
  }

  return (
    <div
      className="flex border-b border-[#E5E7EB]"
      style={{
        height: ROW_HEIGHT,
      }}
    >

      {/* STICKY INSTRUCTOR COLUMN */}

      <div
        className="sticky left-0 z-30 flex shrink-0 items-center gap-3 border-r border-[#E5E7EB] bg-white px-4"
        style={{
          width: INSTRUCTOR_WIDTH,
        }}
      >

        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#F1F2F4] font-heading text-xs font-bold text-[#16181D]">

          {getInitials(instructor.name)}

        </div>

        <div className="min-w-0">

          <p
            title={instructor.name}
            className="truncate text-xs font-bold"
          >

            {instructor.name}

          </p>

          <p className="mt-1 truncate text-[10px] text-[#6B7280]">

            {getShiftLabel(instructor)}

          </p>

        </div>

      </div>

      {/* LESSON GRID */}

      <div
        className="relative shrink-0 bg-white"
        style={{
          width: BOARD_WIDTH,
        }}
      >

        {/* EMPTY 15 MINUTE SLOTS */}

        <div
          className="absolute inset-0 grid"
          style={{
            gridTemplateColumns:
              `repeat(${SLOT_COUNT}, 1fr)`,
          }}
        >

          {slots.map((start, index) => {

            const occupied =
              occupiedSlots[index];

            const startTime =
              minutesToTime(start);

            return (
              <button
                key={start}
                type="button"
                data-slot-index={index}
                disabled={occupied}
                tabIndex={
                  index === firstAvailableSlot
                    ? 0
                    : -1
                }
                title={
                  occupied
                    ? "Occupied"
                    : `Book ${formatTime(startTime)}`
                }
                aria-label={
                  `Book ${instructor.name} at ${formatTime(startTime)}`
                }
                onClick={() =>
                  onBook(
                    instructor.id,
                    startTime
                  )
                }
                onKeyDown={(event) =>
                  handleSlotKeyDown(
                    event,
                    index
                  )
                }
                className={`group grid min-w-0 place-items-center border-r transition-colors duration-150 ${
                  (index + 1) % 4 === 0
                    ? "border-[#DDE0E5]"
                    : "border-dashed border-[#ECEEF1]"
                } ${
                  occupied
                    ? "cursor-default"
                    : "cursor-pointer hover:bg-[#FFB800]/10 focus-visible:bg-[#FFB800]/10 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#FFB800]"
                }`}
              >

                {!occupied && (
                  <Plus
                    size={15}
                    className="text-[#9A7000] opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
                  />
                )}

              </button>
            );
          })}

        </div>

        {/* LESSON BLOCKS */}

        {rowLessons.map((lesson) => (

          <LessonBlock
            key={lesson.id}
            lesson={lesson}
            learner={learners.find(
              (item) =>
                item.id === lesson.learnerId
            )}
            vehicle={vehicles.find(
              (item) =>
                item.id === lesson.vehicleId
            )}
            onClick={() =>
              onLessonClick(lesson)
            }
          />

        ))}

      </div>

    </div>
  );
}

// =====================================
// TIMETABLE BOARD
// =====================================

function TimetableBoard({
  instructors,
  data,
  date,
  revision,
  onBook,
  onLessonClick,
}) {
  const boardRef = useRef(null);

  const reduceMotion = useReducedMotion();

  // =====================================
  // GSAP LESSON BLOCK ENTRY
  // =====================================

  useLayoutEffect(() => {
    if (reduceMotion || !boardRef.current) {
      return;
    }

    const context = gsap.context(() => {

      gsap.fromTo(
        "[data-lesson-block]",
        {
          opacity: 0,
          y: 7,
        },
        {
          opacity: 1,
          y: 0,
          duration: 0.21,
          stagger: {
            amount: 0.07,
          },
          ease: "power2.out",
          clearProps: "transform,opacity",
        }
      );

    }, boardRef);

    return () => context.revert();

  }, [
    date,
    revision,
    reduceMotion,
    instructors,
  ]);

  return (
    <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">

      {/* BOARD TOP BAR */}

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] px-5 py-4">

        <div>

          <h2 className="font-heading text-base font-bold">

            Daily schedule

          </h2>

          <p className="mt-1 text-xs text-[#6B7280]">

            {instructors.length} instructors · 6 AM–8 PM

          </p>

        </div>

        <StatusLegend />

      </div>

      {/* SCROLLABLE TIMETABLE */}

      <div
        className="max-h-[65vh] min-h-[220px] overflow-auto"
        aria-label="Daily lesson schedule"
        tabIndex={0}
      >

        <div
          ref={boardRef}
          style={{
            minWidth:
              INSTRUCTOR_WIDTH + BOARD_WIDTH,
          }}
        >

          {/* STICKY TIME HEADER */}

          <div className="sticky top-0 z-40 flex h-14 border-b border-[#E5E7EB] bg-[#F8F9FB]">

            {/* INSTRUCTOR HEADER */}

            <div
              className="sticky left-0 z-50 flex shrink-0 items-center gap-2 border-r border-[#E5E7EB] bg-[#F8F9FB] px-4 text-xs font-semibold text-[#525866]"
              style={{
                width: INSTRUCTOR_WIDTH,
              }}
            >

              <UsersRound size={16} />

              Instructors

            </div>

            {/* TIME MARKERS */}

            <div
              className="flex shrink-0"
              style={{
                width: BOARD_WIDTH,
              }}
            >

              {hours.map((hour) => (

                <div
                  key={hour}
                  className="relative flex items-center border-r border-[#DDE0E5] px-3 text-xs font-semibold text-[#6B7280]"
                  style={{
                    width: SLOT_WIDTH * 4,
                  }}
                >

                  {formatHour(hour)}

                  {hour === 19 && (
                    <span className="absolute right-3 text-[10px]">

                      8 PM

                    </span>
                  )}

                </div>

              ))}

            </div>

          </div>

          {/* INSTRUCTOR ROWS */}

          {instructors.map((instructor) => (

            <InstructorRow
              key={instructor.id}
              instructor={instructor}
              lessons={data.lessons}
              learners={data.learners}
              vehicles={data.vehicles}
              onBook={onBook}
              onLessonClick={onLessonClick}
            />

          ))}

          {instructors.length === 0 && (
            <div className="sticky left-0 max-w-[400px] p-10 text-center text-sm text-[#6B7280]">

              No instructors match your search.

            </div>
          )}

        </div>

      </div>

      {/* GRID INSTRUCTIONS */}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] px-5 py-3 text-xs text-[#6B7280]">

        <span>

          Click an empty slot to schedule a lesson.

        </span>

        <span>

          Scroll horizontally to view all hours.

        </span>

      </div>

    </section>
  );
}

// =====================================
// MAIN TIMETABLE PAGE
// =====================================

export default function Timetable() {
  const reduceMotion = useReducedMotion();

  const [date, setDate] = useState(TODAY);

  const [search, setSearch] = useState("");

  const [revision, setRevision] =
    useState(0);

  const [bookingDraft, setBookingDraft] =
    useState(null);

  const [selectedLesson, setSelectedLesson] =
    useState(null);

  const [successMessage, setSuccessMessage] =
    useState("");

  // =====================================
  // FETCH EXISTING MOCK DATA
  // =====================================

  const data = useMemo(
    () => getTimetable(date),
    [date, revision]
  );

  // =====================================
  // FILTER INSTRUCTORS
  // =====================================

  const filteredInstructors = useMemo(() => {
    const query = search
      .trim()
      .toLowerCase();

    if (!query) {
      return data.instructors;
    }

    return data.instructors.filter(
      (instructor) =>
        instructor.name
          .toLowerCase()
          .includes(query) ||
        getShiftLabel(instructor)
          .toLowerCase()
          .includes(query)
    );

  }, [data.instructors, search]);

  // =====================================
  // DAILY STATS
  // =====================================

  const completed = data.lessons.filter(
    (lesson) =>
      lesson.status === "completed"
  ).length;

  const inProgress = data.lessons.filter(
    (lesson) =>
      lesson.status === "in-progress"
  ).length;

  const scheduled = data.lessons.filter(
    (lesson) =>
      lesson.status === "scheduled"
  ).length;

  // =====================================
  // DATE NAVIGATION
  // =====================================

  function changeDate(nextDate) {
    if (!nextDate) return;

    setDate(nextDate);

    setSuccessMessage("");
  }

  function goToPreviousDay() {
    changeDate(dateOffset(-1, date));
  }

  function goToNextDay() {
    changeDate(dateOffset(1, date));
  }

  // =====================================
  // BOOKING HANDLERS
  // =====================================

  function openBooking(
    instructorId = "",
    startTime = "06:00"
  ) {
    setSuccessMessage("");

    setBookingDraft({
      learnerId: "",
      instructorId,
      vehicleId: "",
      date,
      startTime,
    });
  }

  function handleBookingSuccess(lesson) {
    const learner = data.learners.find(
      (item) =>
        item.id === lesson?.learnerId
    );

    setBookingDraft(null);

    // Re-read mock timetable so stored
    // bookings appear immediately.

    setRevision(
      (previous) => previous + 1
    );

    setSuccessMessage(
      learner
        ? `Lesson booked successfully for ${learner.name}.`
        : "Driving lesson booked successfully."
    );
  }

  // =====================================
  // PAGE UI
  // =====================================

  return (
    <div className="space-y-6">

      {/* PAGE HEADER */}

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

          <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">

            Lesson timetable

          </h1>

          <p className="mt-2 text-sm text-[#6B7280]">

            Schedule driving lessons and manage instructor availability.

          </p>

        </div>

        <Motion.button
          type="button"
          onClick={() => openBooking()}
          whileHover={
            reduceMotion
              ? undefined
              : {
                  y: -2,
                  boxShadow:
                    "0 8px 20px rgba(255,184,0,0.2)",
                }
          }
          whileTap={
            reduceMotion
              ? undefined
              : { scale: 0.98 }
          }
          transition={{
            duration: 0.18,
          }}
          className="flex items-center gap-2 rounded-xl bg-[#FFB800] px-5 py-3 text-sm font-bold text-[#16181D]"
        >

          <Plus size={19} />

          New booking

        </Motion.button>

      </Motion.div>

      {/* SUMMARY CARDS */}

      <section
        aria-label="Daily lesson statistics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >

        <SummaryCard
          label="Total lessons"
          value={data.lessons.length}
          icon={CalendarDays}
          index={0}
        />

        <SummaryCard
          label="Scheduled"
          value={scheduled}
          icon={Clock}
          index={1}
        />

        <SummaryCard
          label="In progress"
          value={inProgress}
          icon={CarFront}
          tone="amber"
          index={2}
        />

        <SummaryCard
          label="Completed"
          value={completed}
          icon={CircleCheck}
          tone="success"
          index={3}
        />

      </section>

      {/* SUCCESS MESSAGE */}

      <AnimatePresence initial={false}>

        {successMessage && (
          <Motion.div
            role="status"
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
            exit={{
              opacity: 0,
              y: -5,
            }}
            transition={{
              duration: 0.2,
            }}
            className="flex items-center justify-between gap-3 rounded-xl border border-[#1FA971]/20 bg-[#1FA971]/10 p-4 text-sm font-medium text-[#1FA971]"
          >

            <div className="flex items-center gap-3">

              <CircleCheck
                size={20}
                className="shrink-0"
              />

              {successMessage}

            </div>

            <button
              type="button"
              aria-label="Dismiss success message"
              onClick={() =>
                setSuccessMessage("")
              }
            >

              <X size={18} />

            </button>

          </Motion.div>
        )}

      </AnimatePresence>

      {/* DATE AND SEARCH TOOLBAR */}

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">

        {/* DATE NAVIGATION */}

        <div className="flex flex-wrap items-center gap-2">

          <Motion.button
            type="button"
            onClick={goToPreviousDay}
            aria-label="Previous day"
            whileTap={
              reduceMotion
                ? undefined
                : { scale: 0.9 }
            }
            transition={{
              duration: 0.15,
            }}
            className="grid h-10 w-10 place-items-center rounded-xl border border-[#E5E7EB] transition-colors hover:bg-[#F3F4F6]"
          >

            <ChevronLeft size={19} />

          </Motion.button>

          <div className="flex items-center gap-2 rounded-xl border border-[#E5E7EB] px-3">

            <CalendarDays
              size={16}
              className="text-[#6B7280]"
            />

            <input
              type="date"
              aria-label="Select timetable date"
              value={date}
              onChange={(event) =>
                changeDate(event.target.value)
              }
              className="h-10 bg-transparent text-sm font-semibold text-[#16181D] outline-none"
            />

          </div>

          <Motion.button
            type="button"
            onClick={goToNextDay}
            aria-label="Next day"
            whileTap={
              reduceMotion
                ? undefined
                : { scale: 0.9 }
            }
            transition={{
              duration: 0.15,
            }}
            className="grid h-10 w-10 place-items-center rounded-xl border border-[#E5E7EB] transition-colors hover:bg-[#F3F4F6]"
          >

            <ChevronRight size={19} />

          </Motion.button>

          <button
            type="button"
            onClick={() => changeDate(TODAY)}
            className={`h-10 rounded-xl border px-3 text-xs font-semibold transition-colors ${
              date === TODAY
                ? "border-[#FFB800]/30 bg-[#FFB800]/10 text-[#755500]"
                : "border-[#E5E7EB] hover:border-[#FFB800]"
            }`}
          >

            Today

          </button>

        </div>

        {/* INSTRUCTOR SEARCH */}

        <div className="group relative w-full sm:w-64">

          <Search
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] group-focus-within:text-[#16181D]"
          />

          <input
            type="search"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Search instructors..."
            aria-label="Search instructors"
            className="h-11 w-full rounded-xl border border-[#E5E7EB] pl-10 pr-3 text-sm outline-none transition-all duration-200 focus:border-[#FFB800] focus:ring-4 focus:ring-[#FFB800]/10"
          />

        </div>

      </section>

      {/* SELECTED DATE */}

      <Motion.p
        key={date}
        initial={
          reduceMotion
            ? false
            : {
                opacity: 0,
                x: -5,
              }
        }
        animate={{
          opacity: 1,
          x: 0,
        }}
        transition={{
          duration: 0.18,
        }}
        className="font-heading text-sm font-semibold text-[#525866]"
      >

        {formatDate(date)}

      </Motion.p>

      {/* TIMETABLE BOARD */}

      <TimetableBoard
        instructors={filteredInstructors}
        data={data}
        date={date}
        revision={revision}
        onBook={openBooking}
        onLessonClick={setSelectedLesson}
      />

      {/* BOOKING MODAL */}

      {bookingDraft && (
        <BookingModal
          draft={bookingDraft}
          data={data}
          onClose={() =>
            setBookingDraft(null)
          }
          onBooked={handleBookingSuccess}
        />
      )}

      {/* LESSON DETAILS MODAL */}

      {selectedLesson && (
        <LessonDetailsModal
          lesson={selectedLesson}
          data={data}
          onClose={() =>
            setSelectedLesson(null)
          }
        />
      )}

    </div>
  );
}