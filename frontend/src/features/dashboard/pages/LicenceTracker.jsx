import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  motion as Motion,
  AnimatePresence,
  animate,
  useMotionValue,
  useTransform,
  useReducedMotion,
} from "motion/react";

import { useLottie } from "lottie-react";

import {
  Search,
  FileText,
  ContactRound,
  Clock,
  CalendarDays,
  ShieldCheck,
  CircleCheck,
  CircleAlert,
  ChevronRight,
  MapPin,
  X,
} from "lucide-react";

import {
  getLearnerDirectory,
  TODAY,
  dateOffset,
} from "../services/api.js";

import licencePassedAnimation from "../../../assets/animations/licence-passed.json";

// =====================================
// LICENCE STAGES
// =====================================

const STAGES = [
  {
    id: "documents",
    title: "Documents",
    description: "Document collection",
    icon: FileText,
  },
  {
    id: "learner-licence",
    title: "Learner Licence",
    description: "Learner licence issued",
    icon: ContactRound,
  },
  {
    id: "waiting-30-days",
    title: "Waiting 30 Days",
    description: "Waiting period before test",
    icon: Clock,
  },
  {
    id: "test-booked",
    title: "Test Booked",
    description: "Driving test scheduled",
    icon: CalendarDays,
  },
  {
    id: "passed",
    title: "Passed",
    description: "Driving test completed",
    icon: ShieldCheck,
  },
];

const smoothEase = [0.22, 1, 0.36, 1];

// =====================================
// HELPER FUNCTIONS
// =====================================

function formatDate(date) {
  if (!date) {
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
  ).format(
    new Date(`${date}T00:00:00Z`)
  );
}

function getInitials(name) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0])
    .join("");
}

// =====================================
// EXPIRY LOGIC
// Original 15-day warning threshold.
// =====================================

function needsAttention(learner) {
  return (
    learner.licenceDaysLeft !== null &&
    learner.licenceDaysLeft <= 15
  );
}

// =====================================
// WAITING PERIOD CALCULATION
// Original mock calculation retained.
// =====================================

function getWaitingPeriod(licence) {
  if (!licence?.issuedOn) {
    return null;
  }

  const eligibleDate = dateOffset(
    30,
    licence.issuedOn
  );

  const remainingDays = Math.max(
    0,
    Math.round(
      (
        Date.parse(
          `${eligibleDate}T00:00:00Z`
        ) -
        Date.parse(
          `${TODAY}T00:00:00Z`
        )
      ) / 86400000
    )
  );

  const completedDays = Math.max(
    0,
    Math.min(
      30,
      30 - remainingDays
    )
  );

  return {
    eligibleDate,
    remainingDays,
    completedDays,
    progress: Math.round(
      (completedDays / 30) * 100
    ),
  };
}

// =====================================
// ANIMATED NUMBER
// =====================================

function AnimatedNumber({ value }) {
  const reduceMotion = useReducedMotion();

  const count = useMotionValue(
    reduceMotion ? value : 0
  );

  const rounded = useTransform(
    count,
    (latest) => Math.round(latest)
  );

  useEffect(() => {

    if (reduceMotion) {
      count.set(value);
      return;
    }

    const controls = animate(
      count,
      value,
      {
        duration: 0.25,
        ease: "easeOut",
      }
    );

    return () => controls.stop();

  }, [count, value, reduceMotion]);

  return (
    <>

      <span className="sr-only">

        {value}

      </span>

      <Motion.span
        aria-hidden="true"
        className="tabular-nums"
      >

        {rounded}

      </Motion.span>

    </>
  );
}

// =====================================
// ANIMATED SUMMARY CARD
// =====================================

