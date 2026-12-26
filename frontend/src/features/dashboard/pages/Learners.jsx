import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Link,
} from "react-router-dom";

import {
  motion as Motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import {
  Search,
  UsersRound,
  GraduationCap,
  CarFront,
  Wallet,
  MapPin,
  ContactRound,
  CalendarDays,
  Clock,
  CircleCheck,
  CircleAlert,
  ChevronRight,
  ArrowUpRight,
  X,
  Gauge,
  UserRound,
  BookOpen,
} from "lucide-react";

import {
  getLearnerDirectory,
} from "../services/api.js";

// =====================================
// CONSTANTS
// =====================================

const gears = [1, 2, 3, 4, 5];

const licenceStages = {
  documents: "Document collection",
  "learner-licence": "Learner licence issued",
  "waiting-30-days": "Waiting 30 days",
  "test-booked": "Driving test booked",
  passed: "Driving test passed",
};

const skillsList = [
  {
    key: "steering",
    label: "Steering control",
  },
  {
    key: "reverseParking",
    label: "Reverse parking",
  },
  {
    key: "hillStart",
    label: "Hill start",
  },
];

// =====================================
// HELPER FUNCTIONS
// =====================================

function formatCurrency(value) {
  return `Rs ${new Intl.NumberFormat(
    "en-IN"
  ).format(Number(value) || 0)}`;
}

function formatDate(date) {
  if (!date) return "Not available";

  const parsed = new Date(
    `${date}T00:00:00Z`
  );

  if (Number.isNaN(parsed.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat(
    "en-IN",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }
  ).format(parsed);
}

function formatTime(time) {
  if (!time) return "Not available";

  const [hour, minute] =
    time.split(":").map(Number);

  return `${hour % 12 || 12}:${String(
    minute
  ).padStart(2, "0")} ${
    hour >= 12 ? "PM" : "AM"
  }`;
}

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();
}

function clampPercentage(value) {
  return Math.max(
    0,
    Math.min(100, Number(value) || 0)
  );
}

function getLocation(learner) {
  return (
    learner.location ||
    learner.area ||
    "Pune"
  );
}

function isLicenceAlert(learner) {
  return (
    learner.licenceDaysLeft !== null &&
    learner.licenceDaysLeft !== undefined &&
    learner.licenceDaysLeft <= 15
  );
}

// =====================================
// PAYMENT STATUS
// =====================================

function PaymentBadge({ status }) {
  const styles = {
    paid:
      "bg-[#1FA971]/10 text-[#1FA971]",

    partial:
      "bg-[#FFB800]/15 text-[#755500]",

    pending:
      "bg-[#E5484D]/10 text-[#E5484D]",
  };

  const labels = {
    paid: "Paid",
    partial: "Partial payment",
    pending: "Payment pending",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold ${
        styles[status] ||
        "bg-[#F3F4F6] text-[#6B7280]"
      }`}
    >

      {status === "paid" && (
        <CircleCheck size={12} />
      )}

      {labels[status] ||
        "Not recorded"}

    </span>
  );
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
          : { opacity: 0, y: 10 }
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
                "0 10px 24px rgba(22,24,29,0.06)",
            }
      }
      transition={{
        duration: 0.2,
        delay: reduceMotion
          ? 0
          : index * 0.02,
      }}
      className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
    >

      <div>

        <p className="text-sm text-[#6B7280]">

          {label}

        </p>

        <p className="mt-2 font-heading text-3xl font-bold tabular-nums">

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
// REUSABLE ANIMATED PROGRESS BAR
// =====================================

function ProgressBar({
  value,
  label,
  color = "#FFB800",
  height = "h-2",
}) {
  const reduceMotion = useReducedMotion();

  const percentage =
    clampPercentage(value);

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percentage}
      className={`${height} overflow-hidden rounded-full bg-[#EDEFF2]`}
    >

      <Motion.div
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
            : 0.25,

          ease: [0.22, 1, 0.36, 1],
        }}
        className="h-full rounded-full"
        style={{
          backgroundColor: color,
        }}
      />

    </div>
  );
}

// =====================================
// ANIMATED GEAR PROGRESSION
// =====================================

