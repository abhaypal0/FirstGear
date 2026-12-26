import {
  useCallback,
  useState,
} from "react";

import {
  CalendarClock,
  CalendarSearch,
  CalendarCheck,
  Clock3,
  CarFront,
  UsersRound,
  AlertTriangle,
  ShieldCheck,
  RefreshCw,
  History,
  X,
  Check,
} from "lucide-react";

import {
  motion,
  useReducedMotion,
} from "motion/react";

import {
  getAuthSession,
} from "../../auth/services/api.js";

import {
  PortalCard,
  PortalStat,
  PortalBadge,
  PortalMessage,
  PortalLoading,
  PortalEmpty,
  PortalField,
  inputClass,
  primaryButton,
  secondaryButton,
} from "../../portals/components/PortalUI.jsx";

import {
  OperationsPage,
  AnimatedRecord,
  useOperationsResource,
} from "../components/OperationsUI.jsx";

import {
  getScheduledLessons,
  getDisruptions,
  getReschedulingSlots,
  rescheduleLesson,
  getReschedulingHistory,
  respondToDisruption,
  getPrioritySlots,
  rescheduleDisruption,
  retryDisruptionRecovery,
  todayIST,
  formatDateTime,
  formatTime,
  displayLabel,
  recordId,
} from "../services/operationsApi.js";

// ========================================
// LESSON HISTORY
// ========================================

