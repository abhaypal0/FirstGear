import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  motion as Motion,
  useReducedMotion,
} from "motion/react";

import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  GraduationCap,
  MapPin,
  Monitor,
  Play,
  RefreshCw,
  Search,
  UsersRound,
} from "lucide-react";

import {
  recordId,
  labelOf,
  dateTimeIST,
} from "../../dashboard/services/trainingManagementApi.js";

import {
  ManagementPage,
  ManagementStat,
  ManagementBadge,
  ManagementDialog,
  LoadingState,
  EmptyState,
  ErrorState,
  SuccessMessage,
  useManagementData,
  primaryButton,
  secondaryButton,
  inputClass,
  cardClass,
} from "../../dashboard/components/ManagementUI.jsx";

import {
  SIMULATOR_SCORE_FIELDS,
  getInstructorTrainingSessions,
  startInstructorTraining,
  markTrainingAttendance,
  saveSimulatorAssessment,
  saveTheoryAssessment,
  completeInstructorTraining,
} from "../services/instructorTrainingApi.js";

// ========================================
// FORM HELPERS
// ========================================

function numberField(
  name,
  label,
  min,
  max,
  required = true
) {
  return {
    name,
    label,
    type: "number",
    min,
    max,
    step: 1,
    required,
  };
}

function remarksField(
  name = "remarks",
  label = "Instructor remarks"
) {
  return {
    name,
    label,
    type: "textarea",
    required: false,
    maxLength: 1000,
  };
}

// ========================================
// ATTENDANCE ACTION
// ========================================

function attendanceAction(
  session,
  participant
) {
  const hasAssessment = Boolean(
    participant.simulatorAssessment ||
    participant.theoryAssessment
  );

  return {
    title: "Mark learner attendance",

    defaults: {
      attendanceStatus:
        participant.attendanceStatus === "pending"
          ? "present"
          : participant.attendanceStatus,

      remarks:
        participant.attendanceRemarks || "",
    },

    fields: [
      {
        name: "attendanceStatus",
        label: "Attendance status",
        type: "select",

        options: hasAssessment
          ? ["present", "late"]
          : ["present", "late", "absent"],
      },

      remarksField(
        "remarks",
        "Attendance remarks"
      ),
    ],

    submit: (form) =>
      markTrainingAttendance(
        recordId(session),
        recordId(participant.learner),
        form
      ),

    success: "Attendance recorded successfully.",
  };
}

// ========================================
// ASSESSMENT ACTION
// ========================================

function assessmentAction(
  session,
  participant
) {
  const sessionId = recordId(session);

  const learnerId = recordId(
    participant.learner
  );

  if (session.sessionType === "theory") {
    const existing =
      participant.theoryAssessment;

    return {
      title: "Theory assessment",

      defaults: {
        totalMarks: existing?.totalMarks ?? 100,

        obtainedMarks:
          existing?.obtainedMarks ?? "",

        passingPercentage:
          existing?.passingPercentage ?? 60,

        remarks: existing?.remarks || "",
      },

      fields: [
        numberField(
          "totalMarks",
          "Total marks",
          1,
          Number.MAX_SAFE_INTEGER
        ),

        numberField(
          "obtainedMarks",
          "Obtained marks",
          0,
          Number.MAX_SAFE_INTEGER
        ),

        numberField(
          "passingPercentage",
          "Passing percentage",
          1,
          100
        ),

        remarksField(),
      ],

      submit: (form) =>
        saveTheoryAssessment(
          sessionId,
          learnerId,
          form
        ),

      success: "Theory assessment saved successfully.",
    };
  }

  const existing =
    participant.simulatorAssessment;

  return {
    title: "Simulator performance assessment",

    description:
      "Rate the learner's simulator skills from 0 to 100. Leave unassessed skills blank.",

    defaults: {
      ...Object.fromEntries(
        SIMULATOR_SCORE_FIELDS.map(({ name }) => [
          name,
          existing?.[name] ?? "",
        ])
      ),

      reactionTimeMs:
        existing?.reactionTimeMs ?? "",

      collisionCount:
        existing?.collisionCount ?? 0,

      trafficViolationCount:
        existing?.trafficViolationCount ?? 0,

      engineStallCount:
        existing?.engineStallCount ?? 0,

      result:
        existing?.result &&
        existing.result !== "pending"
          ? existing.result
          : "needs_practice",

      strengths:
        existing?.strengths?.join("\n") || "",

      improvementAreas:
        existing?.improvementAreas?.join("\n") || "",

      remarks:
        existing?.remarks || "",
    },

    fields: [
      ...SIMULATOR_SCORE_FIELDS.map(
        ({ name, label }) =>
          numberField(
            name,
            `${label} (0–100)`,
            0,
            100,
            false
          )
      ),

      numberField(
        "reactionTimeMs",
        "Reaction time (ms)",
        0,
        Number.MAX_SAFE_INTEGER,
        false
      ),

      numberField(
        "collisionCount",
        "Collisions",
        0,
        Number.MAX_SAFE_INTEGER,
        false
      ),

      numberField(
        "trafficViolationCount",
        "Traffic violations",
        0,
        Number.MAX_SAFE_INTEGER,
        false
      ),

      numberField(
        "engineStallCount",
        "Engine stalls",
        0,
        Number.MAX_SAFE_INTEGER,
        false
      ),

      {
        name: "result",
        label: "Assessment result",
        type: "select",
        options: [
          "passed",
          "failed",
          "needs_practice",
        ],
      },

      remarksField(
        "strengths",
        "Strengths (one per line)"
      ),

      remarksField(
        "improvementAreas",
        "Improvement areas (one per line)"
      ),

      remarksField(),
    ],

    submit: (form) =>
      saveSimulatorAssessment(
        sessionId,
        learnerId,
        form
      ),

    success: "Simulator assessment saved successfully.",
  };
}