function StatCard({
  title,
  value,
  icon: Icon,
  tone = "neutral",
  index = 0,
}) {
  const reduceMotion = useReducedMotion();

  const iconStyle =
    tone === "warning"
      ? "bg-[#E5484D]/10 text-[#E5484D]"
      : tone === "success"
        ? "bg-[#1FA971]/10 text-[#1FA971]"
        : "bg-[#F3F4F6] text-[#16181D]";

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
                "0 10px 26px rgba(22,24,29,0.07)",
            }
      }
      transition={{
        duration: 0.2,
        delay: reduceMotion
          ? 0
          : index * 0.02,
        ease: smoothEase,
      }}
      className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
    >

      <div>

        <p className="text-sm text-[#6B7280]">

          {title}

        </p>

        <p className="mt-2 font-heading text-3xl font-bold text-[#16181D]">

          <AnimatedNumber value={value} />

        </p>

      </div>

      <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${iconStyle}`}>

        <Icon
          size={21}
          strokeWidth={1.8}
        />

      </div>

    </Motion.article>
  );
}

// =====================================
// LICENCE EXPIRY BADGE
// =====================================

function ExpiryBadge({ daysLeft }) {
  const reduceMotion = useReducedMotion();

  if (daysLeft === null) {
    return null;
  }

  const warning = daysLeft <= 15;

  let message = `${daysLeft} days left`;

  if (daysLeft < 0) {
    message =
      `Expired ${Math.abs(daysLeft)} day(s) ago`;

  } else if (daysLeft === 0) {
    message = "Expires today";
  }

  return (
    <Motion.span
      initial={
        reduceMotion || !warning
          ? false
          : {
              opacity: 0,
              scale: 0.94,
            }
      }
      animate={{
        opacity: 1,
        scale: 1,
      }}
      transition={{
        duration: 0.18,
      }}
      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium ${
        warning
          ? "bg-[#E5484D]/10 text-[#E5484D]"
          : "bg-[#F3F4F6] text-[#6B7280]"
      }`}
    >

      {warning ? (
        <CircleAlert size={14} />
      ) : (
        <Clock size={14} />
      )}

      {message}

    </Motion.span>
  );
}

// =====================================
// ANIMATED WAITING PERIOD
// =====================================

function WaitingPeriod({
  licence,
  compact = false,
}) {
  const reduceMotion = useReducedMotion();

  const waiting =
    getWaitingPeriod(licence);

  if (!waiting) {
    return null;
  }

  return (
    <div
      className={
        compact
          ? "mt-4 space-y-2"
          : "rounded-2xl border border-[#E5E7EB] bg-[#F8F9FB] p-5"
      }
    >

      <div className="flex items-center justify-between gap-2 text-xs">

        <span className="text-[#6B7280]">

          Waiting period

        </span>

        <span className="font-bold text-[#16181D]">

          {waiting.completedDays}/30 days

        </span>

      </div>

      {/* ANIMATED PROGRESS */}

      <div
        role="progressbar"
        aria-label="30-day waiting period progress"
        aria-valuemin={0}
        aria-valuemax={30}
        aria-valuenow={
          waiting.completedDays
        }
        className="mt-3 h-2 overflow-hidden rounded-full bg-[#E5E7EB]"
      >

        <Motion.div
          initial={
            reduceMotion
              ? false
              : { width: "0%" }
          }
          animate={{
            width: `${waiting.progress}%`,
          }}
          transition={{
            duration: reduceMotion
              ? 0
              : 0.26,

            ease: smoothEase,
          }}
          className={`h-full rounded-full ${
            waiting.remainingDays === 0
              ? "bg-[#1FA971]"
              : "bg-[#FFB800]"
          }`}
        />

      </div>

      <p className={`mt-2 text-xs ${
        waiting.remainingDays === 0
          ? "font-medium text-[#1FA971]"
          : "text-[#6B7280]"
      }`}>

        {waiting.remainingDays > 0
          ? `${waiting.remainingDays} days remaining`
          : "Waiting period completed"}

      </p>

      {!compact && (

        <div className="mt-4 flex items-center gap-2 border-t border-[#E5E7EB] pt-3 text-xs text-[#525866]">

          <CalendarDays size={15} />

          <span>

            Demo eligibility date:{" "}

            <strong>

              {formatDate(
                waiting.eligibleDate
              )}

            </strong>

          </span>

        </div>

      )}

    </div>
  );
}

// =====================================
// ANIMATED LICENCE RECORD CARD
// =====================================

