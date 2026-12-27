import {
  useCallback,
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
  Clock3,
  GraduationCap,
  MapPin,
  Monitor,
  RefreshCw,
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
  cardClass,
  primaryButton,
  secondaryButton,
} from "../../dashboard/components/ManagementUI.jsx";

import {
  getLearnerTrainingData,
  getAvailableTrainingSessions,
  bookMyTraining,
  cancelMyTraining,
} from "../services/learnerTrainingApi.js";

// =====================================
// CREDIT PROGRESS
// =====================================

function CreditProgress({ credits }) {
  const reduceMotion = useReducedMotion();

  if (!credits) {
    return (
      <EmptyState title="Simulator credits are not available for this enrollment." />
    );
  }

  const percentage = credits.total
    ? Math.min(
        100,
        Math.round(
          (credits.completed / credits.total) * 100
        )
      )
    : 0;

  return (
    <section className={cardClass}>
      <div className="flex items-center justify-between gap-3">

        <div>
          <h3 className="font-heading text-lg font-bold">
            Simulator progress
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            {credits.completed} of {credits.total} credits completed
          </p>
        </div>

        <div className="font-heading text-2xl font-bold text-[#16181D]">
          {percentage}%
        </div>

      </div>

      <div className="mt-5 h-3 overflow-hidden rounded-full bg-gray-100">
        <Motion.div
          initial={false}
          animate={{
            width: `${percentage}%`,
          }}
          transition={{
            duration: reduceMotion ? 0 : 0.25,
          }}
          className="h-full rounded-full bg-[#FFB800]"
        />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">

        {[
          ["Available", credits.available],
          ["Reserved", credits.reserved],
          ["Completed", credits.completed],
          ["Forfeited", credits.forfeited],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl bg-[#F8F9FB] p-4"
          >
            <p className="text-xs text-gray-500">
              {label}
            </p>

            <p className="mt-2 font-heading text-xl font-bold">
              {value ?? "—"}
            </p>
          </div>
        ))}

      </div>
    </section>
  );
}

// =====================================
// AVAILABLE SESSION CARD
// =====================================