function GearProgress({ learner }) {
  const reduceMotion = useReducedMotion();

  const progress =
    clampPercentage(learner.progress);

  const currentGear = Math.max(
    0,
    Math.min(
      5,
      Number(
        learner.gear ??
        Math.ceil(progress / 20)
      ) || 0
    )
  );

  const completed = progress === 100;

  const gearTrackWidth =
    Math.max(0, currentGear - 1) * 25;

  return (
    <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5">

      {/* HEADER */}

      <div className="flex items-center justify-between gap-3">

        <div>

          <h3 className="font-heading text-base font-bold">

            Driving progression

          </h3>

          <p className="mt-1 text-xs text-[#6B7280]">

            {learner.completedLessons} of{" "}
            {learner.totalLessons} lessons completed

          </p>

        </div>

        <Gauge
          size={23}
          className={
            completed
              ? "text-[#1FA971]"
              : "text-[#9A7000]"
          }
        />

      </div>

      {/* GEARS */}

      <div className="relative my-7">

        {/* CONNECTING TRACK */}

        <div className="absolute left-[10%] right-[10%] top-5 h-1 rounded-full bg-[#E5E7EB]">

          <Motion.div
            initial={
              reduceMotion
                ? false
                : { width: "0%" }
            }
            animate={{
              width: `${gearTrackWidth}%`,
            }}
            transition={{
              duration: reduceMotion
                ? 0
                : 0.25,
            }}
            className={`h-full rounded-full ${
              completed
                ? "bg-[#1FA971]"
                : "bg-[#FFB800]"
            }`}
          />

        </div>

        <div
          className="relative grid grid-cols-5"
          aria-label={`Gear ${currentGear} of 5`}
        >

          {gears.map((gear) => {

            const isActive =
              currentGear === gear;

            const isReached =
              gear < currentGear ||
              completed;

            return (
              <div
                key={gear}
                className="flex flex-col items-center gap-3"
              >

                <Motion.div
                  initial={
                    reduceMotion
                      ? false
                      : { scale: 0.85 }
                  }
                  animate={{ scale: 1 }}
                  transition={{
                    duration: reduceMotion
                      ? 0
                      : 0.2,
                  }}
                  className={`grid h-10 w-10 place-items-center rounded-full border font-heading text-sm font-bold ${
                    isActive && !completed
                      ? "border-[#FFB800] bg-[#FFB800] text-[#16181D] ring-[5px] ring-[#FFB800]/15"
                      : isReached
                        ? "border-[#16181D] bg-[#16181D] text-white"
                        : "border-[#E5E7EB] bg-[#F3F4F6] text-[#9CA3AF]"
                  } ${
                    completed && isActive
                      ? "border-[#1FA971] bg-[#1FA971] text-white"
                      : ""
                  }`}
                >

                  {gear}

                </Motion.div>

                <span className={`text-[10px] font-medium ${
                  isActive
                    ? "text-[#16181D]"
                    : "text-[#9CA3AF]"
                }`}>

                  Gear {gear}

                </span>

              </div>
            );
          })}

        </div>

      </div>

      {/* EXACT LESSON PROGRESS */}

      <div className="flex items-center justify-between text-sm">

        <span className="text-[#6B7280]">

          Course completion

        </span>

        <span className="font-bold">

          {progress}%

        </span>

      </div>

      <div className="mt-3">

        <ProgressBar
          label="Course completion"
          value={progress}
          color={
            completed
              ? "#1FA971"
              : "#FFB800"
          }
        />

      </div>

      <p className="mt-3 text-xs font-medium text-[#6B7280]">

        {completed
          ? "Training completed"
          : currentGear === 0
            ? "Training not started"
            : `${learner.remainingLessons} lessons remaining`}

      </p>

    </section>
  );
}

// =====================================
// ANIMATED SKILL RATING
// =====================================