function LicenceCard({
  learner,
  onSelect,
  index = 0,
}) {
  const licence = learner.licence;

  const attention =
    needsAttention(learner);

  const passed =
    licence.stage === "passed";

  const reduceMotion = useReducedMotion();

  return (
    <Motion.div
      layout={!reduceMotion}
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
      exit={{
        opacity: 0,
        scale: 0.98,
      }}
      transition={{
        duration: 0.2,
        delay: reduceMotion
          ? 0
          : (index % 4) * 0.02,
        ease: smoothEase,
      }}
    >

      <Motion.button
        type="button"
        onClick={() =>
          onSelect(learner.id)
        }
        aria-label={`View licence record for ${learner.name}`}
        whileHover={
          reduceMotion
            ? undefined
            : {
                y: -3,
                boxShadow:
                  "0 8px 20px rgba(22,24,29,0.08)",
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
        className={`group relative w-full overflow-hidden rounded-xl border bg-white p-4 text-left shadow-sm focus-visible:outline-2 focus-visible:outline-[#FFB800] ${
          attention
            ? "border-[#E5484D]/35"
            : passed
              ? "border-[#1FA971]/25"
              : "border-[#E5E7EB]"
        }`}
      >

        {/* EXPIRY OR SUCCESS ACCENT */}

        {(attention || passed) && (

          <div
            aria-hidden="true"
            className={`absolute bottom-3 left-0 top-3 w-[3px] rounded-r-full ${
              attention
                ? "bg-[#E5484D]"
                : "bg-[#1FA971]"
            }`}
          />

        )}

        {/* LEARNER INFORMATION */}

        <div className="flex items-start gap-2.5">

          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#16181D] font-heading text-xs font-bold text-[#FFB800]">

            {getInitials(learner.name)}

          </div>

          <div className="min-w-0 flex-1">

            <p className="text-sm font-semibold leading-snug text-[#16181D]">

              {learner.name}

            </p>

            <p className="mt-1 text-[11px] leading-4 text-[#6B7280]">

              {learner.id} · {learner.location}

            </p>

          </div>

          <ChevronRight
            size={16}
            className="mt-1 shrink-0 text-[#9CA3AF] transition-transform duration-150 group-hover:translate-x-1 motion-reduce:transform-none"
          />

        </div>

        {/* COURSE */}

        <p className="mt-4 text-xs font-medium text-[#525866]">

          {learner.courseName}

        </p>

        {/* WAITING PERIOD */}

        {licence.stage === "waiting-30-days" && (

          <WaitingPeriod
            licence={licence}
            compact
          />

        )}

        {/* TEST DATE */}

        {licence.stage === "test-booked" && (

          <div className="mt-3 flex items-center gap-2 rounded-lg bg-[#F8F9FB] p-2.5 text-xs text-[#6B7280]">

            <CalendarDays
              size={15}
              className="shrink-0"
            />

            <span>

              Test: {formatDate(licence.testDate)}

            </span>

          </div>

        )}

        {/* DOCUMENT COLLECTION */}

        {licence.stage === "documents" && (

          <p className="mt-3 text-xs text-[#6B7280]">

            Document collection pending

          </p>

        )}

        {/* PASSED OR EXPIRY STATUS */}

        {passed ? (

          <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-[#1FA971]">

            <CircleCheck size={16} />

            Driving test passed

          </div>

        ) : (

          learner.licenceDaysLeft !== null && (

            <div className="mt-4">

              <ExpiryBadge
                daysLeft={
                  learner.licenceDaysLeft
                }
              />

            </div>

          )

        )}

      </Motion.button>

    </Motion.div>
  );
}

// =====================================
// ANIMATED PIPELINE COLUMN
// =====================================

function StageColumn({
  stage,
  records,
  onSelect,
  index,
}) {
  const Icon = stage.icon;

  const passed =
    stage.id === "passed";

  const reduceMotion = useReducedMotion();

  return (
    <Motion.section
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
      transition={{
        duration: 0.2,
        delay: reduceMotion
          ? 0
          : index * 0.02,
        ease: smoothEase,
      }}
      className="min-w-0 rounded-2xl border border-[#E5E7EB] bg-[#EFF1F4] p-3"
    >

      {/* STAGE HEADER */}

      <div className="mb-4 flex items-start gap-2.5 px-1 pt-1">

        <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
          passed
            ? "bg-[#1FA971]/10 text-[#1FA971]"
            : "bg-white text-[#16181D]"
        }`}>

          <Icon
            size={18}
            strokeWidth={1.8}
          />

        </div>

        <div className="min-w-0 flex-1">

          <h2 className="font-heading text-xs font-bold leading-snug text-[#16181D] sm:text-sm">

            {stage.title}

          </h2>

          <p className="mt-1 text-[10px] leading-relaxed text-[#6B7280]">

            {stage.description}

          </p>

        </div>

        <span className="rounded-lg border border-[#E5E7EB] bg-white px-2 py-1 text-xs font-bold">

          {records.length}

        </span>

      </div>

      {/* STAGE ACCENT */}

      <div className="mb-4 h-[3px] overflow-hidden rounded-full bg-[#E0E3E7]">

        <Motion.div
          initial={
            reduceMotion
              ? false
              : { scaleX: 0 }
          }
          animate={{ scaleX: 1 }}
          transition={{
            duration: 0.23,
            ease: smoothEase,
          }}
          className={`h-full origin-left ${
            passed
              ? "bg-[#1FA971]"
              : stage.id === "test-booked"
                ? "bg-[#FFB800]"
                : "bg-[#C9CDD3]"
          }`}
        />

      </div>

      {/* LEARNER CARDS */}

      <div className="space-y-3">

        <AnimatePresence>

          {records.map(
            (learner, recordIndex) => (

              <LicenceCard
                key={learner.id}
                learner={learner}
                onSelect={onSelect}
                index={recordIndex}
              />

            )
          )}

        </AnimatePresence>

        {records.length === 0 && (

          <div className="rounded-xl border border-dashed border-[#D5D9DF] px-3 py-8 text-center text-xs text-[#9CA3AF]">

            No matching learners

          </div>

        )}

      </div>

    </Motion.section>
  );
}

// =====================================
// LOTTIE SUCCESS ANIMATION
// Named useLottie hook avoids the
// previous default export error.
// =====================================

function PassedAnimation() {
  const { View } = useLottie(
    {
      animationData:
        licencePassedAnimation,

      autoplay: true,

      loop: false,
    },
    {
      width: 112,
      height: 112,
    }
  );

  return View;
}

// =====================================
// SUCCESS CELEBRATION
// =====================================

function PassedCelebration({
  learnerName,
}) {
  const reduceMotion = useReducedMotion();

  return (
    <Motion.div
      initial={
        reduceMotion
          ? false
          : {
              opacity: 0,
              scale: 0.97,
            }
      }
      animate={{
        opacity: 1,
        scale: 1,
      }}
      transition={{
        duration: 0.24,
        ease: smoothEase,
      }}
      className="rounded-2xl border border-[#1FA971]/20 bg-[#1FA971]/5 p-6 text-center"
    >

      <div
        aria-hidden="true"
        className="mx-auto grid h-28 w-28 place-items-center"
      >

        {reduceMotion ? (

          <CircleCheck
            size={80}
            className="text-[#1FA971]"
          />

        ) : (

          <PassedAnimation />

        )}

      </div>

      <h3 className="mt-2 font-heading text-xl font-bold text-[#1FA971]">

        Congratulations!

      </h3>

      <p className="mt-2 text-sm leading-6 text-[#525866]">

        {learnerName} has successfully passed the driving test.

      </p>

    </Motion.div>
  );
}

// =====================================
// ANIMATED LICENCE JOURNEY
// =====================================

function LicenceJourney({
  currentStage,
}) {
  const reduceMotion = useReducedMotion();

  const passed =
    currentStage === "passed";

  const currentIndex = STAGES.findIndex(
    (stage) => stage.id === currentStage
  );

  return (
    <section className="rounded-2xl border border-[#E5E7EB] p-5">

      <h3 className="font-heading text-sm font-bold">

        Licence journey

      </h3>

      <div className="relative mt-6 space-y-5">

        {/* CONNECTING TIMELINE */}

        <div
          aria-hidden="true"
          className="absolute bottom-4 left-[15px] top-4 w-px bg-[#E5E7EB]"
        />

        {STAGES.map((stage, index) => {

          const completed =
            index < currentIndex ||
            passed;

          const current =
            index === currentIndex &&
            !passed;

          return (
            <Motion.div
              key={stage.id}
              initial={
                reduceMotion
                  ? false
                  : {
                      opacity: 0,
                      x: -8,
                    }
              }
              animate={{
                opacity: 1,
                x: 0,
              }}
              transition={{
                duration: 0.18,
                delay: reduceMotion
                  ? 0
                  : index * 0.02,
                ease: smoothEase,
              }}
              aria-current={
                current ? "step" : undefined
              }
              className="relative flex items-center gap-3"
            >

              {/* JOURNEY STEP */}

              <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border text-xs font-bold ${
                completed
                  ? "border-[#1FA971]/30 bg-[#E8F7EF] text-[#1FA971]"
                  : current
                    ? "border-[#FFB800] bg-[#FFB800] text-[#16181D] ring-4 ring-[#FFB800]/15"
                    : "border-[#E5E7EB] bg-[#F3F4F6] text-[#9CA3AF]"
              }`}>

                {completed
                  ? <CircleCheck size={16} />
                  : index + 1}

              </div>

              {/* STEP NAME */}

              <div className="min-w-0 flex-1">

                <p className={`text-sm ${
                  current || completed
                    ? "font-semibold text-[#16181D]"
                    : "text-[#9CA3AF]"
                }`}>

                  {stage.title}

                </p>

              </div>

              {current && (

                <span className="rounded-md bg-[#FFB800]/15 px-2 py-1 text-[10px] font-semibold text-[#755500]">

                  Current

                </span>

              )}

              {completed && (

                <span className="text-xs font-medium text-[#1FA971]">

                  Done

                </span>

              )}

            </Motion.div>
          );
        })}

      </div>

    </section>
  );
}

