import {
  useEffect,
  useState,
} from "react";

import {
  CalendarDays,
  CalendarOff,
  CheckCircle2,
  Clock3,
  LayoutDashboard,
  Monitor,
  UserRound,
} from "lucide-react";

import {
  getAuthSession,
} from "../../auth/services/api.js";

import useApiResource from "../../dashboard/hooks/useApiResource.js";

import {
  portalId,
  dateIST,
  dateTimeIST,
  statusLabel,
  getInstructorPortal,
  startAssignedLesson,
  completeAssignedLesson,
  markLearnerAbsent,
  saveInstructorRemarks,
  submitInstructorLeave,
} from "../services/portalApi.js";

import {
  PortalShell,
  PortalCard,
  PortalStat,
  PortalBadge,
  PortalMessage,
  PortalErrors,
  PortalLoading,
  PortalEmpty,
  PortalField,
  inputClass,
  primaryButton,
  secondaryButton,
} from "../components/PortalUI.jsx";

import InstructorTraining from "../components/InstructorTraining.jsx";

// ========================================
// NAVIGATION
// ========================================

const tabs = [
  {
    id: "overview",
    label: "Overview",
    icon: LayoutDashboard,
  },
  {
    id: "lessons",
    label: "Assigned lessons",
    icon: CalendarDays,
  },
  {
    id: "training",
    label: "Training sessions",
    icon: Monitor,
  },
  {
    id: "leave",
    label: "Leave management",
    icon: CalendarOff,
  },
  {
    id: "profile",
    label: "My profile",
    icon: UserRound,
  },
];

// ========================================
// PRACTICAL LESSON ACTIONS
// ========================================

function AssignedLesson({
  lesson,
  now,
  onSuccess,
}) {
  const [action, setAction] = useState("");

  const [remarks, setRemarks] = useState(
    lesson.instructorRemarks || ""
  );

  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");

  const start = new Date(
    lesson.startTime
  ).getTime();

  const end = new Date(
    lesson.endTime
  ).getTime();

  const disrupted = Boolean(
    lesson.currentDisruption ||
      (
        lesson.disruptionStatus &&
        lesson.disruptionStatus !== "none"
      )
  );

  const actions = [];

  if (!disrupted) {
    if (
      lesson.status === "scheduled" &&
      now >= start &&
      now < end
    ) {
      actions.push({
        id: "start",
        label: "Start lesson",
      });
    }

    if (
      lesson.status === "scheduled" &&
      now >= end
    ) {
      actions.push({
        id: "absent",
        label: "Mark absent",
      });
    }

    if (lesson.status === "in_progress") {
      actions.push({
        id: "complete",
        label: "Complete lesson",
      });
    }
  }

  if (
    ["in_progress", "completed"].includes(
      lesson.status
    )
  ) {
    actions.push({
      id: "remarks",
      label: "Update remarks",
    });
  }

  const actionAvailable = actions.some(
    (item) => item.id === action
  );

  async function handleAction(event) {
    event.preventDefault();

    if (busy || !actionAvailable) return;

    setBusy(true);
    setError("");

    try {
      const id = portalId(lesson);

      switch (action) {
        case "start":
          await startAssignedLesson(id);
          break;

        case "complete":
          await completeAssignedLesson(
            id,
            remarks.trim()
          );
          break;

        case "absent":
          await markLearnerAbsent(id);
          break;

        case "remarks":
          await saveInstructorRemarks(
            id,
            remarks.trim()
          );
          break;

        default:
          throw new Error(
            "Invalid lesson action."
          );
      }

      setAction("");

      onSuccess("Lesson updated successfully.");

    } catch (err) {
      setError(
        err.message || "Unable to update lesson."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-[#E5E7EB] p-4">

      <div className="flex items-start justify-between gap-3">

        <div>

          <h3 className="font-semibold">
            {lesson.learner?.name || "Learner"}
          </h3>

          <p className="mt-1 text-xs text-[#6B7280]">
            {dateTimeIST(lesson.startTime)}
          </p>

        </div>

        <PortalBadge status={lesson.status} />

      </div>

      <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F8F9FB] p-3 text-sm">

        <div>

          <p className="text-xs text-[#6B7280]">
            Duration
          </p>

          <p className="mt-1 font-semibold">
            {lesson.durationMins} minutes
          </p>

        </div>

        <div>

          <p className="text-xs text-[#6B7280]">
            Vehicle
          </p>

          <p className="mt-1 font-semibold">
            {lesson.vehicle?.registrationNumber ||
              "Unavailable"}
          </p>

        </div>

      </div>

      {disrupted && (
        <PortalMessage message="This lesson has an unresolved disruption. Contact school management." />
      )}

      {lesson.instructorRemarks && (
        <p className="text-sm leading-relaxed text-[#6B7280]">
          {lesson.instructorRemarks}
        </p>
      )}

      {actions.length > 0 && (
        <div className="flex flex-wrap gap-2">

          {actions.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={busy}
              onClick={() => {
                setAction(item.id);
                setError("");
              }}
              className={
                action === item.id
                  ? primaryButton
                  : secondaryButton
              }
            >
              {item.label}
            </button>
          ))}

        </div>
      )}

      {actionAvailable && (
        <form
          onSubmit={handleAction}
          className="space-y-3 border-t border-[#E5E7EB] pt-4"
        >

          <fieldset
            disabled={busy}
            className="space-y-3"
          >

            {["complete", "remarks"].includes(
              action
            ) && (
              <PortalField label="Instructor remarks">

                <textarea
                  rows={3}
                  value={remarks}
                  required={action === "remarks"}
                  className={inputClass}
                  onChange={(event) =>
                    setRemarks(event.target.value)
                  }
                  placeholder="Describe the learner's performance"
                />

              </PortalField>
            )}

            {action === "absent" && (
              <PortalMessage message="Marking the learner absent forfeits their reserved lesson credit." />
            )}

            {action === "complete" && (
              <p className="text-xs text-[#6B7280]">
                Completing the lesson consumes the reserved lesson credit.
              </p>
            )}

            <PortalMessage message={error} />

            <div className="flex flex-wrap gap-2">

              <button
                type="submit"
                disabled={
                  action === "remarks" &&
                  !remarks.trim()
                }
                className={primaryButton}
              >
                {busy
                  ? "Updating..."
                  : "Confirm action"}
              </button>

              <button
                type="button"
                onClick={() => setAction("")}
                className={secondaryButton}
              >
                Cancel
              </button>

            </div>

          </fieldset>

        </form>
      )}

    </div>
  );
}