// ========================================
// PARTICIPANT CARD
// ========================================

function ParticipantCard({
  session,
  participant,
  learnerNames,
  onAction,
}) {
  const reduceMotion = useReducedMotion();

  const name =
    participant.learner?.name ||
    learnerNames.get(
      recordId(participant.learner)
    );

  const learnerId = recordId(
    participant.learner
  );

  const booked =
    participant.bookingStatus === "booked";

  const canMarkAttendance =
    booked &&
    session.status === "in_progress";

  const canAssess =
    booked &&
    ["in_progress", "completed"].includes(
      session.status
    ) &&
    ["present", "late"].includes(
      participant.attendanceStatus
    );

  const assessment =
    session.sessionType === "theory"
      ? participant.theoryAssessment
      : participant.simulatorAssessment;

  const score =
    session.sessionType === "theory"
      ? assessment?.percentage
      : assessment?.overallScore;

  return (
    <div className="rounded-xl border border-gray-200 bg-[#F8F9FB] p-4">

      {/* LEARNER PROFILE */}

      <div className="flex items-start justify-between gap-3">

        <div className="min-w-0">

          <h4 className="break-words text-sm font-bold text-[#16181D]">
            {name || "Learner"}
          </h4>

          {!name && (
            <p className="mt-1 break-all text-xs text-gray-500">
              ID: {learnerId}
            </p>
          )}

        </div>

        <ManagementBadge
          value={participant.attendanceStatus}
        />

      </div>

      {/* BOOKING STATUS */}

      <div className="mt-3 flex flex-wrap gap-2">

        <ManagementBadge
          value={participant.bookingStatus}
        />

        {session.sessionType === "simulator" &&
          participant.creditStatus && (
            <ManagementBadge
              value={participant.creditStatus}
            />
          )}

      </div>

      {participant.attendanceRemarks && (
        <p className="mt-3 text-xs text-gray-500">
          {participant.attendanceRemarks}
        </p>
      )}

      {/* ASSESSMENT SCORE */}

      {assessment && (
        <div className="mt-4 rounded-xl bg-white p-4">

          <div className="flex items-center justify-between gap-3">

            <div>
              <p className="text-xs text-gray-500">
                Assessment score
              </p>

              <p className="mt-1 font-heading text-2xl font-bold">
                {score == null
                  ? "—"
                  : session.sessionType === "theory"
                    ? `${score}%`
                    : `${score}/100`}
              </p>
            </div>

            <ManagementBadge
              value={assessment.result}
            />

          </div>

          {score != null && (
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">

              <Motion.div
                initial={false}
                animate={{
                  width: `${Math.max(
                    0,
                    Math.min(100, Number(score))
                  )}%`,
                }}
                transition={{
                  duration: reduceMotion ? 0 : 0.25,
                }}
                className="h-full rounded-full bg-[#FFB800]"
              />

            </div>
          )}

          {assessment.remarks && (
            <p className="mt-3 text-xs leading-relaxed text-gray-600">
              {assessment.remarks}
            </p>
          )}

        </div>
      )}

      {/* AVAILABLE ACTIONS */}

      <div className="mt-4 flex flex-wrap gap-2">

        {canMarkAttendance && (
          <button
            type="button"
            className={secondaryButton}
            onClick={() =>
              onAction(
                attendanceAction(
                  session,
                  participant
                )
              )
            }
          >
            <ClipboardCheck size={16} />
            Attendance
          </button>
        )}

        {canAssess && (
          <button
            type="button"
            className={primaryButton}
            onClick={() =>
              onAction(
                assessmentAction(
                  session,
                  participant
                )
              )
            }
          >
            <GraduationCap size={16} />

            {assessment
              ? "Update assessment"
              : "Assess learner"}

          </button>
        )}

      </div>

    </div>
  );
}

