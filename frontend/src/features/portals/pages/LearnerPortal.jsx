import {
  useCallback,
  useState,
} from "react";

import {
  BookOpen,
  CalendarDays,
  Clock3,
  CreditCard,
  Gauge,
  IdCard,
  LayoutDashboard,
} from "lucide-react";

import {
  getAuthSession,
} from "../../auth/services/api.js";

import useApiResource from "../../dashboard/hooks/useApiResource.js";

import {
  getExpiry,
} from "../../dashboard/services/rtoApi.js";

import {
  portalId,
  courseName,
  dateIST,
  dateTimeIST,
  todayIST,
  money,
  statusLabel,
  getLearnerPortal,
  getMyEnrollmentDetails,
  getAvailableSlots,
  bookMyLesson,
  cancelMyLesson,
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
  PortalProgress,
  PortalField,
  inputClass,
  primaryButton,
  secondaryButton,
} from "../components/PortalUI.jsx";

const tabs = [
  {
    id: "overview",
    label: "Overview",
    icon: LayoutDashboard,
  },
  {
    id: "lessons",
    label: "My lessons",
    icon: CalendarDays,
  },
  {
    id: "progress",
    label: "Progress",
    icon: Gauge,
  },
  {
    id: "payments",
    label: "Payments",
    icon: CreditCard,
  },
  {
    id: "licence",
    label: "Licence",
    icon: IdCard,
  },
];

// ========================================
// BOOKING FORM
// ========================================

function BookingPanel({
  enrollment,
  onSuccess,
}) {
  const [date, setDate] = useState(todayIST());
  const [gender, setGender] = useState("any");
  const [slots, setSlots] = useState([]);
  const [selectedTime, setSelectedTime] =
    useState("");
  const [searched, setSearched] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const canBook =
    enrollment.status === "active" &&
    enrollment.practicalCredits?.available > 0;

  function resetSlots() {
    setSlots([]);
    setSelectedTime("");
    setSearched(false);
    setError("");
  }

  async function handleSearch() {
    if (busy || !canBook || !date) return;

    setBusy("search");
    resetSlots();

    try {
      const result = await getAvailableSlots({
        enrollmentId: portalId(enrollment),
        date,
        instructorGender: gender,
      });

      setSlots(result);
      setSearched(true);
    } catch (err) {
      setError(err.message || "Unable to load slots.");
    } finally {
      setBusy("");
    }
  }

  async function handleBooking(event) {
    event.preventDefault();

    if (!selectedTime || busy || !canBook) {
      return;
    }

    setBusy("book");
    setError("");

    try {
      await bookMyLesson({
        enrollmentId: portalId(enrollment),
        startTime: selectedTime,
        instructorGender: gender,
      });

      resetSlots();

      onSuccess("Lesson booked successfully.");
    } catch (err) {
      resetSlots();

      setError(
        err.message || "That slot could not be booked."
      );
    } finally {
      setBusy("");
    }
  }

  return (
    <PortalCard
      title="Book your next lesson"
      description="Find available sessions and choose your time."
    >
      {!canBook ? (
        <PortalEmpty message="An active enrollment with available lesson credits is required." />
      ) : (
        <form onSubmit={handleBooking}>
          <fieldset
            disabled={Boolean(busy)}
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <PortalField label="Preferred date">
                <input
                  type="date"
                  required
                  min={todayIST()}
                  value={date}
                  className={inputClass}
                  onChange={(event) => {
                    setDate(event.target.value);
                    resetSlots();
                  }}
                />
              </PortalField>

              <PortalField label="Instructor preference">
                <select
                  value={gender}
                  className={inputClass}
                  onChange={(event) => {
                    setGender(event.target.value);
                    resetSlots();
                  }}
                >
                  <option value="any">
                    Any instructor
                  </option>

                  <option value="female">
                    Female instructor
                  </option>

                  <option value="male">
                    Male instructor
                  </option>

                  <option value="other">
                    Other
                  </option>
                </select>
              </PortalField>
            </div>

            <button
              type="button"
              onClick={handleSearch}
              disabled={!date}
              className={secondaryButton}
            >
              {busy === "search"
                ? "Checking availability..."
                : "Find available slots"}
            </button>

            {searched && slots.length === 0 && (
              <PortalEmpty message="No available slots found for this date. Try another day." />
            )}

            {slots.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {slots.map((slot) => (
                  <button
                    type="button"
                    key={slot.startTime}
                    aria-pressed={
                      selectedTime === slot.startTime
                    }
                    onClick={() =>
                      setSelectedTime(slot.startTime)
                    }
                    className={`rounded-xl border p-3 text-left text-xs transition ${
                      selectedTime === slot.startTime
                        ? "border-[#FFB800] bg-[#FFB800]/10"
                        : "border-[#E5E7EB] hover:border-[#FFB800]"
                    }`}
                  >
                    <p className="font-semibold">
                      {dateTimeIST(slot.startTime)}
                    </p>

                    <p className="mt-1 text-[#6B7280]">
                      {slot.durationMins} min
                    </p>
                  </button>
                ))}
              </div>
            )}

            <PortalMessage message={error} />

            {selectedTime && (
              <button
                type="submit"
                className={`${primaryButton} w-full`}
              >
                {busy === "book"
                  ? "Booking lesson..."
                  : "Confirm lesson booking"}
              </button>
            )}
          </fieldset>
        </form>
      )}
    </PortalCard>
  );
}