// ========================================
// LEAVE MANAGEMENT
// ========================================

function LeaveManagement({
  profile,
  onSuccess,
}) {
  const [form, setForm] = useState({
    type: "casual",
    startDate: "",
    endDate: "",
    reason: "",
  });

  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (busy || profile.status !== "active") {
      return;
    }

    setBusy(true);
    setError("");

    try {
      await submitInstructorLeave(
        portalId(profile),
        form
      );

      setForm({
        type: "casual",
        startDate: "",
        endDate: "",
        reason: "",
      });

      onSuccess(
        "Leave application submitted for approval."
      );

    } catch (err) {
      setError(
        err.message || "Leave application failed."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">

      <PortalCard
        title="Apply for leave"
        description="Send a leave request to school management."
      >

        {profile.status !== "active" ? (
          <PortalEmpty message="Your instructor profile must be active before applying for leave." />
        ) : (
          <form onSubmit={handleSubmit}>

            <fieldset
              disabled={busy}
              className="space-y-4"
            >

              <PortalField label="Leave type">

                <select
                  name="type"
                  value={form.type}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="casual">Casual</option>
                  <option value="sick">Sick</option>
                  <option value="emergency">Emergency</option>
                  <option value="other">Other</option>
                </select>

              </PortalField>

              <PortalField label="Start date and time (IST)">

                <input
                  required
                  name="startDate"
                  type="datetime-local"
                  value={form.startDate}
                  onChange={handleChange}
                  className={inputClass}
                />

              </PortalField>

              <PortalField label="End date and time (IST)">

                <input
                  required
                  name="endDate"
                  type="datetime-local"
                  value={form.endDate}
                  onChange={handleChange}
                  className={inputClass}
                />

              </PortalField>

              <PortalField label="Reason">

                <textarea
                  name="reason"
                  required
                  maxLength={500}
                  rows={3}
                  value={form.reason}
                  onChange={handleChange}
                  className={inputClass}
                />

              </PortalField>

              <PortalMessage message={error} />

              <button
                type="submit"
                className={`${primaryButton} w-full`}
              >
                {busy
                  ? "Submitting..."
                  : "Submit leave request"}
              </button>

            </fieldset>

          </form>
        )}

      </PortalCard>

      <PortalCard title="My leave requests">

        {profile.leaves?.length ? (
          <div className="space-y-3">

            {[...profile.leaves]
              .reverse()
              .map((leave) => (
                <div
                  key={portalId(leave)}
                  className="rounded-xl border border-[#E5E7EB] p-4"
                >

                  <div className="flex items-center justify-between gap-3">

                    <p className="text-sm font-semibold">
                      {statusLabel(leave.type)} leave
                    </p>

                    <PortalBadge status={leave.status} />

                  </div>

                  <p className="mt-3 text-xs text-[#6B7280]">
                    {dateTimeIST(leave.startDate)}
                    {" — "}
                    {dateTimeIST(leave.endDate)}
                  </p>

                  {leave.reason && (
                    <p className="mt-2 text-sm">
                      {leave.reason}
                    </p>
                  )}

                </div>
              ))}

          </div>
        ) : (
          <PortalEmpty message="No leave requests submitted." />
        )}

      </PortalCard>

    </div>
  );
}

// ========================================
// INSTRUCTOR PROFILE
// ========================================

function InstructorProfile({ profile }) {
  const fields = [
    ["Full name", profile.user?.name],

    ["Employee ID", profile.employeeId],

    ["Email", profile.user?.email],

    ["Phone", profile.user?.phone],

    ["Shift", statusLabel(profile.shift)],

    [
      "Working hours",
      profile.workingHours
        ? `${profile.workingHours.startTime} – ${profile.workingHours.endTime}`
        : "—",
    ],

    [
      "Vehicle types",
      profile.vehicleTypes
        ?.map(statusLabel)
        .join(", "),
    ],

    [
      "Simulator qualification",
      profile.canTeachSimulator
        ? "Qualified"
        : "Not qualified",
    ],

    [
      "Experience",
      profile.experienceYears != null
        ? `${profile.experienceYears} years`
        : "—",
    ],

    [
      "Weekly offs",
      profile.weeklyOffs
        ?.map(statusLabel)
        .join(", ") || "None recorded",
    ],

    [
      "Languages",
      profile.languages?.join(", "),
    ],

    [
      "Driving licence expiry",
      dateIST(
        profile.drivingLicence?.expiryDate
      ),
    ],
  ];

  return (
    <PortalCard title="Instructor profile">

      <div className="mb-5 flex items-center gap-4 rounded-xl bg-[#F8F9FB] p-5">

        <div className="grid h-14 w-14 place-items-center rounded-xl bg-[#16181D] text-white">
          <UserRound size={27} />
        </div>

        <div className="flex-1">

          <p className="font-heading font-bold">
            {profile.user?.name || "Instructor"}
          </p>

          <p className="mt-1 text-sm text-[#6B7280]">
            {profile.employeeId}
          </p>

        </div>

        <PortalBadge status={profile.status} />

      </div>

      <div className="grid gap-4 sm:grid-cols-2">

        {fields.map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl border border-[#E5E7EB] p-4"
          >

            <p className="text-xs text-[#6B7280]">
              {label}
            </p>

            <p className="mt-2 text-sm font-semibold">
              {value || "—"}
            </p>

          </div>
        ))}

      </div>

    </PortalCard>
  );
}