// =====================================
// LICENCE DETAILS MODAL
// =====================================

function LicenceDetails({
  learner,
  onClose,
}) {
  const modalRef = useRef(null);

  const titleId = useId();

  const reduceMotion = useReducedMotion();

  const licence = learner.licence;

  const attention =
    needsAttention(learner);

  const passed =
    licence.stage === "passed";

  useEffect(() => {

    const modal = modalRef.current;

    if (modal && !modal.open) {
      modal.showModal();
    }

    return () => {
      if (modal?.open) {
        modal.close();
      }
    };

  }, []);

  return (
    <dialog
      ref={modalRef}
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
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl border-none bg-transparent p-0 shadow-2xl backdrop:bg-[#16181D]/50 backdrop:backdrop-blur-sm"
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
          ease: smoothEase,
        }}
        className="rounded-3xl bg-white text-[#16181D]"
      >

        {/* MODAL HEADER */}

        <header className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] p-5 sm:p-6">

          <div>

            <h2
              id={titleId}
              className="font-heading text-xl font-bold"
            >

              {passed
                ? "Driving test passed"
                : "Licence details"}

            </h2>

            <p className="mt-1 text-xs text-[#6B7280]">

              Record {licence.id}

            </p>

          </div>

          <Motion.button
            type="button"
            onClick={onClose}
            aria-label="Close licence details"
            whileTap={
              reduceMotion
                ? undefined
                : { scale: 0.9 }
            }
            transition={{
              duration: 0.15,
            }}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#F3F4F6] text-[#6B7280] transition-colors hover:bg-[#E5E7EB]"
          >

            <X size={20} />

          </Motion.button>

        </header>

        {/* MODAL CONTENT */}

        <div className="space-y-5 p-5 sm:p-6">

          {/* SUCCESS SCREEN */}

          {passed && (

            <PassedCelebration
              learnerName={learner.name}
            />

          )}

          {/* LEARNER PROFILE */}

          <div className="flex items-center gap-3">

            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#16181D] font-heading text-lg font-bold text-[#FFB800]">

              {getInitials(learner.name)}

            </div>

            <div>

              <p className="font-heading text-base font-bold">

                {learner.name}

              </p>

              <p className="mt-1 text-xs text-[#6B7280]">

                {learner.courseName}

              </p>

              <div className="mt-2 flex items-center gap-1.5 text-xs text-[#6B7280]">

                <MapPin size={13} />

                {learner.location}, Pune

              </div>

            </div>

          </div>

          {/* ANIMATED JOURNEY */}

          <LicenceJourney
            currentStage={licence.stage}
          />

          {/* IMPORTANT DATES */}

          <section className="rounded-2xl border border-[#E5E7EB] p-5">

            <h3 className="font-heading text-sm font-bold">

              Important dates

            </h3>

            <div className="mt-5 space-y-4">

              <div className="flex items-center justify-between gap-3 text-sm">

                <span className="text-[#6B7280]">

                  Learner licence issued

                </span>

                <span className="text-right font-semibold">

                  {formatDate(
                    licence.issuedOn
                  )}

                </span>

              </div>

              {!passed && (

                <div className="flex items-center justify-between gap-3 border-t border-[#E5E7EB] pt-4 text-sm">

                  <span className="text-[#6B7280]">

                    Learner licence expiry

                  </span>

                  <span className={`text-right font-semibold ${
                    attention
                      ? "text-[#E5484D]"
                      : "text-[#16181D]"
                  }`}>

                    {formatDate(
                      licence.expiresOn
                    )}

                  </span>

                </div>

              )}

              <div className="flex items-center justify-between gap-3 border-t border-[#E5E7EB] pt-4 text-sm">

                <span className="text-[#6B7280]">

                  Driving test date

                </span>

                <span className="text-right font-semibold">

                  {formatDate(
                    licence.testDate
                  )}

                </span>

              </div>

              {!passed &&
                learner.licenceDaysLeft !== null && (

                  <ExpiryBadge
                    daysLeft={
                      learner.licenceDaysLeft
                    }
                  />

                )}

            </div>

          </section>

          {/* WAITING PERIOD DETAILS */}

          {licence.stage === "waiting-30-days" && (

            <WaitingPeriod
              licence={licence}
            />

          )}

          {/* EXPIRY WARNING */}

          {attention && (

            <Motion.div
              initial={
                reduceMotion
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
                duration: 0.2,
              }}
              className="flex items-start gap-3 rounded-xl border border-[#E5484D]/20 bg-[#E5484D]/5 p-4"
            >

              <CircleAlert
                size={21}
                className="shrink-0 text-[#E5484D]"
              />

              <div>

                <p className="text-sm font-bold text-[#E5484D]">

                  Licence attention required

                </p>

                <p className="mt-2 text-xs leading-5 text-[#E5484D]">

                  {learner.licenceDaysLeft < 0
                    ? "This learner licence has expired."
                    : learner.licenceDaysLeft === 0
                      ? "This learner licence expires today."
                      : `This learner licence expires in ${learner.licenceDaysLeft} days.`}

                </p>

              </div>

            </Motion.div>

          )}

        </div>

        {/* MODAL FOOTER */}

        <footer className="sticky bottom-0 rounded-b-3xl border-t border-[#E5E7EB] bg-white p-5">

          <Motion.button
            type="button"
            onClick={onClose}
            whileTap={
              reduceMotion
                ? undefined
                : { scale: 0.98 }
            }
            transition={{
              duration: 0.15,
            }}
            className="w-full rounded-xl bg-[#16181D] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#292C32]"
          >

            {passed
              ? "Done"
              : "Close details"}

          </Motion.button>

        </footer>

      </Motion.div>

    </dialog>
  );
}