function AvailableSessionCard({
  session,
  onBook,
  disabled,
}) {
  const reduceMotion = useReducedMotion();

  const isSimulator =
    session.sessionType === "simulator";

  const Icon = isSimulator
    ? Monitor
    : BookOpen;

  const topics = isSimulator
    ? session.simulatorScenarios
    : session.theoryTopics;

  return (
    <Motion.article
      whileHover={
        reduceMotion
          ? undefined
          : { y: -3 }
      }
      transition={{ duration: 0.18 }}
      className={cardClass}
    >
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
        </div>

      </div>

      {session.description && (
        <p className="mt-4 text-sm text-gray-600">
          {session.description}
        </p>
      )}

      <div className="mt-5 space-y-3 text-sm text-gray-600">

        <div className="flex items-center gap-2">
          <CalendarDays
            size={16}
            className="shrink-0"
          />

          {dateTimeIST(session.startTime)}
        </div>

        <div className="flex items-center gap-2">
          <Clock3 size={16} />

          {session.durationMinutes} minutes
        </div>

        <div className="flex items-center gap-2">
          <MapPin
            size={16}
            className="shrink-0"
          />

          {session.location}
          {session.roomNumber &&
            ` · Room ${session.roomNumber}`}
        </div>

        <div className="flex items-center gap-2">
          <UsersRound size={16} />

          {session.availableSeats} seats available
        </div>

      </div>

      {Boolean(topics?.length) && (
        <div className="mt-4 flex flex-wrap gap-2">

          {topics.map((topic) => (
            <span
              key={topic}
              className="rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600"
            >
              {labelOf(topic)}
            </span>
          ))}

        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">

        <p className="text-xs font-medium text-gray-500">
          {isSimulator
            ? "Uses 1 simulator credit"
            : "No simulator credit required"}
        </p>

        <button
          type="button"
          disabled={
            disabled ||
            session.availableSeats <= 0
          }
          onClick={() => onBook(session)}
          className={primaryButton}
        >
          Book session
        </button>

      </div>
    </Motion.article>
  );
}

// =====================================
// BOOKED SESSION CARD
// =====================================

function MyTrainingCard({
  session,
  onCancel,
}) {
  const participant =
    session.participants?.find(
      (item) => item.bookingStatus === "booked"
    ) ||
    session.participants?.[
      session.participants.length - 1
    ];

  const assessment =
    session.sessionType === "theory"
      ? participant?.theoryAssessment
      : participant?.simulatorAssessment;

  const canCancel =
    session.status === "scheduled" &&
    participant?.bookingStatus === "booked" &&
    new Date(session.startTime) > new Date();

  const score =
    session.sessionType === "theory"
      ? assessment?.percentage
      : assessment?.overallScore;

  return (
    <article className={cardClass}>

      <div className="flex flex-wrap items-start justify-between gap-3">

        <div>
          <h3 className="font-heading font-bold">
            {session.title}
          </h3>

          <p className="mt-1 text-xs text-gray-500">
            {labelOf(session.sessionType)}
          </p>
        </div>

        <ManagementBadge value={session.status} />

      </div>

      <div className="mt-4 space-y-2 text-sm text-gray-600">

        <p>{dateTimeIST(session.startTime)}</p>

        <p>{session.location}</p>

        <p>{session.durationMinutes} minutes</p>

      </div>

      <div className="mt-4 flex flex-wrap gap-2">

        {participant?.bookingStatus && (
          <ManagementBadge
            value={participant.bookingStatus}
          />
        )}

        {participant?.attendanceStatus && (
          <ManagementBadge
            value={participant.attendanceStatus}
          />
        )}

        {session.sessionType === "simulator" &&
          participant?.creditStatus && (
            <ManagementBadge
              value={participant.creditStatus}
            />
          )}

      </div>

      {assessment && (
        <div className="mt-5 rounded-xl bg-gray-50 p-4">

          <p className="text-xs font-medium text-gray-500">
            Assessment result
          </p>

          <div className="mt-2 flex items-center justify-between gap-3">

            <p className="font-heading text-2xl font-bold">
              {score == null
                ? "—"
                : session.sessionType === "theory"
                  ? `${score}%`
                  : `${score}/100`}
            </p>

            <ManagementBadge
              value={assessment.result}
            />

          </div>

          {assessment.remarks && (
            <p className="mt-3 text-sm text-gray-600">
              {assessment.remarks}
            </p>
          )}

          {Boolean(assessment.strengths?.length) && (
            <div className="mt-3">

              <p className="text-sm font-semibold text-[#1FA971]">
                Strengths
              </p>

              <ul className="mt-1 list-inside list-disc text-sm text-gray-600">

                {assessment.strengths.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}

              </ul>

            </div>
          )}

          {Boolean(
            assessment.improvementAreas?.length
          ) && (
            <div className="mt-3">

              <p className="text-sm font-semibold">
                Areas to improve
              </p>

              <ul className="mt-1 list-inside list-disc text-sm text-gray-600">

                {assessment.improvementAreas.map(
                  (item, index) => (
                    <li key={index}>{item}</li>
                  )
                )}

              </ul>

            </div>
          )}

        </div>
      )}

      {canCancel && (
        <button
          type="button"
          onClick={() => onCancel(session)}
          className={`${secondaryButton} mt-5 text-[#E5484D]`}
        >
          Cancel booking
        </button>
      )}

    </article>
  );
}

// =====================================
// MAIN LEARNER TRAINING COMPONENT
// =====================================

export default function LearnerTraining({
  enrollmentId,
  onRefresh,
}) {
  const [revision, setRevision] = useState(0);

  const [sessionType, setSessionType] =
    useState("simulator");

  const [tab, setTab] =
    useState("available");

  const [action, setAction] =
    useState(null);

  const [message, setMessage] =
    useState("");

  const resource = useManagementData(
    getLearnerTrainingData,
    revision
  );

  const availableLoader = useCallback(
    (signal) =>
      getAvailableTrainingSessions(
        enrollmentId,
        sessionType,
        signal
      ),
    [enrollmentId, sessionType]
  );

  const available = useManagementData(
    availableLoader,
    revision
  );

  const dashboard =
    resource.data?.dashboard;

  const enrollment =
    dashboard?.simulatorCreditsByEnrollment?.find(
      (item) =>
        recordId(item.enrollmentId) ===
        recordId(enrollmentId)
    );

  const credits =
    enrollment?.simulatorCredits;

  const mySessions =
    (resource.data?.sessions || []).filter(
      (session) =>
        session.sessionType === sessionType &&
        session.participants?.some(
          (participant) =>
            recordId(participant.enrollment) ===
            recordId(enrollmentId)
        )
    );

  function refresh() {
    setRevision((value) => value + 1);

    onRefresh?.();
  }

  function handleBook(session) {
    setAction({
      title: "Confirm training booking",

      description:
        session.sessionType === "simulator"
          ? `Book ${session.title}? One available simulator credit will be reserved by the server.`
          : `Book ${session.title}? This theory class does not consume simulator credits.`,

      fields: [],

      submitLabel: "Confirm booking",

      submit: () =>
        bookMyTraining(
          recordId(session),
          enrollmentId
        ),

      success: "Training session booked successfully.",
    });
  }

  function handleCancel(session) {
    setAction({
      title: "Cancel training booking",

      description:
        "The backend will check your cancellation eligibility and update your simulator credit balance.",

      fields: [
        {
          name: "reason",
          label: "Cancellation reason",
          type: "textarea",
          maxLength: 500,
        },
      ],

      submitLabel: "Cancel booking",

      submit: (form) =>
        cancelMyTraining(
          recordId(session),
          form.reason
        ),

      success: "Training booking cancelled successfully.",
    });
  }

  if (resource.loading) {
    return <LoadingState />;
  }

  if (resource.error) {
    return (
      <ErrorState
        message={resource.error}
        onRetry={refresh}
      />
    );
  }

  return (
    <ManagementPage>

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div>
          <h2 className="font-heading text-2xl font-bold">
            My Training
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Practice virtually. Learn confidently.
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

      </div>

      <SuccessMessage message={message} />

      {/* TRAINING STATISTICS */}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">

        <ManagementStat
          title="Available credits"
          value={credits?.available}
          icon={Monitor}
          tone="accent"
        />

        <ManagementStat
          title="Upcoming sessions"
          value={dashboard?.upcomingSessions}
          icon={CalendarDays}
        />

        <ManagementStat
          title="Passed assessments"
          value={dashboard?.totalPassed}
          icon={CheckCircle2}
          tone="success"
        />

        <ManagementStat
          title="Average theory score"
          value={
            dashboard?.averageTheoryScore == null
              ? "—"
              : `${dashboard.averageTheoryScore}%`
          }
          icon={GraduationCap}
        />

      </div>

      {/* SIMULATOR CREDITS */}

      <CreditProgress credits={credits} />

      {/* NEXT SESSION */}

      {dashboard?.nextSession && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#16181D] p-5 text-white">

          <div>
            <p className="text-xs font-semibold text-[#FFB800]">
              Next training session
            </p>

            <h3 className="mt-2 font-heading text-lg font-bold">
              {dashboard.nextSession.title}
            </h3>

            <p className="mt-2 text-sm text-white/60">
              {dateTimeIST(
                dashboard.nextSession.startTime
              )}
            </p>

            <p className="mt-1 text-sm text-white/60">
              {dashboard.nextSession.location}
            </p>
          </div>

          <CalendarDays
            size={32}
            className="text-[#FFB800]"
          />

        </div>
      )}

      {/* TRAINING TYPE FILTER */}

      <div className="flex flex-wrap gap-2">

        {[
          ["simulator", "Simulator sessions", Monitor],
          ["theory", "Theory classes", BookOpen],
        ].map(([value, label, Icon]) => (
          <button
            key={value}
            type="button"
            onClick={() => setSessionType(value)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
              sessionType === value
                ? "bg-[#16181D] text-white"
                : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
            }`}
          >
            <Icon size={18} />
            {label}
          </button>
        ))}

      </div>

      {/* AVAILABLE / MY BOOKINGS */}

      <div className="flex gap-5 border-b border-gray-200">

        {[
          ["available", "Available sessions"],
          ["booked", "My bookings"],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            className={`relative px-2 py-3 text-sm font-semibold ${
              tab === value
                ? "text-[#16181D]"
                : "text-gray-500"
            }`}
          >
            {label}

            {tab === value && (
              <Motion.span
                layoutId="learner-training-tab"
                className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-[#FFB800]"
                transition={{ duration: 0.2 }}
              />
            )}
          </button>
        ))}

      </div>

      {/* AVAILABLE SESSIONS */}

      {tab === "available" && (
        <>
          {enrollment?.status !== "active" ? (
            <EmptyState title="An active enrollment is required to book training." />
          ) : sessionType === "simulator" &&
            !enrollment.canBookSimulator ? (
            <EmptyState title="No available simulator credits. You can still check theory classes." />
          ) : available.loading ? (
            <LoadingState />
          ) : available.error ? (
            <ErrorState
              message={available.error}
              onRetry={refresh}
            />
          ) : available.data?.length ? (
            <div className="grid gap-4 lg:grid-cols-2">

              {available.data.map((session) => (
                <AvailableSessionCard
                  key={recordId(session)}
                  session={session}
                  onBook={handleBook}
                  disabled={Boolean(action)}
                />
              ))}

            </div>
          ) : (
            <EmptyState title="No available training sessions found." />
          )}
        </>
      )}

      {/* MY BOOKINGS */}

      {tab === "booked" && (
        mySessions.length ? (
          <div className="grid gap-4 lg:grid-cols-2">

            {mySessions.map((session) => (
              <MyTrainingCard
                key={recordId(session)}
                session={session}
                onCancel={handleCancel}
              />
            ))}

          </div>
        ) : (
          <EmptyState title="You have not booked any training sessions for this course." />
        )
      )}

      {/* ACTION DIALOG */}

      {action && (
        <ManagementDialog
          action={action}
          onClose={() => setAction(null)}
          onSuccess={(success) => {
            setAction(null);
            setMessage(success);
            refresh();
          }}
        />
      )}

    </ManagementPage>
  );
}