// ========================================
// MAIN INSTRUCTOR PORTAL
// ========================================

export default function InstructorPortal() {
  const user = getAuthSession();

  const [tab, setTab] = useState("overview");

  const [filter, setFilter] = useState("today");

  const [notice, setNotice] = useState("");

  const [now, setNow] = useState(Date.now());

  const {
    data,
    loading,
    error,
    refresh,
  } = useApiResource(getInstructorPortal);

  useEffect(() => {
    const timer = window.setInterval(
      () => setNow(Date.now()),
      15000
    );

    return () => window.clearInterval(timer);
  }, []);

  const profile = data?.profile;

  const lessons = data?.lessons || [];

  const todayLessons = lessons.filter(
    (lesson) =>
      dateIST(lesson.startTime) === dateIST(now)
  );

  const scheduled = todayLessons.filter(
    (lesson) => lesson.status === "scheduled"
  ).length;

  const completed = todayLessons.filter(
    (lesson) => lesson.status === "completed"
  ).length;

  const inProgress = todayLessons.filter(
    (lesson) => lesson.status === "in_progress"
  ).length;

  const visibleLessons =
    tab === "overview" || filter === "today"
      ? todayLessons
      : filter === "upcoming"
        ? lessons.filter(
            (lesson) =>
              lesson.status === "scheduled" &&
              new Date(
                lesson.startTime
              ).getTime() > now
          )
        : lessons;

  function handleSuccess(message) {
    setNotice(message);
    refresh();
  }

  return (
    <PortalShell
      title={`Welcome, ${
        user?.name?.split(" ")[0] || "Instructor"
      }`}
      description="Manage your assigned sessions and teaching schedule."
      roleLabel="Instructor portal"
      tabs={tabs}
      activeTab={tab}
      onTabChange={setTab}
      onRefresh={refresh}
      loading={loading}
    >

      <PortalMessage
        message={notice}
        success
      />

      <PortalMessage message={error} />

      <PortalErrors errors={data?.errors} />

      {loading && !data ? (
        <PortalLoading />
      ) : (
        <>

          {/* OVERVIEW */}

          {tab === "overview" && (
            <>

              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">

                <PortalStat
                  label="Today's lessons"
                  value={
                    data?.lessons
                      ? todayLessons.length
                      : null
                  }
                  icon={CalendarDays}
                />

                <PortalStat
                  label="Scheduled"
                  value={
                    data?.lessons
                      ? scheduled
                      : null
                  }
                  icon={Clock3}
                />

                <PortalStat
                  label="In progress"
                  value={
                    data?.lessons
                      ? inProgress
                      : null
                  }
                  icon={LayoutDashboard}
                />

                <PortalStat
                  label="Completed"
                  value={
                    data?.lessons
                      ? completed
                      : null
                  }
                  icon={CheckCircle2}
                />

              </div>

              {profile && (
                <PortalCard title="Your working schedule">

                  <div className="flex flex-wrap items-center justify-between gap-4">

                    <div>

                      <p className="text-sm text-[#6B7280]">
                        {statusLabel(profile.shift)}
                      </p>

                      <p className="mt-2 font-heading text-xl font-bold">
                        {profile.workingHours?.startTime || "—"}
                        {" – "}
                        {profile.workingHours?.endTime || "—"}
                      </p>

                    </div>

                    <PortalBadge status={profile.status} />

                  </div>

                </PortalCard>
              )}

              {/* TRAINING QUICK ACCESS */}

              <button
                type="button"
                onClick={() => setTab("training")}
                className="flex w-full items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 text-left transition hover:border-[#FFB800] hover:shadow-sm"
              >

                <div className="flex items-center gap-4">

                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#16181D] text-[#FFB800]">
                    <Monitor size={24} />
                  </div>

                  <div>

                    <h3 className="font-heading font-bold">
                      Simulator & Theory Training
                    </h3>

                    <p className="mt-1 text-xs text-gray-500">
                      View assigned sessions and record assessments.
                    </p>

                  </div>

                </div>

                <span className="text-sm font-semibold text-[#16181D]">
                  View →
                </span>

              </button>

            </>
          )}

          {/* PRACTICAL LESSONS */}

          {["overview", "lessons"].includes(tab) && (
            <PortalCard
              title={
                tab === "overview"
                  ? "Today's assigned lessons"
                  : "My assigned lessons"
              }
            >

              {tab === "lessons" && (
                <select
                  aria-label="Filter assigned lessons"
                  value={filter}
                  onChange={(event) =>
                    setFilter(event.target.value)
                  }
                  className={`${inputClass} mb-5 max-w-xs`}
                >

                  <option value="today">
                    Today
                  </option>

                  <option value="upcoming">
                    Upcoming lessons
                  </option>

                  <option value="all">
                    All assigned lessons
                  </option>

                </select>
              )}

              {!data?.lessons ? (
                <PortalEmpty message="Assigned lessons could not be loaded." />
              ) : visibleLessons.length ? (
                <div className="grid gap-4 md:grid-cols-2">

                  {visibleLessons.map((lesson) => (
                    <AssignedLesson
                      key={portalId(lesson)}
                      lesson={lesson}
                      now={now}
                      onSuccess={handleSuccess}
                    />
                  ))}

                </div>
              ) : (
                <PortalEmpty message="No assigned lessons for this period." />
              )}

            </PortalCard>
          )}

          {/* SIMULATOR AND THEORY TRAINING */}

          {tab === "training" && (
            <InstructorTraining
              lessons={lessons}
              onRefresh={refresh}
            />
          )}

          {/* LEAVE MANAGEMENT */}

          {tab === "leave" && (
            profile ? (
              <LeaveManagement
                profile={profile}
                onSuccess={handleSuccess}
              />
            ) : (
              <PortalEmpty message="Instructor profile unavailable." />
            )
          )}

          {/* INSTRUCTOR PROFILE */}

          {tab === "profile" && (
            profile ? (
              <InstructorProfile profile={profile} />
            ) : (
              <PortalEmpty message="Instructor profile unavailable." />
            )
          )}

        </>
      )}

    </PortalShell>
  );
}