// ========================================
// LEARNER LESSON CARD
// ========================================

function MyLessonCard({ lesson, onSuccess }) {
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const future =
    new Date(lesson.startTime).getTime() >
    Date.now();

  const canCancel =
    future &&
    lesson.status === "scheduled" &&
    !lesson.currentDisruption &&
    (!lesson.disruptionStatus ||
      lesson.disruptionStatus === "none");

  async function handleCancel(event) {
    event.preventDefault();

    if (!reason.trim() || busy) return;

    setBusy(true);
    setError("");

    try {
      await cancelMyLesson(
        portalId(lesson),
        reason.trim()
      );

      setCancelling(false);
      onSuccess("Lesson cancelled successfully.");
    } catch (err) {
      setError(err.message || "Cancellation failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border border-[#E5E7EB] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold">
            {dateTimeIST(lesson.startTime)}
          </p>

          <p className="mt-1 text-xs text-[#6B7280]">
            {lesson.durationMins} minutes ·{" "}
            {statusLabel(lesson.vehicleType)}
          </p>
        </div>

        <PortalBadge status={lesson.status} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-xs text-[#6B7280]">
            Instructor
          </p>

          <p className="mt-1 font-medium">
            {lesson.instructor?.user?.name ||
              lesson.instructor?.employeeId ||
              "Not available"}
          </p>
        </div>

        <div>
          <p className="text-xs text-[#6B7280]">
            Vehicle
          </p>

          <p className="mt-1 font-medium">
            {lesson.vehicle?.registrationNumber ||
              "Not available"}
          </p>
        </div>
      </div>

      {lesson.instructorRemarks && (
        <p className="mt-4 rounded-lg bg-[#F8F9FB] p-3 text-sm text-[#6B7280]">
          {lesson.instructorRemarks}
        </p>
      )}

      {canCancel && !cancelling && (
        <button
          type="button"
          onClick={() => setCancelling(true)}
          className="mt-4 text-xs font-semibold text-[#E5484D] underline"
        >
          Cancel lesson
        </button>
      )}

      {cancelling && (
        <form
          onSubmit={handleCancel}
          className="mt-4 space-y-3 border-t border-[#E5E7EB] pt-4"
        >
          <PortalMessage message="Cancelling less than 3 hours before the scheduled start forfeits the reserved lesson credit." />

          <PortalField label="Cancellation reason">
            <textarea
              required
              rows={2}
              value={reason}
              onChange={(event) =>
                setReason(event.target.value)
              }
              className={inputClass}
              disabled={busy}
            />
          </PortalField>

          <PortalMessage message={error} />

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={busy || !reason.trim()}
              className="rounded-lg bg-[#E5484D] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {busy
                ? "Cancelling..."
                : "Confirm cancellation"}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => setCancelling(false)}
              className={secondaryButton}
            >
              Keep lesson
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

// ========================================
// PROGRESS PANEL
// ========================================

function ProgressPanel({ progress }) {
  return (
    <PortalCard
      title="Driving skill progress"
      description="Instructor-recorded training assessments"
    >
      {!progress ? (
        <PortalEmpty message="Progress data is unavailable." />
      ) : (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-[#F8F9FB] p-4">
              <p className="text-xs text-[#6B7280]">
                Latest assessment score
              </p>

              <p className="mt-2 font-heading text-2xl font-bold">
                {progress.performance?.latestScore ??
                  "Not assessed"}
              </p>
            </div>

            <div className="rounded-xl bg-[#F8F9FB] p-4">
              <p className="text-xs text-[#6B7280]">
                Training recommendation
              </p>

              <p className="mt-2 text-sm font-semibold">
                {statusLabel(
                  progress.readiness?.recommendation ||
                    "not_assessed"
                )}
              </p>
            </div>
          </div>

          {!progress.skillSummary?.length ? (
            <PortalEmpty message="No driving skills have been assessed yet." />
          ) : (
            progress.skillSummary.map((skill) => (
              <div key={skill.skill}>
                <div className="mb-2 flex justify-between gap-3 text-sm">
                  <span className="font-medium">
                    {statusLabel(skill.skill)}
                  </span>

                  <span>
                    {skill.latestRating}/5
                  </span>
                </div>

                <PortalProgress
                  value={
                    (skill.latestRating / 5) * 100
                  }
                />
              </div>
            ))
          )}

          {progress.latestFeedback && (
            <div className="rounded-xl border border-[#E5E7EB] p-4">
              <h3 className="font-semibold">
                Latest instructor feedback
              </h3>

              <p className="mt-2 text-sm text-[#6B7280]">
                {progress.latestFeedback.feedback ||
                  "No written feedback."}
              </p>

              {progress.latestFeedback.nextLessonFocus && (
                <p className="mt-3 text-sm font-medium">
                  Next lesson focus:{" "}
                  {progress.latestFeedback.nextLessonFocus}
                </p>
              )}
            </div>
          )}

          <p className="text-xs text-[#6B7280]">
            Training readiness is an internal assessment,
            not official RTO approval.
          </p>
        </div>
      )}
    </PortalCard>
  );
}

// ========================================
// MAIN LEARNER PORTAL
// ========================================

export default function LearnerPortal() {
  const user = getAuthSession();

  const [tab, setTab] = useState("overview");
  const [selectedId, setSelectedId] = useState("");
  const [notice, setNotice] = useState("");

  const {
    data,
    loading,
    error,
    refresh,
  } = useApiResource(getLearnerPortal);

  const enrollments = data?.enrollments || [];

  const enrollment =
    enrollments.find(
      (item) => portalId(item) === selectedId
    ) ||
    enrollments.find(
      (item) => item.status === "active"
    ) ||
    enrollments[0];

  const enrollmentId = portalId(enrollment);

  const detailLoader = useCallback(
    (signal) =>
      enrollmentId
        ? getMyEnrollmentDetails(
            enrollmentId,
            signal
          )
        : Promise.resolve(null),
    [enrollmentId]
  );

  const detailResource =
    useApiResource(detailLoader);

  const details =
    detailResource.data?.enrollmentId === enrollmentId
      ? detailResource.data
      : null;

  const lessons = (data?.lessons || []).filter(
    (lesson) =>
      portalId(lesson.enrollment) === enrollmentId
  );

  const credits = enrollment?.practicalCredits;

  const completion = credits?.total
    ? Math.round(
        (credits.completed / credits.total) * 100
      )
    : 0;

  function refreshAll() {
    refresh();
    detailResource.refresh();
  }

  function handleSuccess(message) {
    setNotice(message);
    refreshAll();
  }

  const licence = details?.licence;

  const expiry = licence
    ? getExpiry(licence)
    : null;

  return (
    <PortalShell
      title={`Welcome, ${
        user?.name?.split(" ")[0] || "Learner"
      }`}
      description="Manage your driving journey, lessons and progress."
      roleLabel="Learner portal"
      tabs={tabs}
      activeTab={tab}
      onTabChange={setTab}
      loading={loading || detailResource.loading}
      onRefresh={refreshAll}
    >
      <PortalMessage
        message={notice}
        success
      />

      <PortalMessage message={error} />

      <PortalErrors errors={data?.errors} />

      {loading && !data ? (
        <PortalLoading />
      ) : !enrollment ? (
        <PortalCard title="My enrollment">
          <PortalEmpty
            message={
              data?.enrollments === null
                ? "Enrollment data is unavailable."
                : "No course enrollment found. Contact your driving school to complete admission."
            }
          />
        </PortalCard>
      ) : (
        <>
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
            <PortalField label="Your selected course">
              <select
                className={inputClass}
                value={enrollmentId}
                onChange={(event) =>
                  setSelectedId(event.target.value)
                }
              >
                {enrollments.map((item) => (
                  <option
                    key={portalId(item)}
                    value={portalId(item)}
                  >
                    {courseName(item)} ·{" "}
                    {statusLabel(item.status)}
                  </option>
                ))}
              </select>
            </PortalField>
          </div>

          {tab === "overview" && (
            <>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <PortalStat
                  label="Lessons completed"
                  value={credits?.completed}
                  icon={CheckCircleIcon}
                />

                <PortalStat
                  label="Available credits"
                  value={credits?.available}
                  icon={BookOpen}
                />

                <PortalStat
                  label="Reserved lessons"
                  value={credits?.reserved}
                  icon={CalendarDays}
                />

                <PortalStat
                  label="Outstanding fee"
                  value={money(
                    Math.max(
                      0,
                      enrollment.totalFeePaise -
                        enrollment.paidAmountPaise
                    )
                  )}
                  icon={CreditCard}
                />
              </div>

              <PortalCard title={courseName(enrollment)}>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-sm font-medium">
                    Lesson {credits?.completed ?? "—"} of{" "}
                    {credits?.total ?? "—"}
                  </p>

                  <PortalBadge
                    status={enrollment.status}
                  />
                </div>

                <PortalProgress value={completion} />

                <p className="mt-3 text-xs text-[#6B7280]">
                  {completion}% of practical credits
                  completed
                </p>
              </PortalCard>

              <BookingPanel
                key={enrollmentId}
                enrollment={enrollment}
                onSuccess={handleSuccess}
              />
            </>
          )}

          {tab === "lessons" && (
            <>
              <BookingPanel
                key={enrollmentId}
                enrollment={enrollment}
                onSuccess={handleSuccess}
              />

              <PortalCard title="My lesson schedule">
                {data?.lessons === null ? (
                  <PortalEmpty message="Lesson schedule unavailable." />
                ) : lessons.length ? (
                  <div className="grid gap-3 md:grid-cols-2">
                    {lessons.map((lesson) => (
                      <MyLessonCard
                        key={portalId(lesson)}
                        lesson={lesson}
                        onSuccess={handleSuccess}
                      />
                    ))}
                  </div>
                ) : (
                  <PortalEmpty message="No lessons booked for this course." />
                )}
              </PortalCard>
            </>
          )}

          {["progress", "payments", "licence"].includes(
            tab
          ) && (
            <>
              <PortalMessage
                message={detailResource.error}
              />

              <PortalErrors
                errors={details?.errors}
              />

              {detailResource.loading && !details ? (
                <PortalLoading />
              ) : (
                <>
                  {tab === "progress" && (
                    <ProgressPanel
                      progress={details?.progress}
                    />
                  )}

                  {tab === "payments" && (
                    <PortalCard title="Payment history">
                      {!details?.payments ? (
                        <PortalEmpty message="Payment history unavailable." />
                      ) : (
                        <div className="space-y-4">
                          <div className="grid gap-3 sm:grid-cols-3">
                            {[
                              [
                                "Total fee",
                                details.payments.summary
                                  ?.totalFeePaise,
                              ],
                              [
                                "Paid",
                                details.payments.summary
                                  ?.paidAmountPaise,
                              ],
                              [
                                "Outstanding",
                                details.payments.summary
                                  ?.dueAmountPaise,
                              ],
                            ].map(([label, value]) => (
                              <div
                                key={label}
                                className="rounded-xl bg-[#F8F9FB] p-4"
                              >
                                <p className="text-xs text-[#6B7280]">
                                  {label}
                                </p>

                                <p className="mt-2 font-heading text-xl font-bold">
                                  {money(value)}
                                </p>
                              </div>
                            ))}
                          </div>

                          {details.payments.payments
                            ?.length ? (
                            details.payments.payments.map(
                              (payment) => (
                                <div
                                  key={portalId(payment)}
                                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] p-4"
                                >
                                  <div>
                                    <p className="text-sm font-semibold">
                                      {payment.receiptNumber}
                                    </p>

                                    <p className="mt-1 text-xs text-[#6B7280]">
                                      {statusLabel(
                                        payment.paymentMethod
                                      )}
                                      {" · "}
                                      {dateIST(payment.paidAt)}
                                    </p>
                                  </div>

                                  <p className="font-semibold">
                                    {money(
                                      payment.amountPaise
                                    )}
                                  </p>

                                  <PortalBadge
                                    status={payment.status}
                                  />
                                </div>
                              )
                            )
                          ) : (
                            <PortalEmpty message="No payments have been recorded." />
                          )}
                        </div>
                      )}
                    </PortalCard>
                  )}

                  {tab === "licence" && (
                    <PortalCard title="My licence status">
                      {!licence ? (
                        <PortalEmpty
                          message={
                            details?.errors?.some(
                              (item) =>
                                item.key === "licence"
                            )
                              ? "Licence information unavailable."
                              : "No RTO record found for this enrollment."
                          }
                        />
                      ) : (
                        <div className="space-y-4">
                          {expiry &&
                            (expiry.warning ||
                              expiry.expired) && (
                              <PortalMessage
                                message={
                                  expiry.expired
                                    ? "Your recorded licence has expired."
                                    : `Your licence expires in ${expiry.days} days.`
                                }
                              />
                            )}

                          {[
                            [
                              "Learner licence",
                              licence.learnerLicence,
                            ],
                            [
                              "Driving licence",
                              licence.drivingLicence,
                            ],
                          ].map(([label, item]) => (
                            <div
                              key={label}
                              className="rounded-xl border border-[#E5E7EB] p-4"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <p className="font-semibold">
                                  {label}
                                </p>

                                <PortalBadge
                                  status={item.status}
                                />
                              </div>

                              <p className="mt-3 text-sm text-[#6B7280]">
                                Issue:{" "}
                                {dateIST(item.issueDate)}
                                {" · "}
                                Expiry:{" "}
                                {dateIST(item.expiryDate)}
                              </p>
                            </div>
                          ))}

                          <p className="text-sm text-[#6B7280]">
                            DL eligibility date:{" "}
                            {dateIST(
                              licence.eligibilityDate
                            )}
                          </p>
                        </div>
                      )}
                    </PortalCard>
                  )}
                </>
              )}
            </>
          )}
        </>
      )}
    </PortalShell>
  );
}

function CheckCircleIcon(props) {
  return <Gauge {...props} />;
}