function ReschedulingHistory({ lessonId }) {
  const loader = useCallback(
    (signal) =>
      getReschedulingHistory(
        lessonId,
        signal
      ),
    [lessonId]
  );

  const {
    data,
    loading,
    error,
  } = useOperationsResource(loader);

  const history = data?.history || [];

  return (
    <div className="mt-5 rounded-xl border border-[#E5E7EB] p-4">
      <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold">
        <History size={17} />

        Rescheduling history
      </h3>

      {loading ? (
        <PortalLoading />
      ) : error ? (
        <PortalMessage message={error} />
      ) : !history.length ? (
        <PortalEmpty message="This lesson has not been rescheduled previously." />
      ) : (
        <div className="space-y-3">
          {history.map((item, index) => (
            <div
              key={
                recordId(item) ||
                `${item.rescheduledAt}-${index}`
              }
              className="rounded-xl bg-[#F6F7F9] p-3"
            >
              <p className="text-sm font-medium">
                Previous lesson:
                {" "}
                {formatDateTime(
                  item.previousStartTime
                )}
              </p>

              <p className="mt-2 text-sm text-[#6B7280]">
                {item.reason}
              </p>

              <p className="mt-2 text-xs text-[#6B7280]">
                Updated:
                {" "}
                {formatDateTime(
                  item.rescheduledAt
                )}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ========================================
// AVAILABLE SLOT SELECTOR
// ========================================

function SlotPicker({
  record,
  priority,
  onCancel,
  onSaved,
}) {
  const reducedMotion = useReducedMotion();

  const id = recordId(record);

  const [date, setDate] = useState(
    todayIST
  );

  const [searchDate, setSearchDate] =
    useState("");

  const [selectedSlot, setSelectedSlot] =
    useState("");

  const [reason, setReason] = useState("");

  const [saving, setSaving] = useState(false);

  const [submitError, setSubmitError] =
    useState("");

  const [showHistory, setShowHistory] =
    useState(false);

  const loader = useCallback(
    (signal) =>
      priority
        ? getPrioritySlots(
            id,
            searchDate,
            signal
          )
        : getReschedulingSlots(
            id,
            searchDate,
            signal
          ),
    [priority, id, searchDate]
  );

  const {
    data,
    loading,
    error,
    refresh,
  } = useOperationsResource(
    searchDate ? loader : null
  );

  const slots = data?.slots || [];

  const currentSlot = slots.find(
    (slot) =>
      slot.startTime === selectedSlot
  );

  function searchSlots() {
    if (
      !date ||
      date < todayIST()
    ) {
      setSubmitError(
        "Select today or a future date."
      );

      return;
    }

    setSelectedSlot("");
    setSubmitError("");

    if (date === searchDate) {
      refresh();
    } else {
      setSearchDate(date);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;

    setSubmitError("");

    if (!currentSlot) {
      setSubmitError(
        "Select an available time slot."
      );

      return;
    }

    if (
      new Date(
        currentSlot.startTime
      ).getTime() <= Date.now()
    ) {
      setSubmitError(
        "This slot has passed. Search availability again."
      );

      return;
    }

    if (!priority && !reason.trim()) {
      setSubmitError(
        "Enter a reason for rescheduling."
      );

      return;
    }

    setSaving(true);

    try {
      if (priority) {
        await rescheduleDisruption(
          id,
          currentSlot.startTime
        );
      } else {
        await rescheduleLesson(
          id,
          currentSlot.startTime,
          reason.trim()
        );
      }

      onSaved(
        priority
          ? "Priority rescheduling completed successfully."
          : "Lesson rescheduled successfully."
      );
    } catch (error) {
      setSubmitError(
        error.message ||
          "Unable to reschedule this lesson."
      );

      // Availability may have changed while
      // the learner was selecting the slot.

      setSelectedSlot("");
      refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <PortalCard
      title={
        priority
          ? "Priority rescheduling"
          : "Reschedule lesson"
      }
      description={
        priority
          ? "Find an available replacement slot for a disrupted lesson."
          : "Find a new lesson slot with automatic resource allocation."
      }
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#6B7280]">
          Original lesson:
          {" "}
          {formatDateTime(
            priority
              ? record.originalStartTime ||
                  record.lesson?.startTime
              : record.startTime
          )}
        </p>

        <button
          type="button"
          disabled={saving}
          onClick={onCancel}
          className={secondaryButton}
        >
          <X size={16} />

          Close
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5"
      >
        <fieldset
          disabled={saving}
          className="space-y-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <PortalField label="Choose a new lesson date">
                <input
                  type="date"
                  required
                  min={todayIST()}
                  value={date}
                  onChange={(event) => {
                    setDate(event.target.value);

                    setSearchDate("");
                    setSelectedSlot("");
                  }}
                  className={inputClass}
                />
              </PortalField>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={searchSlots}
              className={primaryButton}
            >
              <CalendarSearch size={18} />

              {loading
                ? "Searching..."
                : "Find Available Slots"}
            </button>
          </div>

          <PortalMessage message={error} />

          {loading ? (
            <PortalLoading />
          ) : searchDate && !error ? (
            <div>
              <div className="mb-4 flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold">
                  Available time slots
                </h3>

                <span className="text-xs text-[#6B7280]">
                  {slots.length} available · IST
                </span>
              </div>

              {!slots.length ? (
                <PortalEmpty message="No eligible slots are available for this date. Select another date." />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {slots.map((slot) => {
                    const selected =
                      selectedSlot ===
                      slot.startTime;

                    return (
                      <motion.button
                        key={slot.startTime}
                        type="button"
                        aria-pressed={selected}
                        whileTap={
                          reducedMotion
                            ? undefined
                            : { scale: 0.98 }
                        }
                        transition={{
                          duration: 0.15,
                        }}
                        onClick={() =>
                          setSelectedSlot(
                            slot.startTime
                          )
                        }
                        className={`rounded-2xl border p-4 text-left transition ${
                          selected
                            ? "border-[#FFB800] bg-[#FFB800]/10 ring-1 ring-[#FFB800]"
                            : "border-[#E5E7EB] bg-white hover:border-[#FFB800]/60"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-heading text-sm font-semibold">
                            {formatTime(
                              slot.startTime
                            )}
                          </span>

                          {selected ? (
                            <Check
                              size={18}
                              className="text-[#16181D]"
                            />
                          ) : (
                            <Clock3
                              size={18}
                              className="text-[#6B7280]"
                            />
                          )}
                        </div>

                        <p className="mt-2 text-xs text-[#6B7280]">
                          Until
                          {" "}
                          {formatTime(
                            slot.endTime
                          )}
                          {" · "}
                          {slot.durationMins} min
                        </p>

                        <div className="mt-4 space-y-2 text-xs">
                          <div className="flex items-center gap-2">
                            <UsersRound
                              size={15}
                              className="text-[#1FA971]"
                            />

                            {slot.availableInstructors}
                            {" "}
                            instructor(s)
                          </div>

                          <div className="flex items-center gap-2">
                            <CarFront
                              size={15}
                              className="text-[#1FA971]"
                            />

                            {slot.availableVehicles}
                            {" "}
                            vehicle(s)
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : null}

          {currentSlot && (
            <div className="flex items-start gap-3 rounded-xl border border-[#1FA971]/20 bg-[#1FA971]/5 p-4">
              <ShieldCheck
                size={21}
                className="shrink-0 text-[#1FA971]"
              />

              <div>
                <p className="text-sm font-semibold">
                  Slot selected
                </p>

                <p className="mt-1 text-xs leading-relaxed text-[#525866]">
                  Available resources will be
                  selected automatically by the
                  backend. Availability is checked
                  again during confirmation.
                </p>
              </div>
            </div>
          )}

          {!priority && (
            <PortalField label="Reason for rescheduling *">
              <textarea
                required
                rows={3}
                maxLength={500}
                value={reason}
                onChange={(event) =>
                  setReason(
                    event.target.value
                  )
                }
                placeholder="Why does this lesson need to be moved?"
                className={inputClass}
              />
            </PortalField>
          )}
        </fieldset>

        <PortalMessage message={submitError} />

        <div className="flex flex-wrap justify-end gap-3 border-t border-[#E5E7EB] pt-5">
          {!priority && (
            <button
              type="button"
              onClick={() =>
                setShowHistory(
                  (previous) => !previous
                )
              }
              className={secondaryButton}
            >
              <History size={17} />

              {showHistory
                ? "Hide History"
                : "View History"}
            </button>
          )}

          <button
            type="submit"
            disabled={
              saving ||
              loading ||
              !currentSlot ||
              (!priority && !reason.trim())
            }
            className={primaryButton}
          >
            <CalendarCheck size={18} />

            {saving
              ? "Rescheduling..."
              : "Confirm Rescheduling"}
          </button>
        </div>
      </form>

      {!priority && showHistory && (
        <ReschedulingHistory lessonId={id} />
      )}
    </PortalCard>
  );
}

// ========================================
// SCHEDULED LESSON CARD
// ========================================

function ScheduledLessonCard({
  lesson,
  onSelect,
}) {
  return (
    <AnimatedRecord className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#F3F4F6]">
          <CalendarClock size={23} />
        </div>

        <PortalBadge status={lesson.status} />
      </div>

      <h3 className="mt-4 font-heading font-semibold">
        {lesson.learner?.name ||
          `${displayLabel(lesson.vehicleType)} Lesson`}
      </h3>

      <p className="mt-2 text-sm font-medium">
        {formatDateTime(
          lesson.startTime
        )}
      </p>

      <div className="my-4 space-y-3 text-sm text-[#6B7280]">
        <div className="flex items-center gap-2">
          <Clock3 size={16} />

          {lesson.durationMins} minutes
        </div>

        <div className="flex items-center gap-2">
          <CarFront size={16} />

          {lesson.vehicle?.registrationNumber ||
            displayLabel(lesson.vehicleType)}
        </div>

        <div className="flex items-center gap-2">
          <UsersRound size={16} />

          {lesson.instructor?.user?.name ||
            lesson.instructor?.employeeId ||
            "Assigned instructor"}
        </div>
      </div>

      <button
        type="button"
        onClick={onSelect}
        className={`w-full ${primaryButton}`}
      >
        <CalendarClock size={17} />

        Reschedule Lesson
      </button>
    </AnimatedRecord>
  );
}

// ========================================
// DISRUPTION CARD
// ========================================

function DisruptionCard({
  disruption,
  role,
  busy,
  onConsent,
  onRetry,
  onReschedule,
}) {
  const learner = role === "learner";

  const staff = [
    "owner",
    "admin",
  ].includes(role);

  const status = disruption.status;

  const active = ![
    "resolved",
    "cancelled",
  ].includes(status);

  return (
    <AnimatedRecord className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`grid h-11 w-11 place-items-center rounded-xl ${
              active
                ? "bg-[#E5484D]/10 text-[#E5484D]"
                : "bg-[#F3F4F6] text-[#6B7280]"
            }`}
          >
            <AlertTriangle size={22} />
          </div>

          <div>
            <h3 className="font-heading font-semibold">
              {displayLabel(disruption.type)}
            </h3>

            <p className="mt-1 text-xs text-[#6B7280]">
              {formatDateTime(
                disruption.reportedAt
              )}
            </p>
          </div>
        </div>

        <span
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
            status === "resolved"
              ? "bg-[#1FA971]/10 text-[#146C48]"
              : status === "cancelled"
                ? "bg-[#E5484D]/10 text-[#E5484D]"
                : "bg-[#F3F4F6] text-[#525866]"
          }`}
        >
          {displayLabel(status)}
        </span>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-[#525866]">
        {disruption.reason}
      </p>

      <div className="mt-4 rounded-xl bg-[#F6F7F9] p-4">
        <p className="text-xs text-[#6B7280]">
          Original lesson
        </p>

        <p className="mt-1 text-sm font-medium">
          {formatDateTime(
            disruption.originalStartTime ||
              disruption.lesson?.startTime
          )}
        </p>

        {disruption.originalVehicle
          ?.registrationNumber && (
          <p className="mt-2 text-xs text-[#6B7280]">
            Original vehicle:
            {" "}
            {
              disruption.originalVehicle
                .registrationNumber
            }
          </p>
        )}
      </div>

      {(disruption.proposedInstructor ||
        disruption.proposedVehicle) && (
        <div className="mt-3 rounded-xl border border-[#E5E7EB] p-4">
          <p className="mb-3 text-sm font-semibold">
            Proposed replacement
          </p>

          <div className="space-y-2 text-sm text-[#6B7280]">
            {disruption.proposedInstructor && (
              <div className="flex items-center gap-2">
                <UsersRound size={17} />

                {disruption.proposedInstructor
                  ?.user?.name ||
                  disruption.proposedInstructor
                    ?.employeeId ||
                  "Replacement instructor"}
              </div>
            )}

            {disruption.proposedVehicle && (
              <div className="flex items-center gap-2">
                <CarFront size={17} />

                {disruption.proposedVehicle
                  ?.registrationNumber ||
                  "Replacement vehicle"}
              </div>
            )}
          </div>

          {disruption.preferenceConflict && (
            <p className="mt-3 text-xs text-[#E5484D]">
              {disruption.preferenceConflict}
            </p>
          )}
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        {learner &&
          status === "awaiting_consent" && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onConsent(
                    disruption,
                    true
                  )
                }
                className={primaryButton}
              >
                <Check size={17} />

                Accept Replacement
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onConsent(
                    disruption,
                    false
                  )
                }
                className={secondaryButton}
              >
                Decline
              </button>
            </>
          )}

        {status === "awaiting_reschedule" && (
          <button
            type="button"
            disabled={busy}
            onClick={onReschedule}
            className={primaryButton}
          >
            <CalendarClock size={17} />

            Find Priority Slot
          </button>
        )}

        {staff && status === "pending" && (
          <button
            type="button"
            disabled={busy}
            onClick={onRetry}
            className={secondaryButton}
          >
            <RefreshCw size={17} />

            Retry Automatic Recovery
          </button>
        )}

        {staff &&
          status === "awaiting_consent" && (
            <p className="text-sm text-[#6B7280]">
              Waiting for learner consent.
            </p>
          )}
      </div>
    </AnimatedRecord>
  );
}

// ========================================
// MAIN RESCHEDULING PAGE
// ========================================

export default function LessonRescheduling() {
  const role = getAuthSession()?.role;

  const [tab, setTab] = useState(
    "scheduled"
  );

  const [selection, setSelection] =
    useState(null);

  const [busy, setBusy] = useState(false);

  const [message, setMessage] =
    useState("");

  const [actionError, setActionError] =
    useState("");

  const lessonLoader = useCallback(
    (signal) =>
      getScheduledLessons(
        role,
        signal
      ),
    [role]
  );

  const disruptionLoader = useCallback(
    (signal) =>
      getDisruptions(
        role,
        signal
      ),
    [role]
  );

  const lessons =
    useOperationsResource(lessonLoader);

  const disruptions =
    useOperationsResource(disruptionLoader);

  const scheduledLessons =
    lessons.data || [];

  const disruptionRecords =
    disruptions.data || [];

  const activeDisruptions =
    disruptionRecords.filter(
      (record) =>
        ![
          "resolved",
          "cancelled",
        ].includes(record.status)
    );

  function refreshAll() {
    lessons.refresh();
    disruptions.refresh();
  }

  function handleSaved(text) {
    setSelection(null);
    setMessage(text);
    setActionError("");

    refreshAll();
  }

  async function performAction(
    action,
    successMessage
  ) {
    if (busy) return;

    setBusy(true);
    setMessage("");
    setActionError("");

    try {
      await action();

      setMessage(successMessage);

      refreshAll();
    } catch (error) {
      setActionError(
        error.message ||
          "Unable to process recovery."
      );

      refreshAll();
    } finally {
      setBusy(false);
    }
  }

  function handleConsent(
    disruption,
    accepted
  ) {
    const confirmed = window.confirm(
      accepted
        ? "Accept the proposed replacement?"
        : "Decline the proposed replacement?"
    );

    if (!confirmed) return;

    performAction(
      () =>
        respondToDisruption(
          recordId(disruption),
          accepted
        ),

      "Your response has been processed. Check the updated recovery status."
    );
  }

  function changeTab(value) {
    setTab(value);
    setSelection(null);
    setMessage("");
    setActionError("");
  }

  return (
    <OperationsPage
      title="Automatic Lesson Rescheduling"
      description="Move lessons safely, recover disrupted bookings and find conflict-checked replacement slots."
      loading={
        busy ||
        lessons.loading ||
        disruptions.loading
      }
      onRefresh={refreshAll}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <PortalStat
          label="Eligible scheduled lessons"
          value={
            lessons.loading || lessons.error
              ? null
              : scheduledLessons.length
          }
          icon={CalendarClock}
        />

        <PortalStat
          label="Active disruptions"
          value={
            disruptions.loading ||
            disruptions.error
              ? null
              : activeDisruptions.length
          }
          icon={AlertTriangle}
        />

        <PortalStat
          label="Resolved disruptions"
          value={
            disruptions.loading ||
            disruptions.error
              ? null
              : disruptionRecords.filter(
                  (record) =>
                    record.status === "resolved"
                ).length
          }
          icon={ShieldCheck}
        />
      </div>

      <PortalMessage
        message={message}
        success
      />

      <PortalMessage
        message={actionError}
      />

      {selection ? (
        <SlotPicker
          key={`${selection.priority}-${recordId(selection.record)}`}
          record={selection.record}
          priority={selection.priority}
          onCancel={() =>
            setSelection(null)
          }
          onSaved={handleSaved}
        />
      ) : (
        <PortalCard title="Lesson operations">
          <div className="mb-6 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              aria-pressed={
                tab === "scheduled"
              }
              onClick={() =>
                changeTab("scheduled")
              }
              className={
                tab === "scheduled"
                  ? primaryButton
                  : secondaryButton
              }
            >
              <CalendarClock size={17} />

              Scheduled Lessons
            </button>

            <button
              type="button"
              disabled={busy}
              aria-pressed={
                tab === "disruptions"
              }
              onClick={() =>
                changeTab("disruptions")
              }
              className={
                tab === "disruptions"
                  ? primaryButton
                  : secondaryButton
              }
            >
              <AlertTriangle size={17} />

              Disruption Recovery
            </button>
          </div>

          {tab === "scheduled" ? (
            <>
              {role === "learner" && (
                <div className="mb-5 flex items-center gap-3 rounded-xl border border-[#E5E7EB] bg-[#F6F7F9] p-4 text-sm text-[#525866]">
                  <Clock3
                    size={19}
                    className="shrink-0"
                  />

                  Lessons require at least
                  3 hours' notice for learner
                  rescheduling.
                </div>
              )}

              <PortalMessage
                message={lessons.error}
              />

              {lessons.loading ? (
                <PortalLoading />
              ) : !lessons.error ? (
                !scheduledLessons.length ? (
                  <PortalEmpty message="No lessons are currently eligible for normal rescheduling." />
                ) : (
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {scheduledLessons.map(
                      (lesson) => (
                        <ScheduledLessonCard
                          key={recordId(lesson)}
                          lesson={lesson}
                          onSelect={() =>
                            setSelection({
                              record: lesson,
                              priority: false,
                            })
                          }
                        />
                      )
                    )}
                  </div>
                )
              ) : null}
            </>
          ) : (
            <>
              <PortalMessage
                message={disruptions.error}
              />

              {disruptions.loading ? (
                <PortalLoading />
              ) : !disruptions.error ? (
                !disruptionRecords.length ? (
                  <PortalEmpty message="No lesson disruptions have been recorded." />
                ) : (
                  <div className="grid gap-4 lg:grid-cols-2">
                    {disruptionRecords.map(
                      (disruption) => (
                        <DisruptionCard
                          key={recordId(disruption)}
                          disruption={disruption}
                          role={role}
                          busy={busy}
                          onConsent={handleConsent}
                          onRetry={() =>
                            performAction(
                              () =>
                                retryDisruptionRecovery(
                                  recordId(disruption)
                                ),

                              "Recovery request processed. Check the updated status."
                            )
                          }
                          onReschedule={() =>
                            setSelection({
                              record: disruption,
                              priority: true,
                            })
                          }
                        />
                      )
                    )}
                  </div>
                )
              ) : null}
            </>
          )}
        </PortalCard>
      )}
    </OperationsPage>
  );
}