// ========================================
// ASSIGNED TRAINING SESSION
// ========================================

function TrainingSessionCard({
  session,
  learnerNames,
  now,
  onAction,
}) {
  const reduceMotion = useReducedMotion();

  const isSimulator =
    session.sessionType === "simulator";

  const Icon = isSimulator
    ? Monitor
    : BookOpen;

  const participants =
    session.participants || [];

  const booked = participants.filter(
    (participant) =>
      participant.bookingStatus === "booked"
  );

  const marked = booked.filter(
    (participant) =>
      ["present", "late", "absent"].includes(
        participant.attendanceStatus
      )
  ).length;

  const canStart =
    session.status === "scheduled" &&
    booked.length > 0 &&
    now >= new Date(session.startTime).getTime() &&
    now < new Date(session.endTime).getTime();

  const canComplete =
    session.status === "in_progress" &&
    booked.every(
      (participant) =>
        participant.attendanceStatus !== "pending"
    );

  const attendanceProgress = booked.length
    ? (marked / booked.length) * 100
    : 0;

  function openStart() {
    onAction({
      title: "Start training session",

      description:
        `Start "${session.title}" now? Attendance can be recorded once the session begins.`,

      fields: [],

      submitLabel: "Start session",

      submit: () =>
        startInstructorTraining(
          recordId(session)
        ),

      success: "Training session started.",
    });
  }

  function openComplete() {
    onAction({
      title: "Complete training session",

      description:
        "The backend will finalize attendance and settle applicable simulator credits.",

      fields: [
        remarksField(
          "instructorRemarks",
          "Final instructor remarks"
        ),
      ],

      submitLabel: "Complete session",

      submit: (form) =>
        completeInstructorTraining(
          recordId(session),
          form.instructorRemarks
        ),

      success: "Training session completed successfully.",
    });
  }

  return (
    <Motion.article
      whileHover={
        reduceMotion
          ? undefined
          : { y: -2 }
      }
      transition={{ duration: 0.18 }}
      className={cardClass}
    >

      {/* SESSION HEADER */}

      <div className="flex items-start gap-3">

        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#16181D] text-[#FFB800]">
          <Icon size={24} />
        </div>

        <div className="min-w-0 flex-1">

          <h3 className="font-heading font-bold">
            {session.title}
          </h3>

          <p className="mt-1 text-xs text-gray-500">
            {labelOf(session.sessionType)}
            {" · "}
            {labelOf(session.sessionMode)}
          </p>

          <div className="mt-2">
            <ManagementBadge value={session.status} />
          </div>

        </div>

      </div>

      {/* SESSION INFORMATION */}

      <div className="mt-5 space-y-3 text-sm text-gray-600">

        <div className="flex items-center gap-2">
          <CalendarDays size={16} />
          {dateTimeIST(session.startTime)}
        </div>

        <div className="flex items-center gap-2">
          <Clock3 size={16} />
          {session.durationMinutes} minutes
        </div>

        <div className="flex items-center gap-2">
          <MapPin size={16} />

          {session.location}
          {session.roomNumber &&
            ` · Room ${session.roomNumber}`}

        </div>

        <div className="flex items-center gap-2">
          <UsersRound size={16} />

          {booked.length} / {session.capacity} learners

        </div>

      </div>

      {/* TRAINING TOPICS */}

      <div className="mt-4 flex flex-wrap gap-2">

        {(isSimulator
          ? session.simulatorScenarios || []
          : session.theoryTopics || []
        ).map((topic) => (
          <span
            key={topic}
            className="rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600"
          >
            {labelOf(topic)}
          </span>
        ))}

      </div>

      {/* ATTENDANCE PROGRESS */}

      <div className="mt-5">

        <div className="mb-2 flex justify-between text-xs">

          <span className="text-gray-500">
            Attendance recorded
          </span>

          <strong>
            {marked} / {booked.length}
          </strong>

        </div>

        <div className="h-2 overflow-hidden rounded-full bg-gray-100">

          <Motion.div
            initial={false}
            animate={{
              width: `${attendanceProgress}%`,
            }}
            transition={{
              duration: reduceMotion ? 0 : 0.25,
            }}
            className="h-full rounded-full bg-[#FFB800]"
          />

        </div>

      </div>

      {/* START SESSION */}

      {session.status === "scheduled" && (
        <div className="mt-5">

          <button
            type="button"
            disabled={!canStart}
            onClick={openStart}
            className={primaryButton}
          >
            <Play size={17} />
            Start session
          </button>

          {!canStart && (
            <p className="mt-2 text-xs text-gray-500">
              {!booked.length
                ? "At least one learner must be booked."
                : now < new Date(session.startTime).getTime()
                  ? "Start becomes available at the scheduled time."
                  : "The scheduled training time has expired."}
            </p>
          )}

        </div>
      )}

      {/* LEARNERS */}

      <details
        className="mt-5 border-t border-gray-100 pt-4"
      >

        <summary className="cursor-pointer text-sm font-semibold text-[#16181D]">
          Learners and assessments ({booked.length})
        </summary>

        <div className="mt-4 space-y-3">

          {participants.length ? (
            participants.map((participant, index) => (
              <ParticipantCard
                key={
                  recordId(participant._id) ||
                  `${recordId(participant.learner)}-${index}`
                }
                session={session}
                participant={participant}
                learnerNames={learnerNames}
                onAction={onAction}
              />
            ))
          ) : (
            <EmptyState title="No learners booked." />
          )}

        </div>

      </details>

      {/* COMPLETE SESSION */}

      {session.status === "in_progress" && (
        <div className="mt-5 border-t border-gray-100 pt-4">

          <button
            type="button"
            onClick={openComplete}
            disabled={!canComplete}
            className={primaryButton}
          >
            <CheckCircle2 size={18} />
            Complete session
          </button>

          {!canComplete && (
            <p className="mt-2 text-xs text-[#E5484D]">
              Mark attendance for all booked learners before completing this session.
            </p>
          )}

        </div>
      )}

      {session.status === "completed" &&
        session.instructorRemarks && (
          <div className="mt-4 rounded-xl bg-gray-50 p-3">

            <p className="text-xs font-semibold">
              Final remarks
            </p>

            <p className="mt-1 text-sm text-gray-500">
              {session.instructorRemarks}
            </p>

          </div>
        )}

    </Motion.article>
  );
}