function SkillRating({
  label,
  value,
  applicable = true,
}) {
  const reduceMotion = useReducedMotion();

  const rating = Math.max(
    0,
    Math.min(5, Number(value) || 0)
  );

  return (
    <div>

      <div className="mb-2.5 flex items-center justify-between gap-3">

        <span className="text-sm font-medium text-[#525866]">

          {label}

        </span>

        <span className="text-xs font-semibold">

          {applicable
            ? `${rating}/5`
            : "N/A"}

        </span>

      </div>

      {applicable ? (
        <div
          className="grid grid-cols-5 gap-1.5"
          role="img"
          aria-label={`${label}: ${rating} out of 5`}
        >

          {gears.map((segment) => (

            <div
              key={segment}
              className="h-2 overflow-hidden rounded-full bg-[#ECEEF1]"
            >

              <Motion.div
                initial={
                  reduceMotion
                    ? false
                    : { scaleX: 0 }
                }
                animate={{
                  scaleX:
                    segment <= rating
                      ? 1
                      : 0,
                }}
                transition={{
                  duration: reduceMotion
                    ? 0
                    : 0.18,

                  delay: reduceMotion
                    ? 0
                    : segment * 0.018,
                }}
                className={`h-full origin-left rounded-full ${
                  rating === 5
                    ? "bg-[#1FA971]"
                    : "bg-[#FFB800]"
                }`}
              />

            </div>

          ))}

        </div>
      ) : (
        <p className="text-xs text-[#9CA3AF]">

          Not applicable for this vehicle

        </p>
      )}

    </div>
  );
}

// =====================================
// SKILLS PANEL
// =====================================

function SkillsPanel({ learner }) {
  return (
    <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5">

      <div className="flex items-center justify-between">

        <h3 className="font-heading text-base font-bold">

          Skill assessment

        </h3>

        <CarFront
          size={20}
          className="text-[#6B7280]"
        />

      </div>

      <div className="mt-6 space-y-6">

        {skillsList.map((skill) => (

          <SkillRating
            key={skill.key}
            label={skill.label}
            value={
              learner.skills?.[skill.key]
            }
            applicable={
              learner.vehicleType !== "scooter" ||
              skill.key === "steering"
            }
          />

        ))}

      </div>

    </section>
  );
}

// =====================================
// PAYMENT PANEL
// =====================================

function PaymentPanel({ learner }) {
  const paidPercentage =
    learner.totalFee > 0
      ? (
          learner.paidAmount /
          learner.totalFee
        ) * 100
      : 0;

  return (
    <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5">

      <div className="flex flex-wrap items-center justify-between gap-3">

        <h3 className="font-heading text-base font-bold">

          Payment status

        </h3>

        <PaymentBadge
          status={learner.paymentStatus}
        />

      </div>

      <div className="mt-5">

        <p className="text-xs text-[#6B7280]">

          Total course fee

        </p>

        <p className="mt-1 font-heading text-2xl font-bold">

          {formatCurrency(learner.totalFee)}

        </p>

      </div>

      <div className="mt-5">

        <ProgressBar
          label="Fees paid"
          value={paidPercentage}
          color="#1FA971"
        />

      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">

        <div className="rounded-xl bg-[#1FA971]/5 p-3">

          <p className="text-xs text-[#6B7280]">

            Amount paid

          </p>

          <p className="mt-1 text-sm font-bold text-[#1FA971]">

            {formatCurrency(
              learner.paidAmount
            )}

          </p>

        </div>

        <div className="rounded-xl bg-[#F8F9FB] p-3">

          <p className="text-xs text-[#6B7280]">

            Outstanding

          </p>

          <p className={`mt-1 text-sm font-bold ${
            learner.pendingAmount > 0
              ? "text-[#E5484D]"
              : "text-[#16181D]"
          }`}>

            {formatCurrency(
              learner.pendingAmount
            )}

          </p>

        </div>

      </div>

    </section>
  );
}

// =====================================
// LICENCE PANEL
// =====================================