// =====================================
// MAIN LICENCE TRACKER
// =====================================

export default function LicenceTracker() {

  const [search, setSearch] =
    useState("");

  const [stageFilter, setStageFilter] =
    useState("all");

  const [attentionOnly, setAttentionOnly] =
    useState(false);

  const [
    selectedLearnerId,
    setSelectedLearnerId,
  ] = useState(null);

  const reduceMotion = useReducedMotion();

  // =====================================
  // EXISTING LEARNER DATA
  // =====================================

  const records = useMemo(
    () =>
      getLearnerDirectory()
        .learners
        .filter(
          (learner) =>
            learner.licence !== null
        ),
    []
  );

  // =====================================
  // EXISTING LICENCE STATISTICS
  // =====================================

  const expiringCount = records.filter(
    (learner) =>
      learner.licenceDaysLeft !== null &&
      learner.licenceDaysLeft >= 0 &&
      learner.licenceDaysLeft <= 15
  ).length;

  const expiredCount = records.filter(
    (learner) =>
      learner.licenceDaysLeft !== null &&
      learner.licenceDaysLeft < 0
  ).length;

  const testBookedCount = records.filter(
    (learner) =>
      learner.licence.stage === "test-booked"
  ).length;

  const passedCount = records.filter(
    (learner) =>
      learner.licence.stage === "passed"
  ).length;

  const attentionCount =
    expiringCount + expiredCount;

  // =====================================
  // EXISTING SEARCH AND FILTER LOGIC
  // =====================================

  const filteredRecords = useMemo(() => {

    const query =
      search.trim().toLowerCase();

    return records
      .filter((learner) => {

        const matchesSearch =
          !query ||
          [
            learner.name,
            learner.id,
            learner.location,
            learner.licence.id,
            learner.courseName,
          ].some((value) =>
            String(value)
              .toLowerCase()
              .includes(query)
          );

        const matchesStage =
          stageFilter === "all" ||
          learner.licence.stage ===
            stageFilter;

        const matchesAttention =
          !attentionOnly ||
          needsAttention(learner);

        return (
          matchesSearch &&
          matchesStage &&
          matchesAttention
        );

      })
      .sort(
        (a, b) =>
          (a.licenceDaysLeft ?? Infinity) -
          (b.licenceDaysLeft ?? Infinity)
      );

  }, [
    records,
    search,
    stageFilter,
    attentionOnly,
  ]);

  // =====================================
  // VISIBLE PIPELINE STAGES
  // =====================================

  const visibleStages =
    stageFilter === "all"
      ? STAGES
      : STAGES.filter(
          (stage) =>
            stage.id === stageFilter
        );

  const selectedLearner = records.find(
    (record) =>
      record.id === selectedLearnerId
  );

  const hasFilters =
    search.trim() !== "" ||
    stageFilter !== "all" ||
    attentionOnly;

  // =====================================
  // FILTER ACTIONS
  // =====================================

  function clearFilters() {
    setSearch("");
    setStageFilter("all");
    setAttentionOnly(false);
  }

  function showAffectedLearners() {
    setSearch("");
    setStageFilter("all");
    setAttentionOnly(true);
  }

  // =====================================
  // PAGE CONTENT
  // =====================================

  return (
    <div className="min-w-0 space-y-6">

      {/* PAGE HEADER */}

      <Motion.header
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
          ease: smoothEase,
        }}
      >

        <h1 className="font-heading text-3xl font-bold tracking-tight text-[#16181D] sm:text-4xl">

          Licence Tracker

        </h1>

        <p className="mt-2 text-sm text-[#6B7280]">

          Track learner licence stages, expiry dates and driving tests.

        </p>

      </Motion.header>

      {/* ANIMATED STATISTICS */}

      <section
        aria-label="Licence statistics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >

        <StatCard
          title="Tracked licences"
          value={records.length}
          icon={ContactRound}
          index={0}
        />

        <StatCard
          title="Needs attention"
          value={attentionCount}
          icon={CircleAlert}
          tone={
            attentionCount > 0
              ? "warning"
              : "neutral"
          }
          index={1}
        />

        <StatCard
          title="Tests booked"
          value={testBookedCount}
          icon={CalendarDays}
          index={2}
        />

        <StatCard
          title="Tests passed"
          value={passedCount}
          icon={ShieldCheck}
          tone="success"
          index={3}
        />

      </section>

      {/* GLOBAL EXPIRY ALERT */}

      {attentionCount > 0 && (

        <Motion.section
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
          transition={{
            duration: 0.2,
          }}
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5484D]/20 bg-[#E5484D]/5 p-5"
        >

          <div className="flex items-start gap-3">

            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#E5484D]/10">

              <CircleAlert
                size={22}
                className="text-[#E5484D]"
              />

            </div>

            <div>

              <p className="text-sm font-bold text-[#E5484D]">

                Licence expiry alert

              </p>

              <p className="mt-1 text-xs leading-5 text-[#6B7280]">

                {expiringCount} learner licence
                {expiringCount === 1
                  ? ""
                  : "s"}{" "}
                expiring within 15 days.

                {expiredCount > 0 &&
                  ` ${expiredCount} already expired.`}

              </p>

            </div>

          </div>

          <Motion.button
            type="button"
            onClick={showAffectedLearners}
            whileTap={
              reduceMotion
                ? undefined
                : { scale: 0.97 }
            }
            transition={{
              duration: 0.15,
            }}
            className="flex items-center gap-1.5 rounded-xl border border-[#E5484D]/25 bg-white px-4 py-2.5 text-xs font-semibold text-[#E5484D] transition-colors hover:bg-[#E5484D]/5"
          >

            View affected learners

            <ChevronRight size={15} />

          </Motion.button>

        </Motion.section>

      )}

      {/* SEARCH AND FILTERS */}

      <section className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm sm:p-5">

        <div className="grid gap-3 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">

          {/* SEARCH */}

          <div className="group relative">

            <Search
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] group-focus-within:text-[#16181D]"
            />

            <input
              type="search"
              aria-label="Search licence records"
              placeholder="Search learner, ID or location..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              className="h-12 w-full rounded-xl border border-[#E5E7EB] pl-11 pr-4 text-sm outline-none transition-all duration-200 focus:border-[#FFB800] focus:ring-4 focus:ring-[#FFB800]/10"
            />

          </div>

          {/* STAGE FILTER */}

          <select
            aria-label="Filter licence stage"
            value={stageFilter}
            onChange={(event) =>
              setStageFilter(
                event.target.value
              )
            }
            className="h-12 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm outline-none transition-colors focus:border-[#FFB800]"
          >

            <option value="all">

              All licence stages

            </option>

            {STAGES.map((stage) => (

              <option
                key={stage.id}
                value={stage.id}
              >

                {stage.title}

              </option>

            ))}

          </select>

        </div>

        {/* ATTENTION FILTER */}

        <div className="flex flex-wrap items-center justify-between gap-3">

          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[#525866]">

            <input
              type="checkbox"
              checked={attentionOnly}
              onChange={(event) =>
                setAttentionOnly(
                  event.target.checked
                )
              }
              className="h-4 w-4 accent-[#16181D]"
            />

            Expiring or expired licences only

          </label>

          <AnimatePresence initial={false}>

            {hasFilters && (

              <Motion.button
                type="button"
                onClick={clearFilters}
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, x: 5 }
                }
                animate={{
                  opacity: 1,
                  x: 0,
                }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 0.15,
                }}
                className="flex items-center gap-1.5 text-xs font-semibold text-[#16181D] hover:underline"
              >

                <X size={14} />

                Clear filters

              </Motion.button>

            )}

          </AnimatePresence>

        </div>

      </section>

      {/* LICENCE PIPELINE */}

      <section>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

          <h2 className="font-heading text-lg font-bold text-[#16181D]">

            Licence pipeline

          </h2>

          <p
            role="status"
            className="text-xs text-[#6B7280]"
          >

            Showing{" "}

            <span className="font-bold text-[#16181D]">

              {filteredRecords.length}

            </span>

            {" "}of {records.length} records

          </p>

        </div>

        {filteredRecords.length > 0 ? (

          <div
            className={`grid items-start gap-4 ${
              stageFilter === "all"
                ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5"
                : "grid-cols-1 sm:grid-cols-2"
            }`}
          >

            {visibleStages.map(
              (stage, index) => (

                <StageColumn
                  key={stage.id}
                  stage={stage}
                  index={index}
                  records={
                    filteredRecords.filter(
                      (learner) =>
                        learner.licence.stage ===
                        stage.id
                    )
                  }
                  onSelect={
                    setSelectedLearnerId
                  }
                />

              )
            )}

          </div>

        ) : (

          <Motion.div
            initial={
              reduceMotion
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
              duration: 0.2,
            }}
            className="rounded-2xl border border-[#E5E7EB] bg-white px-5 py-14 text-center shadow-sm"
          >

            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#F3F4F6]">

              <Search
                size={24}
                className="text-[#9CA3AF]"
              />

            </div>

            <h3 className="mt-4 font-heading text-lg font-bold">

              No licence records found

            </h3>

            <p className="mt-2 text-sm text-[#6B7280]">

              Try changing your search or filters.

            </p>

            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 rounded-xl bg-[#FFB800] px-4 py-3 text-xs font-semibold text-[#16181D]"
            >

              Clear filters

            </button>

          </Motion.div>

        )}

      </section>

      {/* LICENCE DETAILS MODAL */}

      {selectedLearner && (

        <LicenceDetails
          learner={selectedLearner}
          onClose={() =>
            setSelectedLearnerId(null)
          }
        />

      )}

    </div>
  );
}