// ========================================
// MAIN INSTRUCTOR TRAINING COMPONENT
// ========================================

export default function InstructorTraining({
  lessons = [],
  onRefresh,
}) {
  const [revision, setRevision] = useState(0);

  const [search, setSearch] = useState("");

  const [type, setType] = useState("");

  const [status, setStatus] = useState("");

  const [action, setAction] = useState(null);

  const [message, setMessage] = useState("");

  const [now, setNow] = useState(Date.now());

  const resource = useManagementData(
    getInstructorTrainingSessions,
    revision
  );

  useEffect(() => {
    const timer = window.setInterval(
      () => setNow(Date.now()),
      10000
    );

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  const sessions = resource.data || [];

  // Match known learners from existing
  // authorized practical lesson records.

  const learnerNames = useMemo(() => {
    const names = new Map();

    lessons.forEach((lesson) => {
      if (
        lesson.learner?.name &&
        recordId(lesson.learner)
      ) {
        names.set(
          recordId(lesson.learner),
          lesson.learner.name
        );
      }
    });

    return names;
  }, [lessons]);

  // ======================================
  // STATISTICS
  // ======================================

  const stats = {
    total: sessions.length,

    scheduled: sessions.filter(
      (item) => item.status === "scheduled"
    ).length,

    inProgress: sessions.filter(
      (item) => item.status === "in_progress"
    ).length,

    completed: sessions.filter(
      (item) => item.status === "completed"
    ).length,
  };

  // ======================================
  // SEARCH AND FILTER
  // ======================================

  const filteredSessions = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return sessions
      .filter((session) => {
        const matchesSearch = [
          session.title,
          session.location,
          session.roomNumber,
          session.sessionType,
        ]
          .join(" ")
          .toLowerCase()
          .includes(keyword);

        return (
          matchesSearch &&
          (!type || session.sessionType === type) &&
          (!status || session.status === status)
        );
      })
      .sort((first, second) => {
        const priority = {
          in_progress: 0,
          scheduled: 1,
          completed: 2,
          cancelled: 3,
        };

        return (
          (priority[first.status] ?? 4) -
            (priority[second.status] ?? 4) ||
          new Date(first.startTime) -
            new Date(second.startTime)
        );
      });
  }, [sessions, search, type, status]);

  function refresh() {
    setRevision((previous) => previous + 1);

    onRefresh?.();
  }

  return (
    <ManagementPage>

      {/* HEADER */}

      <header className="flex flex-wrap items-center justify-between gap-3">

        <div>
          <h2 className="font-heading text-2xl font-bold text-[#16181D]">
            Assigned Training
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Manage simulator sessions, theory classes, attendance and learner assessments.
          </p>
        </div>

        <button
          type="button"
          onClick={refresh}
          className={secondaryButton}
        >
          <RefreshCw size={17} />
          Refresh
        </button>

      </header>

      <SuccessMessage message={message} />

      {resource.loading ? (
        <LoadingState />
      ) : resource.error ? (
        <ErrorState
          message={resource.error}
          onRetry={refresh}
        />
      ) : (
        <>

          {/* STATISTICS */}

          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">

            <ManagementStat
              title="Assigned sessions"
              value={stats.total}
              icon={CalendarDays}
            />

            <ManagementStat
              title="Scheduled"
              value={stats.scheduled}
              icon={Clock3}
              tone="accent"
            />

            <ManagementStat
              title="In progress"
              value={stats.inProgress}
              icon={Monitor}
            />

            <ManagementStat
              title="Completed"
              value={stats.completed}
              icon={CheckCircle2}
              tone="success"
            />

          </div>

          {/* FILTERS */}

          <section className={`${cardClass} flex flex-wrap gap-3`}>

            <div className="relative min-w-48 flex-1">

              <Search
                size={17}
                className="absolute left-3 top-3.5 text-gray-400"
              />

              <input
                type="search"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search training sessions..."
                className={`${inputClass} pl-10`}
              />

            </div>

            <select
              value={type}
              onChange={(event) =>
                setType(event.target.value)
              }
              aria-label="Training type"
              className={`${inputClass} !w-auto`}
            >
              <option value="">All training types</option>
              <option value="simulator">Simulator</option>
              <option value="theory">Theory</option>
            </select>

            <select
              value={status}
              onChange={(event) =>
                setStatus(event.target.value)
              }
              aria-label="Session status"
              className={`${inputClass} !w-auto`}
            >
              <option value="">All statuses</option>
              <option value="scheduled">Scheduled</option>
              <option value="in_progress">In progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>

          </section>

          {/* ASSIGNED SESSIONS */}

          {filteredSessions.length ? (
            <div className="grid items-start gap-5 lg:grid-cols-2">

              {filteredSessions.map((session) => (
                <TrainingSessionCard
                  key={recordId(session)}
                  session={session}
                  learnerNames={learnerNames}
                  now={now}
                  onAction={setAction}
                />
              ))}

            </div>
          ) : (
            <EmptyState title="No assigned training sessions found." />
          )}

        </>
      )}

      {/* ACTION MODAL */}

      {action && (
        <ManagementDialog
          action={action}
          onClose={() => setAction(null)}
          onSuccess={(success) => {
            setMessage(success);
            setAction(null);
            refresh();
          }}
        />
      )}

    </ManagementPage>
  );
}