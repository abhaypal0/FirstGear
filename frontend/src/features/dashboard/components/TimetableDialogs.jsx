import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  ShieldCheck,
  X,
} from "lucide-react";

import {
  motion,
  useReducedMotion,
} from "motion/react";

import {
  TIME_SLOTS,
  CLOSE_MINUTE,
  recordId,
  istDate,
  istMinutes,
  clockLabel,
  slotStart,
  formatStatus,
  instructorName,
  vehicleName,
  enrollmentName,
  enrollmentCourse,
  getBookableEnrollments,
  getEligibleVehicles,
  checkBookingAvailability,
  bookLesson,
  startLesson,
  completeLesson,
  cancelLesson,
  markNoShow,
  addLessonRemarks,
  rescheduleLesson,
} from "../services/timetableApi.js";

const inputClass =
  "mt-2 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-3 text-sm text-[#16181D] outline-none transition focus:border-[#FFB800] focus:ring-2 focus:ring-[#FFB800]/15";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFB800] px-5 py-3 text-sm font-semibold text-[#16181D] transition hover:bg-[#EBA900] disabled:cursor-not-allowed disabled:opacity-40";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-5 py-3 text-sm font-medium text-[#16181D] transition hover:bg-[#F8F9FB] disabled:cursor-not-allowed disabled:opacity-40";

function Field({ label, children }) {
  return (
    <label className="block text-sm font-semibold text-[#16181D]">
      {label}
      {children}
    </label>
  );
}

function Message({ message, success = false }) {
  if (!message) return null;

  const Icon = success
    ? CheckCircle2
    : AlertTriangle;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.15 }}
      role={success ? "status" : "alert"}
      className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
        success
          ? "border-[#1FA971]/25 bg-[#1FA971]/8 text-[#146C48]"
          : "border-[#E5484D]/25 bg-[#E5484D]/8 text-[#E5484D]"
      }`}
    >
      <Icon size={19} className="shrink-0" />

      <span>{message}</span>
    </motion.div>
  );
}

function Modal({
  title,
  description,
  busy,
  onClose,
  children,
}) {
  const dialogRef = useRef(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="timetable-dialog-title"
      onCancel={(event) => {
        event.preventDefault();

        if (!busy) onClose();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl border border-[#E5E7EB] bg-white p-0 text-[#16181D] shadow-2xl backdrop:bg-[#16181D]/60 backdrop:backdrop-blur-sm"
    >
      <motion.div
        initial={
          reducedMotion
            ? false
            : { opacity: 0, scale: 0.98, y: 8 }
        }
        animate={{
          opacity: 1,
          scale: 1,
          y: 0,
        }}
        transition={{ duration: 0.2 }}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] p-6">
          <div>
            <h2
              id="timetable-dialog-title"
              className="font-heading text-xl font-bold"
            >
              {title}
            </h2>

            <p className="mt-1 text-sm text-[#6B7280]">
              {description}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close dialog"
            className="rounded-lg p-2 text-[#6B7280] transition hover:bg-[#F3F4F6] disabled:opacity-40"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6">{children}</div>
      </motion.div>
    </dialog>
  );
}

export function BookingDialog({
  selection,
  instructors,
  vehicles,
  enrollments,
  onClose,
  onSuccess,
}) {
  const [date, setDate] = useState(selection.date);

  const [minutes, setMinutes] = useState(
    selection.minutes
  );

  const [enrollmentId, setEnrollmentId] =
    useState("");

  const [instructorId, setInstructorId] =
    useState(selection.instructorId || "");

  const [vehicleId, setVehicleId] = useState("");

  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [verified, setVerified] = useState(false);

  const activeEnrollments = useMemo(
    () => getBookableEnrollments(enrollments),
    [enrollments]
  );

  const enrollment = activeEnrollments.find(
    (item) => recordId(item) === enrollmentId
  );

  const durationMins = Number(
    enrollment?.courseSnapshot?.durationMins || 0
  );

  const vehicleType =
    enrollment?.courseSnapshot?.vehicleType || "";

  const preferredStart =
    date && Number.isFinite(minutes)
      ? slotStart(date, minutes)
      : "";

  const endTime = preferredStart
    ? new Date(
        new Date(preferredStart).getTime() +
          durationMins * 60000
      ).toISOString()
    : "";

  const suitableInstructors = instructors.filter(
    (instructor) =>
      instructor.status === "active" &&
      (
        !vehicleType ||
        instructor.vehicleTypes?.includes(vehicleType)
      )
  );

  const suitableVehicles =
    vehicleType && endTime
      ? getEligibleVehicles(
          vehicles,
          vehicleType,
          endTime
        )
      : [];

  const booking = {
    enrollmentId,

    learnerId:
      recordId(enrollment?.learner) ||
      enrollment?.learnerId ||
      "",

    instructorId,
    vehicleId,
    startTime: preferredStart,
    durationMins,
    vehicleType,
  };

  const selectionValid =
    Boolean(
      date &&
        enrollment &&
        booking.learnerId &&
        suitableInstructors.some(
          (instructor) =>
            recordId(instructor) === instructorId
        ) &&
        suitableVehicles.some(
          (vehicle) =>
            recordId(vehicle) === vehicleId
        )
    ) &&
    minutes + durationMins <= CLOSE_MINUTE &&
    new Date(preferredStart).getTime() > Date.now();

  function resetVerification() {
    setVerified(false);
    setError("");
  }

  async function handleCheck() {
    if (busy || !selectionValid) return;

    setBusy("checking");
    setError("");
    setVerified(false);

    try {
      await checkBookingAvailability(booking);

      setVerified(true);
    } catch (err) {
      setError(
        err.message || "Unable to verify availability."
      );
    } finally {
      setBusy("");
    }
  }

  async function handleBooking(event) {
    event.preventDefault();

    if (busy || !verified || !selectionValid) {
      return;
    }

    setBusy("booking");
    setError("");

    try {
      await bookLesson(booking);

      onSuccess("Lesson booked successfully.", date);
    } catch (err) {
      setVerified(false);

      setError(
        err.message || "The lesson could not be booked."
      );
    } finally {
      setBusy("");
    }
  }

  return (
    <Modal
      title="Book a driving lesson"
      description="Choose resources and verify availability before booking."
      busy={Boolean(busy)}
      onClose={onClose}
    >
      <form onSubmit={handleBooking}>
        <fieldset
          disabled={Boolean(busy)}
          className="space-y-5"
        >
          <Field label="Learner enrollment">
            <select
              required
              value={enrollmentId}
              className={inputClass}
              onChange={(event) => {
                setEnrollmentId(event.target.value);
                setVehicleId("");

                const nextEnrollment =
                  activeEnrollments.find(
                    (item) =>
                      recordId(item) ===
                      event.target.value
                  );

                const nextType =
                  nextEnrollment?.courseSnapshot
                    ?.vehicleType;

                const selectedInstructor =
                  instructors.find(
                    (item) =>
                      recordId(item) === instructorId
                  );

                if (
                  nextType &&
                  !selectedInstructor?.vehicleTypes
                    ?.includes(nextType)
                ) {
                  setInstructorId("");
                }

                resetVerification();
              }}
            >
              <option value="">
                Select an enrollment
              </option>

              {activeEnrollments.map((item) => (
                <option
                  key={recordId(item)}
                  value={recordId(item)}
                >
                  {enrollmentName(item)} —{" "}
                  {enrollmentCourse(item)}
                </option>
              ))}
            </select>
          </Field>

          {activeEnrollments.length === 0 && (
            <Message message="No active enrollments with available lesson credits were found." />
          )}

          {enrollment && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-3 gap-3 rounded-xl bg-[#F8F9FB] p-4"
            >
              <div>
                <p className="text-xs text-[#6B7280]">
                  Vehicle type
                </p>

                <p className="mt-1 font-semibold">
                  {formatStatus(vehicleType)}
                </p>
              </div>

              <div>
                <p className="text-xs text-[#6B7280]">
                  Duration
                </p>

                <p className="mt-1 font-semibold">
                  {durationMins} min
                </p>
              </div>

              <div>
                <p className="text-xs text-[#6B7280]">
                  Credits left
                </p>

                <p className="mt-1 font-semibold">
                  {enrollment.practicalCredits.available}
                </p>
              </div>
            </motion.div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Lesson date">
              <input
                required
                type="date"
                min={istDate()}
                value={date}
                className={inputClass}
                onChange={(event) => {
                  setDate(event.target.value);
                  setVehicleId("");
                  resetVerification();
                }}
              />
            </Field>

            <Field label="Start time (IST)">
              <select
                value={minutes}
                className={inputClass}
                onChange={(event) => {
                  setMinutes(Number(event.target.value));
                  setVehicleId("");
                  resetVerification();
                }}
              >
                {TIME_SLOTS.map((time) => (
                  <option
                    key={time}
                    value={time}
                    disabled={
                      time + (durationMins || 30) >
                        CLOSE_MINUTE ||
                      (
                        date &&
                        new Date(
                          slotStart(date, time)
                        ).getTime() <= Date.now()
                      )
                    }
                  >
                    {clockLabel(time)}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Assign instructor">
            <select
              required
              value={instructorId}
              className={inputClass}
              onChange={(event) => {
                setInstructorId(event.target.value);
                resetVerification();
              }}
            >
              <option value="">
                Select an instructor
              </option>

              {suitableInstructors.map((instructor) => (
                <option
                  key={recordId(instructor)}
                  value={recordId(instructor)}
                >
                  {instructorName(instructor)}
                  {" — "}
                  {formatStatus(instructor.shift)}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Assign vehicle">
            <select
              required
              value={vehicleId}
              className={inputClass}
              onChange={(event) => {
                setVehicleId(event.target.value);
                resetVerification();
              }}
            >
              <option value="">
                Select a vehicle
              </option>

              {suitableVehicles.map((vehicle) => (
                <option
                  key={recordId(vehicle)}
                  value={recordId(vehicle)}
                >
                  {vehicleName(vehicle)}
                </option>
              ))}
            </select>
          </Field>

          {enrollment &&
            suitableVehicles.length === 0 && (
              <Message message="No active, document-valid vehicle matches this course and lesson time." />
            )}

          {enrollment &&
            minutes + durationMins <= CLOSE_MINUTE && (
              <div className="flex items-center gap-2 text-sm text-[#6B7280]">
                <Clock3 size={16} />

                {clockLabel(minutes)} to{" "}
                {clockLabel(minutes + durationMins)}
              </div>
            )}

          <Message message={error} />

          {verified && (
            <Message
              success
              message="No current booking conflicts. Instructor eligibility and vehicle selection are valid."
            />
          )}

          <div className="flex flex-col gap-3 border-t border-[#E5E7EB] pt-5 sm:flex-row">
            <button
              type="button"
              onClick={handleCheck}
              disabled={!selectionValid}
              className={`${secondaryButton} flex-1`}
            >
              {busy === "checking" ? (
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
              ) : (
                <ShieldCheck size={18} />
              )}

              Check availability
            </button>

            <button
              type="submit"
              disabled={!verified || !selectionValid}
              className={`${primaryButton} flex-1`}
            >
              {busy === "booking" ? (
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
              ) : (
                <CalendarClock size={18} />
              )}

              Confirm booking
            </button>
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}

export function LessonDialog({
  lesson,
  instructors,
  onClose,
  onSuccess,
}) {
  const [action, setAction] = useState("");
  const [reason, setReason] = useState("");

  const [remarks, setRemarks] = useState(
    lesson.instructorRemarks || ""
  );

  const [schoolCancellation, setSchoolCancellation] =
    useState(true);

  const [date, setDate] = useState(
    istDate(lesson.startTime)
  );

  const [minutes, setMinutes] = useState(
    istMinutes(lesson.startTime)
  );

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const instructor = instructors.find(
    (item) =>
      recordId(item) === recordId(lesson.instructor)
  );

  const now = Date.now();
  const start = new Date(lesson.startTime).getTime();
  const end = new Date(lesson.endTime).getTime();

  const scheduled = lesson.status === "scheduled";

  const disrupted = Boolean(
    lesson.currentDisruption ||
      (
        lesson.disruptionStatus &&
        lesson.disruptionStatus !== "none"
      )
  );

  const actions = [];

  if (!disrupted && scheduled) {
    if (now >= start && now < end) {
      actions.push({
        value: "start",
        label: "Start lesson",
      });
    }

    if (now < start) {
      actions.push({
        value: "reschedule",
        label: "Reschedule lesson",
      });
    }

    actions.push({
      value: "cancel",
      label: "Cancel lesson",
    });

    if (now >= end) {
      actions.push({
        value: "no-show",
        label: "Mark learner absent",
      });
    }
  }

  if (
    !disrupted &&
    lesson.status === "in_progress"
  ) {
    actions.push({
      value: "complete",
      label: "Complete lesson",
    });
  }

  if (
    ["in_progress", "completed"].includes(
      lesson.status
    )
  ) {
    actions.push({
      value: "remarks",
      label: "Update instructor remarks",
    });
  }

  const requiresReason = [
    "cancel",
    "reschedule",
  ].includes(action);

  async function handleSubmit(event) {
    event.preventDefault();

    if (busy || !action) return;

    setError("");
    setBusy(true);

    try {
      const id = recordId(lesson);

      switch (action) {
        case "start":
          await startLesson(id);
          break;

        case "complete":
          await completeLesson(id, remarks.trim());
          break;

        case "cancel":
          await cancelLesson(
            id,
            reason.trim(),
            schoolCancellation
          );
          break;

        case "no-show":
          await markNoShow(id);
          break;

        case "remarks":
          await addLessonRemarks(id, remarks.trim());
          break;

        case "reschedule": {
          const newStart = slotStart(date, minutes);

          if (
            new Date(newStart).getTime() <= Date.now() ||
            minutes + lesson.durationMins >
              CLOSE_MINUTE
          ) {
            throw new Error(
              "Select a valid future lesson time."
            );
          }

          await rescheduleLesson(
            id,
            newStart,
            reason.trim()
          );

          break;
        }

        default:
          throw new Error("Select a valid action.");
      }

      onSuccess(
        action === "reschedule"
          ? "Lesson rescheduled successfully."
          : "Lesson updated successfully.",

        action === "reschedule" ? date : undefined
      );
    } catch (err) {
      setError(
        err.message || "Unable to update lesson."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title="Lesson details"
      description={`${istDate(
        lesson.startTime
      )} · ${formatStatus(lesson.status)}`}
      busy={busy}
      onClose={onClose}
    >
      <div className="grid grid-cols-2 gap-4 rounded-xl bg-[#F8F9FB] p-4 text-sm">
        {[
          [
            "Learner",
            lesson.learner?.name || "Learner",
          ],
          [
            "Instructor",
            instructorName(
              instructor || lesson.instructor
            ),
          ],
          [
            "Vehicle",
            vehicleName(lesson.vehicle),
          ],
          [
            "Duration",
            `${lesson.durationMins} minutes`,
          ],
          [
            "Time (IST)",
            `${clockLabel(
              istMinutes(lesson.startTime)
            )} – ${clockLabel(
              istMinutes(lesson.endTime)
            )}`,
          ],
          [
            "Lesson credit",
            formatStatus(lesson.creditStatus),
          ],
        ].map(([label, value]) => (
          <div key={label}>
            <p className="text-xs text-[#6B7280]">
              {label}
            </p>

            <p className="mt-1 font-semibold">
              {value}
            </p>
          </div>
        ))}
      </div>

      {lesson.instructorRemarks && (
        <div className="mt-4 rounded-xl border border-[#E5E7EB] p-4">
          <p className="text-xs font-semibold text-[#6B7280]">
            Instructor remarks
          </p>

          <p className="mt-2 text-sm">
            {lesson.instructorRemarks}
          </p>
        </div>
      )}

      {lesson.cancellationReason && (
        <div className="mt-4 rounded-xl border border-[#E5E7EB] p-4 text-sm">
          <p className="font-semibold">
            Cancellation reason
          </p>

          <p className="mt-2">
            {lesson.cancellationReason}
          </p>
        </div>
      )}

      {disrupted && (
        <div className="mt-4">
          <Message message="This lesson has an unresolved disruption. Standard lesson actions are restricted until recovery." />
        </div>
      )}

      {actions.length > 0 && (
        <form onSubmit={handleSubmit} className="mt-6">
          <fieldset
            disabled={busy}
            className="space-y-4"
          >
            <Field label="Manage lesson">
              <select
                required
                value={action}
                className={inputClass}
                onChange={(event) => {
                  setAction(event.target.value);
                  setError("");
                }}
              >
                <option value="">Select an action</option>

                {actions.map((item) => (
                  <option
                    key={item.value}
                    value={item.value}
                  >
                    {item.label}
                  </option>
                ))}
              </select>
            </Field>

            {action === "reschedule" && (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="New date">
                    <input
                      required
                      type="date"
                      min={istDate()}
                      value={date}
                      className={inputClass}
                      onChange={(event) =>
                        setDate(event.target.value)
                      }
                    />
                  </Field>

                  <Field label="New time (IST)">
                    <select
                      value={minutes}
                      className={inputClass}
                      onChange={(event) =>
                        setMinutes(
                          Number(event.target.value)
                        )
                      }
                    >
                      {TIME_SLOTS.filter(
                        (time) =>
                          time + lesson.durationMins <=
                          CLOSE_MINUTE
                      ).map((time) => (
                        <option key={time} value={time}>
                          {clockLabel(time)}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>

                <p className="rounded-lg bg-[#F8F9FB] p-3 text-xs text-[#6B7280]">
                  The backend will check availability
                  and may assign a different instructor
                  or vehicle.
                </p>
              </>
            )}

            {requiresReason && (
              <Field label="Reason">
                <textarea
                  required
                  rows={3}
                  value={reason}
                  onChange={(event) =>
                    setReason(event.target.value)
                  }
                  className={inputClass}
                  placeholder="Enter the reason"
                />
              </Field>
            )}

            {action === "cancel" && (
              <>
                <label className="flex items-start gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={schoolCancellation}
                    onChange={(event) =>
                      setSchoolCancellation(
                        event.target.checked
                      )
                    }
                    className="mt-1 accent-[#FFB800]"
                  />

                  Cancel on behalf of school
                </label>

                <Message
                  message={
                    schoolCancellation
                      ? "School cancellation returns the reserved lesson credit."
                      : "Learner cancellations made less than 3 hours before the lesson forfeit the credit. Later cancellation requests may be rejected."
                  }
                />
              </>
            )}

            {action === "no-show" && (
              <Message message="Marking the learner absent forfeits the reserved lesson credit." />
            )}

            {["complete", "remarks"].includes(
              action
            ) && (
              <Field label="Instructor remarks">
                <textarea
                  rows={4}
                  required={action === "remarks"}
                  value={remarks}
                  className={inputClass}
                  onChange={(event) =>
                    setRemarks(event.target.value)
                  }
                  placeholder="Describe the learner's performance"
                />
              </Field>
            )}

            <Message message={error} />

            <button
              type="submit"
              disabled={
                !action ||
                (requiresReason && !reason.trim()) ||
                (
                  action === "remarks" &&
                  !remarks.trim()
                )
              }
              className={`${primaryButton} w-full`}
            >
              {busy && (
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
              )}

              Confirm action
            </button>
          </fieldset>
        </form>
      )}
    </Modal>
  );
}