function LicencePanel({ learner }) {
  const licence = learner.licence;

  const daysLeft =
    learner.licenceDaysLeft;

  const alert = isLicenceAlert(
    learner
  );

  return (
    <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5">

      <div className="flex items-center justify-between">

        <h3 className="font-heading text-base font-bold">

          Licence status

        </h3>

        <ContactRound
          size={20}
          className="text-[#6B7280]"
        />

      </div>

      {!licence ? (
        <p className="mt-5 text-sm text-[#6B7280]">

          No licence record available.

        </p>
      ) : (
        <div className="mt-5">

          <div
            className={`rounded-xl p-4 ${
              licence.stage === "passed"
                ? "bg-[#1FA971]/10 text-[#1FA971]"
                : alert
                  ? "bg-[#E5484D]/5 text-[#E5484D]"
                  : "bg-[#F3F4F6] text-[#16181D]"
            }`}
          >

            <div className="flex items-center gap-2">

              {licence.stage === "passed"
                ? <CircleCheck size={19} />
                : alert
                  ? <CircleAlert size={19} />
                  : <ContactRound size={19} />}

              <span className="text-sm font-semibold">

                {licenceStages[licence.stage] ||
                  licence.stage}

              </span>

            </div>

            {daysLeft !== null &&
              daysLeft !== undefined && (

                <p className="mt-3 text-sm font-medium">

                  {daysLeft < 0
                    ? `Expired ${Math.abs(daysLeft)} days ago`
                    : daysLeft === 0
                      ? "Expires today"
                      : `${daysLeft} days remaining`}

                </p>

              )}

          </div>

          <div className="mt-5 space-y-3 text-sm">

            {licence.stage !== "passed" && (
              <>

                <div className="flex items-center justify-between gap-3">

                  <span className="text-xs text-[#6B7280]">

                    Issued on

                  </span>

                  <span className="font-medium">

                    {formatDate(licence.issuedOn)}

                  </span>

                </div>

                <div className="flex items-center justify-between gap-3">

                  <span className="text-xs text-[#6B7280]">

                    Expiry date

                  </span>

                  <span className={`font-medium ${
                    alert ? "text-[#E5484D]" : ""
                  }`}>

                    {formatDate(licence.expiresOn)}

                  </span>

                </div>

              </>
            )}

            {licence.testDate && (
              <div className="flex items-center justify-between gap-3">

                <span className="text-xs text-[#6B7280]">

                  Test date

                </span>

                <span className="font-medium">

                  {formatDate(licence.testDate)}

                </span>

              </div>
            )}

          </div>

        </div>
      )}

      <Link
        to="/licence"
        className="mt-5 inline-flex items-center gap-2 text-xs font-semibold hover:underline"
      >

        Open licence tracker

        <ChevronRight size={15} />

      </Link>

    </section>
  );
}

// =====================================
// LEARNER PROFILE MODAL
// =====================================

function LearnerProfile({
  learner,
  onClose,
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
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-4xl overflow-y-auto rounded-3xl border-none bg-transparent p-0 shadow-2xl backdrop:bg-[#16181D]/50 backdrop:backdrop-blur-sm"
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
          duration: 0.24,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="rounded-3xl bg-[#F6F7F9] text-[#16181D]"
      >

        {/* PROFILE HEADER */}

        <header className="flex items-start justify-between gap-3 rounded-t-3xl border-b border-[#E5E7EB] bg-white p-5 sm:p-7">

          <div className="flex items-center gap-4">

            <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-[#16181D] font-heading text-xl font-bold text-[#FFB800]">

              {getInitials(learner.name)}

            </div>

            <div>

              <h2
                id={titleId}
                className="font-heading text-xl font-bold sm:text-2xl"
              >

                {learner.name}

              </h2>

              <p className="mt-1 text-sm text-[#6B7280]">

                {learner.courseName}

              </p>

              <p className="mt-2 flex items-center gap-1.5 text-xs text-[#6B7280]">

                <MapPin size={13} />

                {getLocation(learner)}

              </p>

            </div>

          </div>

          <Motion.button
            type="button"
            onClick={onClose}
            aria-label="Close learner profile"
            whileTap={
              reduceMotion
                ? undefined
                : { scale: 0.9 }
            }
            transition={{
              duration: 0.15,
            }}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#F3F4F6] text-[#6B7280] hover:bg-[#E5E7EB]"
          >

            <X size={19} />

          </Motion.button>

        </header>

        {/* PROFILE CONTENT */}

        <div className="space-y-5 p-5 sm:p-7">

          {/* LEARNER INFORMATION */}

          <section className="grid grid-cols-2 gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:grid-cols-4">

            <div>

              <div className="flex items-center gap-2 text-xs text-[#6B7280]">

                <UserRound size={15} />

                Instructor

              </div>

              <p className="mt-2 text-sm font-semibold">

                {learner.instructorName}

              </p>

            </div>

            <div>

              <div className="flex items-center gap-2 text-xs text-[#6B7280]">

                <CarFront size={15} />

                Vehicle

              </div>

              <p className="mt-2 text-sm font-semibold">

                {learner.vehicleName}

              </p>

            </div>

            <div>

              <div className="flex items-center gap-2 text-xs text-[#6B7280]">

                <CalendarDays size={15} />

                Joined on

              </div>

              <p className="mt-2 text-sm font-semibold">

                {formatDate(learner.joinedOn)}

              </p>

            </div>

            <div>

              <div className="flex items-center gap-2 text-xs text-[#6B7280]">

                <MapPin size={15} />

                Pickup

              </div>

              <p className="mt-2 text-sm font-semibold">

                {learner.pickupRequired === true
                  ? "Required"
                  : learner.pickupRequired === false
                    ? "Not required"
                    : "Not recorded"}

              </p>

            </div>

          </section>

          {/* PROGRESS AND SKILLS */}

          <div className="grid gap-5 md:grid-cols-2">

            <GearProgress
              learner={learner}
            />

            <SkillsPanel
              learner={learner}
            />

          </div>

          {/* PAYMENT AND LICENCE */}

          <div className="grid gap-5 md:grid-cols-2">

            <PaymentPanel
              learner={learner}
            />

            <LicencePanel
              learner={learner}
            />

          </div>

          {/* UPCOMING LESSON */}

          <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5">

            <div className="flex flex-wrap items-center justify-between gap-4">

              <div>

                <h3 className="font-heading text-base font-bold">

                  Upcoming lesson

                </h3>

                {learner.nextLesson ? (
                  <>

                    <p className="mt-2 flex items-center gap-2 text-sm font-medium">

                      <CalendarDays
                        size={16}
                      />

                      {formatDate(
                        learner.nextLesson.date
                      )}

                    </p>

                    <p className="mt-2 flex items-center gap-2 text-sm text-[#6B7280]">

                      <Clock size={15} />

                      {formatTime(
                        learner.nextLesson.startTime
                      )}

                      {" – "}

                      {formatTime(
                        learner.nextLesson.endTime
                      )}

                    </p>

                    <p className="mt-2 text-xs text-[#6B7280]">

                      {learner.nextLesson.instructorName}

                      {" · "}

                      {learner.nextLesson.vehicleName}

                    </p>

                  </>
                ) : (
                  <p className="mt-2 text-sm text-[#6B7280]">

                    No upcoming lesson scheduled.

                  </p>
                )}

              </div>

              <Link
                to="/timetable"
                className="inline-flex items-center gap-2 rounded-xl bg-[#FFB800] px-4 py-3 text-sm font-semibold"
              >

                Open timetable

                <ArrowUpRight size={16} />

              </Link>

            </div>

          </section>

        </div>

      </Motion.div>

    </dialog>
  );
}

// =====================================
// ANIMATED LEARNER CARD
// =====================================

function LearnerCard({
  learner,
  onClick,
  index,
}) {
  const reduceMotion = useReducedMotion();

  const progress =
    clampPercentage(learner.progress);

  const completed =
    progress === 100;

  const licenceAlert =
    isLicenceAlert(learner);

  return (
    <Motion.article
      layout={!reduceMotion}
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
      exit={{
        opacity: 0,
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
        duration: 0.2,
        delay: reduceMotion
          ? 0
          : (index % 4) * 0.02,
        ease: "easeOut",
      }}
      className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm"
    >

      <button
        type="button"
        onClick={onClick}
        aria-label={`View profile for ${learner.name}`}
        className="group relative block h-full w-full p-5 text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#FFB800]"
      >

        {/* CARD HEADER */}

        <div className="flex items-start gap-3">

          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#16181D] font-heading text-sm font-bold text-[#FFB800]">

            {getInitials(learner.name)}

          </div>

          <div className="min-w-0 flex-1">

            <h3 className="truncate font-heading text-sm font-bold">

              {learner.name}

            </h3>

            <p className="mt-1 flex items-center gap-1 text-xs text-[#6B7280]">

              <MapPin
                size={12}
                className="shrink-0"
              />

              <span className="truncate">

                {getLocation(learner)}

              </span>

            </p>

          </div>

          <ArrowUpRight
            size={17}
            className="shrink-0 text-[#9CA3AF] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transform-none"
          />

        </div>

        {/* COURSE */}

        <div className="mt-5 flex items-center justify-between gap-2">

          <span className="flex items-center gap-1.5 text-xs font-medium text-[#525866]">

            <BookOpen
              size={15}
              className="shrink-0"
            />

            {learner.courseName}

          </span>

          <span className={`shrink-0 rounded-md px-2 py-1 text-[10px] font-semibold ${
            completed
              ? "bg-[#1FA971]/10 text-[#1FA971]"
              : "bg-[#F3F4F6] text-[#6B7280]"
          }`}>

            {completed
              ? "Completed"
              : "Training"}

          </span>

        </div>

        {/* PROGRESS */}

        <div className="mt-5 flex items-center justify-between gap-2">

          <span className="text-xs text-[#6B7280]">

            {learner.completedLessons}/
            {learner.totalLessons} lessons

          </span>

          <span className="text-sm font-bold">

            {progress}%

          </span>

        </div>

        <div className="mt-2">

          <ProgressBar
            label={`${learner.name} course progress`}
            value={progress}
            color={
              completed
                ? "#1FA971"
                : "#FFB800"
            }
          />

        </div>

        {/* GEAR INDICATOR */}

        <div className="mt-4 flex items-center gap-2">

          {gears.map((gear) => (

            <span
              key={gear}
              className={`grid h-6 w-6 place-items-center rounded-md text-[10px] font-bold ${
                completed
                  ? "bg-[#1FA971]/10 text-[#1FA971]"
                  : gear === learner.gear
                    ? "bg-[#FFB800] text-[#16181D]"
                    : gear < learner.gear
                      ? "bg-[#16181D] text-white"
                      : "bg-[#F3F4F6] text-[#9CA3AF]"
              }`}
            >

              {gear}

            </span>

          ))}

        </div>

        {/* CARD FOOTER */}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0F1F3] pt-4">

          <PaymentBadge
            status={learner.paymentStatus}
          />

          {licenceAlert && (
            <span className="flex items-center gap-1 text-[10px] font-semibold text-[#E5484D]">

              <CircleAlert size={13} />

              {learner.licenceDaysLeft < 0
                ? "Licence expired"
                : "Licence alert"}

            </span>
          )}

        </div>

        {/* HOVER ACCENT */}

        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[3px] origin-left scale-x-0 bg-[#FFB800] transition-transform duration-200 group-hover:scale-x-100 motion-reduce:transition-none"
        />

      </button>

    </Motion.article>
  );
}

// =====================================
// MAIN LEARNERS PAGE
// =====================================

export default function Learners() {
  const reduceMotion = useReducedMotion();

  const [search, setSearch] =
    useState("");

  const [courseFilter, setCourseFilter] =
    useState("all");

  const [statusFilter, setStatusFilter] =
    useState("all");

  const [
    selectedLearnerId,
    setSelectedLearnerId,
  ] = useState(null);

  // =====================================
  // EXISTING LEARNER API
  // =====================================

  const data = useMemo(
    () => getLearnerDirectory(),
    []
  );

  const learners = data.learners;

  const selectedLearner = learners.find(
    (learner) =>
      learner.id === selectedLearnerId
  );

  // =====================================
  // SUMMARY STATISTICS
  // =====================================

  const completedLearners =
    learners.filter(
      (learner) => learner.progress === 100
    ).length;

  const activeLearners =
    learners.filter(
      (learner) => learner.progress < 100
    ).length;

  const pendingPayments =
    learners.filter(
      (learner) => learner.pendingAmount > 0
    ).length;

  // =====================================
  // SEARCH AND FILTER
  // =====================================

  const filteredLearners = useMemo(() => {

    const query =
      search.trim().toLowerCase();

    return learners.filter((learner) => {

      const searchableText = [
        learner.id,
        learner.name,
        getLocation(learner),
        learner.courseName,
        learner.instructorName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !query ||
        searchableText.includes(query);

      const matchesCourse =
        courseFilter === "all" ||
        learner.courseId === courseFilter;

      let matchesStatus = true;

      if (statusFilter === "training") {
        matchesStatus =
          learner.progress < 100;
      }

      if (statusFilter === "completed") {
        matchesStatus =
          learner.progress === 100;
      }

      if (statusFilter === "payment-due") {
        matchesStatus =
          learner.pendingAmount > 0;
      }

      if (statusFilter === "licence-alert") {
        matchesStatus =
          isLicenceAlert(learner);
      }

      return (
        matchesSearch &&
        matchesCourse &&
        matchesStatus
      );

    });

  }, [
    learners,
    search,
    courseFilter,
    statusFilter,
  ]);

  // =====================================
  // RESET FILTERS
  // =====================================

  function clearFilters() {
    setSearch("");
    setCourseFilter("all");
    setStatusFilter("all");
  }

  // =====================================
  // PAGE CONTENT
  // =====================================

  return (
    <div className="space-y-6">

      {/* PAGE HEADING */}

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
        }}
      >

        <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">

          Learners

        </h1>

        <p className="mt-2 text-sm text-[#6B7280]">

          Track learner progress, driving skills, fees and licences.

        </p>

      </Motion.div>

      {/* SUMMARY CARDS */}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <SummaryCard
          label="Total learners"
          value={learners.length}
          icon={UsersRound}
          index={0}
        />

        <SummaryCard
          label="In training"
          value={activeLearners}
          icon={CarFront}
          index={1}
        />

        <SummaryCard
          label="Completed"
          value={completedLearners}
          icon={GraduationCap}
          tone="success"
          index={2}
        />

        <SummaryCard
          label="Payment due"
          value={pendingPayments}
          icon={Wallet}
          tone={
            pendingPayments > 0
              ? "warning"
              : "neutral"
          }
          index={3}
        />

      </section>

      {/* SEARCH AND FILTERS */}

      <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">

        {/* SEARCH */}

        <div className="group relative min-w-[200px] flex-1">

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
            placeholder="Search learners..."
            aria-label="Search learners"
            className="h-11 w-full rounded-xl border border-[#E5E7EB] pl-10 pr-3 text-sm outline-none transition-all duration-200 focus:border-[#FFB800] focus:ring-4 focus:ring-[#FFB800]/10"
          />

        </div>

        {/* COURSE FILTER */}

        <select
          value={courseFilter}
          aria-label="Filter by course"
          onChange={(event) =>
            setCourseFilter(event.target.value)
          }
          className="h-11 max-w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm outline-none focus:border-[#FFB800]"
        >

          <option value="all">

            All courses

          </option>

          {data.courses.map((course) => (

            <option
              key={course.id}
              value={course.id}
            >

              {course.name}

            </option>

          ))}

        </select>

        {/* STATUS FILTER */}

        <select
          value={statusFilter}
          aria-label="Filter by learner status"
          onChange={(event) =>
            setStatusFilter(event.target.value)
          }
          className="h-11 max-w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm outline-none focus:border-[#FFB800]"
        >

          <option value="all">

            All statuses

          </option>

          <option value="training">

            In training

          </option>

          <option value="completed">

            Completed

          </option>

          <option value="payment-due">

            Payment due

          </option>

          <option value="licence-alert">

            Licence alert

          </option>

        </select>

        {(search ||
          courseFilter !== "all" ||
          statusFilter !== "all") && (

          <button
            type="button"
            onClick={clearFilters}
            className="flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold text-[#6B7280] hover:text-[#16181D]"
          >

            <X size={14} />

            Clear filters

          </button>

        )}

      </section>

      {/* RESULT COUNT */}

      <div className="flex items-center justify-between gap-3">

        <p
          role="status"
          className="text-sm text-[#6B7280]"
        >

          Showing{" "}

          <span className="font-semibold text-[#16181D]">

            {filteredLearners.length}

          </span>

          {" "}of {learners.length} learners

        </p>

      </div>

      {/* ANIMATED LEARNER CARDS */}

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">

        <AnimatePresence>

          {filteredLearners.map(
            (learner, index) => (

              <LearnerCard
                key={learner.id}
                learner={learner}
                index={index}
                onClick={() =>
                  setSelectedLearnerId(
                    learner.id
                  )
                }
              />

            )
          )}

        </AnimatePresence>

      </div>

      {/* EMPTY SEARCH STATE */}

      {filteredLearners.length === 0 && (

        <Motion.div
          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: 8 }
          }
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration: 0.2,
          }}
          className="flex flex-col items-center rounded-2xl border border-[#E5E7EB] bg-white p-10 text-center"
        >

          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[#F3F4F6]">

            <Search
              size={24}
              className="text-[#9CA3AF]"
            />

          </div>

          <h3 className="mt-4 font-heading text-lg font-bold">

            No learners found

          </h3>

          <p className="mt-2 text-sm text-[#6B7280]">

            Try changing your search or filters.

          </p>

          <button
            type="button"
            onClick={clearFilters}
            className="mt-5 rounded-xl bg-[#FFB800] px-4 py-2.5 text-sm font-semibold"
          >

            Clear filters

          </button>

        </Motion.div>

      )}

      {/* LEARNER PROFILE MODAL */}

      {selectedLearner && (

        <LearnerProfile
          learner={selectedLearner}
          onClose={() =>
            setSelectedLearnerId(null)
          }
        />

      )}

    </div>
  );
}