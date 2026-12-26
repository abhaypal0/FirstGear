import {
  useCallback,
  useMemo,
  useState,
} from "react";

import {
  motion as Motion,
  useReducedMotion,
} from "motion/react";

import {
  UsersRound,
  UserRound,
  UserCheck,
  Clock,
  CalendarDays,
  CarFront,
  ShieldCheck,
  CircleAlert,
  Search,
  RefreshCw,
  Plus,
  Power,
  ArrowRight,
} from "lucide-react";

import useApiResource from "../hooks/useApiResource.js";

import {
  formatDate,
  formatMoney,
  normalizeId,
} from "../services/admissionsApi.js";

import {
  INSTRUCTOR_STATUSES,
  SHIFT_OPTIONS,
  WEEKDAYS,
  LEAVE_TYPES,
  labelOf,
  dateInputValue,
  daysRemaining,
  getInstructors,
  getInstructorStats,
  getInstructorDetails,
  saveInstructor,
  updateInstructorShift,
  updateInstructorStatus,
  applyInstructorLeave,
  updateInstructorLeave,
} from "../services/fleetManagementApi.js";

import {
  AnimatedPage,
  PageHeader,
  StatCard,
  StatusBadge,
  Field,
  ErrorState,
  SuccessNotice,
  LoadingCards,
  EmptyState,
  Pagination,
  FormDialog,
  inputClass,
  primaryButton,
  secondaryButton,
} from "../components/AdmissionUI.jsx";

import {
  LearnerAvatar,
  DetailsDialog,
} from "../components/EnrollmentUI.jsx";

// =====================================
// HELPERS
// =====================================

function getName(instructor) {
  return instructor?.user?.name || "Instructor";
}

function formatDateTime(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
}

function getInitialShift(instructor) {
  return {
    shift: instructor?.shift || "morning",

    startTime:
      instructor?.workingHours?.startTime || "06:00",

    endTime:
      instructor?.workingHours?.endTime || "13:00",

    weeklyOffs: instructor?.weeklyOffs || [],
  };
}

// =====================================
// SELECT FIELD
// =====================================

function SelectField({
  label,
  value,
  options,
  onChange,
}) {
  return (
    <Field label={label}>

      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      >

        {options.map((option) => (
          <option key={option} value={option}>
            {labelOf(option)}
          </option>
        ))}

      </select>

    </Field>
  );
}

// =====================================
// SHIFT FIELDS
// =====================================

function ShiftFields({
  form,
  onChange,
}) {
  function toggleDay(day) {
    const exists = form.weeklyOffs.includes(day);

    onChange(
      "weeklyOffs",
      exists
        ? form.weeklyOffs.filter((item) => item !== day)
        : [...form.weeklyOffs, day]
    );
  }

  return (
    <div className="space-y-4">

      <SelectField
        label="Shift"
        value={form.shift}
        options={SHIFT_OPTIONS}
        onChange={(value) => {

          onChange("shift", value);

          if (value === "morning") {
            onChange("startTime", "06:00");
            onChange("endTime", "13:00");
          }

          if (value === "evening") {
            onChange("startTime", "13:00");
            onChange("endTime", "20:00");
          }

        }}
      />

      <div className="grid gap-4 sm:grid-cols-2">

        <Field label="Start time (IST)">

          <input
            type="time"
            required
            min="06:00"
            max="20:00"
            value={form.startTime}
            onChange={(event) =>
              onChange("startTime", event.target.value)
            }
            className={inputClass}
          />

        </Field>

        <Field label="End time (IST)">

          <input
            type="time"
            required
            min="06:00"
            max="20:00"
            value={form.endTime}
            onChange={(event) =>
              onChange("endTime", event.target.value)
            }
            className={inputClass}
          />

        </Field>

      </div>

      <div>

        <p className="mb-3 text-sm font-semibold">
          Weekly offs
        </p>

        <div className="flex flex-wrap gap-2">

          {WEEKDAYS.map((day) => {
            const selected = form.weeklyOffs.includes(day);

            return (
              <button
                key={day}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleDay(day)}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  selected
                    ? "border-[#FFB800] bg-[#FFB800]/10 text-[#16181D]"
                    : "border-[#E5E7EB] bg-white text-[#6B7280]"
                }`}
              >
                {labelOf(day).slice(0, 3)}
              </button>
            );
          })}

        </div>

      </div>

    </div>
  );
}

// =====================================
// CREATE / EDIT INSTRUCTOR FORM
// =====================================

function InstructorEditor({
  instructor,
  onClose,
  onSuccess,
}) {
  const [form, setForm] = useState({
    userId: normalizeId(instructor?.user),
    gender: instructor?.gender || "male",

    vehicleTypes:
      instructor?.vehicleTypes || ["car"],

    canTeachSimulator:
      Boolean(instructor?.canTeachSimulator),

    experienceYears:
      instructor?.experienceYears ?? 0,

    languages:
      (instructor?.languages || ["Hindi", "Marathi"]).join(", "),

    hourlyRate:
      instructor?.hourlyRatePaise != null
        ? (instructor.hourlyRatePaise / 100).toFixed(2)
        : "",

    licenceNumber:
      instructor?.drivingLicence?.number || "",

    licenceIssueDate:
      dateInputValue(instructor?.drivingLicence?.issueDate),

    licenceExpiry:
      dateInputValue(instructor?.drivingLicence?.expiryDate),

    licenceVerified:
      Boolean(instructor?.drivingLicence?.verified),

    joiningDate:
      dateInputValue(instructor?.joiningDate || new Date()),

    ...getInitialShift(instructor),
  });

  function change(key, value) {
    setForm((previous) => ({
      ...previous,

      [key]: value,

      ...(
        ["licenceNumber", "licenceIssueDate", "licenceExpiry"].includes(key)
          ? { licenceVerified: false }
          : {}
      ),
    }));
  }

  function toggleVehicle(type) {
    setForm((previous) => ({
      ...previous,

      vehicleTypes: previous.vehicleTypes.includes(type)
        ? previous.vehicleTypes.filter((item) => item !== type)
        : [...previous.vehicleTypes, type],
    }));
  }

  return (
    <FormDialog
      title={instructor ? "Edit instructor profile" : "Add instructor"}
      description={
        instructor
          ? getName(instructor)
          : "Create a training profile for an existing instructor user."
      }
      submitLabel={instructor ? "Save profile" : "Create instructor"}
      onClose={onClose}
      onSubmit={() => saveInstructor(form, instructor?.id)}
      onSuccess={onSuccess}
    >

      {!instructor && (
        <>

          <Field label="Registered instructor user ID">

            <input
              required
              minLength={24}
              maxLength={24}
              pattern="[a-fA-F0-9]{24}"
              value={form.userId}
              onChange={(event) =>
                change("userId", event.target.value.trim())
              }
              placeholder="24-character MongoDB user ID"
              className={inputClass}
            />

          </Field>

          <p className="rounded-xl border border-[#E5E7EB] p-3 text-xs leading-6 text-[#6B7280]">
            The user must already have the instructor role,
            an active account and verified email.
            Obtain the actual user ID from your backend administrator.
          </p>

        </>
      )}

      <div className="grid gap-4 sm:grid-cols-2">

        <SelectField
          label="Gender"
          value={form.gender}
          options={["male", "female", "other"]}
          onChange={(value) => change("gender", value)}
        />

        <Field label="Experience (years)">

          <input
            type="number"
            required
            min="0"
            step="0.5"
            value={form.experienceYears}
            onChange={(event) =>
              change("experienceYears", event.target.value)
            }
            className={inputClass}
          />

        </Field>

      </div>

      <Field label="Languages">

        <input
          value={form.languages}
          onChange={(event) =>
            change("languages", event.target.value)
          }
          placeholder="Hindi, Marathi, English"
          className={inputClass}
        />

      </Field>

      <div>

        <p className="mb-3 text-sm font-semibold">
          Training qualifications
        </p>

        <div className="grid gap-2 sm:grid-cols-2">

          {["car", "scooter"].map((type) => (
            <label
              key={type}
              className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] p-3 text-sm"
            >

              <input
                type="checkbox"
                checked={form.vehicleTypes.includes(type)}
                onChange={() => toggleVehicle(type)}
                className="h-4 w-4 accent-[#FFB800]"
              />

              {labelOf(type)} training

            </label>
          ))}

          <label className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] p-3 text-sm sm:col-span-2">

            <input
              type="checkbox"
              checked={form.canTeachSimulator}
              onChange={(event) =>
                change("canTeachSimulator", event.target.checked)
              }
              className="h-4 w-4 accent-[#FFB800]"
            />

            Can teach simulator sessions

          </label>

        </div>

      </div>

      <Field label="Hourly rate (Rs)">

        <input
          type="number"
          min="0"
          step="0.01"
          required
          value={form.hourlyRate}
          onChange={(event) =>
            change("hourlyRate", event.target.value)
          }
          className={inputClass}
        />

      </Field>

      {/* DRIVING LICENCE */}

      <div className="space-y-4 border-t border-[#E5E7EB] pt-4">

        <h3 className="font-heading font-bold">
          Driving licence
        </h3>

        <Field label="Licence number">

          <input
            required
            value={form.licenceNumber}
            onChange={(event) =>
              change("licenceNumber", event.target.value.toUpperCase())
            }
            className={inputClass}
          />

        </Field>

        <div className="grid gap-4 sm:grid-cols-2">

          <Field label="Issue date">

            <input
              type="date"
              required
              value={form.licenceIssueDate}
              onChange={(event) =>
                change("licenceIssueDate", event.target.value)
              }
              className={inputClass}
            />

          </Field>

          <Field label="Expiry date">

            <input
              type="date"
              required
              value={form.licenceExpiry}
              onChange={(event) =>
                change("licenceExpiry", event.target.value)
              }
              className={inputClass}
            />

          </Field>

        </div>

        <label className="flex items-start gap-3 rounded-xl border border-[#E5E7EB] p-3 text-sm">

          <input
            type="checkbox"
            checked={form.licenceVerified}
            onChange={(event) =>
              change("licenceVerified", event.target.checked)
            }
            className="mt-1 h-4 w-4 accent-[#FFB800]"
          />

          I have verified the original driving licence.

        </label>

      </div>

      {/* INITIAL SHIFT ON CREATION */}

      {!instructor && (
        <div className="space-y-4 border-t border-[#E5E7EB] pt-4">

          <h3 className="font-heading font-bold">
            Working schedule
          </h3>

          <ShiftFields
            form={form}
            onChange={change}
          />

          <Field label="Joining date">

            <input
              type="date"
              value={form.joiningDate}
              onChange={(event) =>
                change("joiningDate", event.target.value)
              }
              className={inputClass}
            />

          </Field>

        </div>
      )}

    </FormDialog>
  );
}

// =====================================
// SHIFT EDITOR
// =====================================

function ShiftEditor({
  instructor,
  onClose,
  onSuccess,
}) {
  const [form, setForm] = useState(
    () => getInitialShift(instructor)
  );

  function change(key, value) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  return (
    <FormDialog
      title="Manage instructor shift"
      description={getName(instructor)}
      submitLabel="Save shift"
      onClose={onClose}
      onSubmit={() =>
        updateInstructorShift(instructor.id, form)
      }
      onSuccess={onSuccess}
    >

      <ShiftFields
        form={form}
        onChange={change}
      />

      <p className="text-xs leading-6 text-[#6B7280]">
        Working hours must be within 6 AM and 8 PM.
        Check existing bookings when changing an instructor's schedule.
      </p>

    </FormDialog>
  );
}

// =====================================
// STATUS EDITOR
// =====================================

function InstructorStatusEditor({
  instructor,
  onClose,
  onSuccess,
}) {
  const [status, setStatus] = useState(
    instructor.status
  );

  return (
    <FormDialog
      title="Update instructor status"
      description={getName(instructor)}
      submitLabel="Update status"
      onClose={onClose}
      onSubmit={() =>
        updateInstructorStatus(instructor.id, status)
      }
      onSuccess={onSuccess}
    >

      <SelectField
        label="Profile status"
        value={status}
        options={INSTRUCTOR_STATUSES}
        onChange={setStatus}
      />

      <p className="text-xs leading-6 text-[#6B7280]">
        An active profile does not guarantee lesson availability.
        The backend also checks the user's account, licence,
        shifts, approved leaves and scheduling rules.
      </p>

    </FormDialog>
  );
}

// =====================================
// LEAVE REQUEST FORM
// =====================================

function LeaveEditor({
  instructor,
  onClose,
  onSuccess,
}) {
  const [form, setForm] = useState({
    type: "casual",
    startDate: "",
    endDate: "",
    reason: "",
  });

  function change(key, value) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  return (
    <FormDialog
      title="Apply instructor leave"
      description={getName(instructor)}
      submitLabel="Submit leave request"
      onClose={onClose}
      onSubmit={() =>
        applyInstructorLeave(instructor.id, form)
      }
      onSuccess={onSuccess}
    >

      <SelectField
        label="Leave type"
        value={form.type}
        options={LEAVE_TYPES}
        onChange={(value) => change("type", value)}
      />

      <Field label="Start date and time (IST)">

        <input
          type="datetime-local"
          required
          value={form.startDate}
          onChange={(event) =>
            change("startDate", event.target.value)
          }
          className={inputClass}
        />

      </Field>

      <Field label="End date and time (IST)">

        <input
          type="datetime-local"
          required
          value={form.endDate}
          onChange={(event) =>
            change("endDate", event.target.value)
          }
          className={inputClass}
        />

      </Field>

      <Field label="Reason">

        <textarea
          rows={3}
          maxLength={500}
          value={form.reason}
          onChange={(event) =>
            change("reason", event.target.value)
          }
          placeholder="Reason for leave request"
          className={inputClass}
        />

      </Field>

      <p className="text-xs text-[#6B7280]">
        Leave requests must be approved before they affect
        instructor eligibility for new bookings.
      </p>

    </FormDialog>
  );
}

// =====================================
// INSTRUCTOR CARD
// =====================================

function InstructorCard({
  instructor,
  onAction,
  onDetails,
}) {
  const reduced = useReducedMotion();

  const name = getName(instructor);

  const licenceDays = daysRemaining(
    instructor.drivingLicence?.expiryDate
  );

  const licenceExpired = Boolean(
    instructor.isLicenceExpired ||
    (licenceDays !== null && licenceDays < 0)
  );

  const licenceWarning =
    licenceExpired ||
    (licenceDays !== null && licenceDays <= 15);

  return (
    <Motion.article
      initial={
        reduced
          ? false
          : { opacity: 0, y: 6 }
      }
      animate={{
        opacity: 1,
        y: 0,
      }}
      whileHover={
        reduced
          ? undefined
          : { y: -3 }
      }
      transition={{ duration: 0.2 }}
      className="flex flex-col rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
    >

      <div className="flex items-start gap-3">

        <LearnerAvatar name={name} />

        <div className="min-w-0 flex-1">

          <h2 className="break-words font-heading text-base font-bold">
            {name}
          </h2>

          <p className="mt-1 break-all text-xs text-[#6B7280]">
            {instructor.employeeId}
          </p>

        </div>

        <StatusBadge status={instructor.status} />

      </div>

      <div className="my-5 space-y-3 text-sm text-[#525866]">

        <div className="flex items-center gap-2">

          <UserRound size={17} />

          {labelOf(instructor.gender)}
          {" · "}
          {instructor.experienceYears || 0} years experience

        </div>

        <div className="flex items-center gap-2">

          <CarFront size={17} />

          {(instructor.vehicleTypes || [])
            .map(labelOf)
            .join(" + ")}

        </div>

        <div className="flex items-center gap-2">

          <Clock size={17} />

          {labelOf(instructor.shift)} shift

        </div>

      </div>

      {/* WORKING HOURS */}

      <div className="rounded-xl bg-[#F8F9FB] p-4">

        <p className="text-xs text-[#6B7280]">
          Working hours
        </p>

        <p className="mt-1 font-heading text-lg font-bold">
          {instructor.workingHours?.startTime || "—"}
          {" – "}
          {instructor.workingHours?.endTime || "—"}
        </p>

        <p className="mt-2 text-xs text-[#6B7280]">
          Weekly offs:{" "}
          {instructor.weeklyOffs?.length
            ? instructor.weeklyOffs.map(labelOf).join(", ")
            : "None"}
        </p>

      </div>

      {/* LICENCE STATUS */}

      <div className="mt-4 flex items-start gap-2">

        <ShieldCheck
          size={18}
          className={
            licenceWarning ||
            !instructor.drivingLicence?.verified
              ? "text-[#E5484D]"
              : "text-[#1FA971]"
          }
        />

        <div>

          <p className="text-xs font-semibold">
            {instructor.drivingLicence?.verified
              ? "Licence verified"
              : "Licence not verified"}
          </p>

          <p className={`mt-1 text-xs ${
            licenceWarning
              ? "text-[#E5484D]"
              : "text-[#6B7280]"
          }`}>

            {licenceExpired
              ? "Licence expired"
              : licenceDays === null
                ? "Expiry unavailable"
                : `${Math.max(0, licenceDays)} days until expiry`}

          </p>

        </div>

      </div>

      <div className="mt-4 flex items-center justify-between gap-3 text-sm">

        <span className="text-[#6B7280]">
          Hourly rate
        </span>

        <strong>
          {formatMoney(
            Number(instructor.hourlyRatePaise || 0) / 100
          )}
          /hr
        </strong>

      </div>

      {instructor.user?.status === "inactive" && (
        <p className="mt-3 text-xs text-[#E5484D]">
          Underlying user account is inactive.
        </p>
      )}

      {/* ACTIONS */}

      <div className="mt-auto space-y-2 pt-5">

        <button
          type="button"
          onClick={() => onDetails(instructor)}
          className={`${secondaryButton} w-full`}
        >

          View profile & leaves

          <ArrowRight size={16} />

        </button>

        <div className="grid grid-cols-2 gap-2">

          <button
            type="button"
            onClick={() => onAction("shift", instructor)}
            className={secondaryButton}
          >

            <Clock size={16} />

            Shift

          </button>

          <button
            type="button"
            onClick={() => onAction("status", instructor)}
            className={secondaryButton}
          >

            <Power size={16} />

            Status

          </button>

        </div>

      </div>

    </Motion.article>
  );
}

// =====================================
// INSTRUCTOR DETAILS & LEAVE APPROVAL
// =====================================

function InstructorDetails({
  instructor,
  onClose,
  onAction,
  onRefresh,
}) {
  const loader = useCallback(
    (signal) =>
      getInstructorDetails(instructor.id, signal),
    [instructor.id]
  );

  const resource = useApiResource(loader);

  const [busy, setBusy] = useState("");

  const [error, setError] = useState("");

  const [notice, setNotice] = useState("");

  const record = resource.data || instructor;

  const leaves = [...(record.leaves || [])]
    .sort(
      (first, second) =>
        new Date(second.startDate).getTime() -
        new Date(first.startDate).getTime()
    );

  async function handleLeaveAction(leave, status) {
    const leaveId = normalizeId(leave);

    if (busy) return;

    if (
      !window.confirm(
        `Confirm leave status: ${labelOf(status)}?`
      )
    ) {
      return;
    }

    setBusy(leaveId);

    setError("");
    setNotice("");

    try {
      const response = await updateInstructorLeave(
        instructor.id,
        leaveId,
        status
      );

      setNotice(
        response.message || "Leave status updated."
      );

      resource.refresh();
      onRefresh();

    } catch (err) {
      setError(
        err.message || "Unable to update leave status."
      );
    } finally {
      setBusy("");
    }
  }

  return (
    <DetailsDialog
      title={getName(record)}
      description={record.employeeId}
      onClose={onClose}
    >

      {resource.error ? (
        <ErrorState
          message={resource.error}
          onRetry={resource.refresh}
        />
      ) : resource.loading ? (
        <LoadingCards />
      ) : (
        <>

          <div className="flex flex-wrap items-center justify-between gap-4">

            <div className="flex items-center gap-3">

              <LearnerAvatar
                name={getName(record)}
                large
              />

              <div>

                <p className="text-sm font-semibold">
                  {record.user?.email || "Email unavailable"}
                </p>

                <p className="mt-1 text-sm text-[#6B7280]">
                  {record.user?.phone || "Phone unavailable"}
                </p>

              </div>

            </div>

            <StatusBadge status={record.status} />

          </div>

          <div className="grid gap-4 sm:grid-cols-2">

            <div className="rounded-xl bg-[#F8F9FB] p-4">

              <p className="text-xs text-[#6B7280]">
                Hourly rate
              </p>

              <p className="mt-2 font-heading font-bold">
                {formatMoney(Number(record.hourlyRatePaise || 0) / 100)}
              </p>

            </div>

            <div className="rounded-xl bg-[#F8F9FB] p-4">

              <p className="text-xs text-[#6B7280]">
                Joining date
              </p>

              <p className="mt-2 font-heading font-bold">
                {formatDate(record.joiningDate)}
              </p>

            </div>

          </div>

          <div className="rounded-xl border border-[#E5E7EB] p-4">

            <h3 className="font-heading font-semibold">
              Driving licence details
            </h3>

            <p className="mt-3 text-sm text-[#6B7280]">
              Number: {record.drivingLicence?.number || "Not available"}
            </p>

            <p className="mt-2 text-sm text-[#6B7280]">
              Issued: {formatDate(record.drivingLicence?.issueDate)}
            </p>

            <p className="mt-2 text-sm text-[#6B7280]">
              Expiry: {formatDate(record.drivingLicence?.expiryDate)}
            </p>

            <p className="mt-2 text-sm text-[#6B7280]">
              Verified: {record.drivingLicence?.verified ? "Yes" : "No"}
            </p>

          </div>

          <button
            type="button"
            disabled={Boolean(busy)}
            onClick={() => onAction("edit", record)}
            className={secondaryButton}
          >
            Edit instructor profile
          </button>

          {/* LEAVE MANAGEMENT */}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-5">

            <h3 className="font-heading text-lg font-bold">
              Leave requests
            </h3>

            <button
              type="button"
              disabled={
                record.status !== "active" ||
                Boolean(busy)
              }
              onClick={() => onAction("leave", record)}
              className={primaryButton}
            >

              <Plus size={17} />

              Apply leave

            </button>

          </div>

          <SuccessNotice
            message={notice}
            onDismiss={() => setNotice("")}
          />

          {error && <ErrorState message={error} />}

          {leaves.length === 0 ? (
            <EmptyState
              title="No leave requests"
              description="Instructor leave applications will appear here."
            />
          ) : (
            <div className="space-y-3">

              {leaves.map((leave) => (
                <div
                  key={normalizeId(leave)}
                  className="rounded-xl border border-[#E5E7EB] p-4"
                >

                  <div className="flex items-center justify-between gap-3">

                    <p className="font-semibold">
                      {labelOf(leave.type)} leave
                    </p>

                    <StatusBadge
                      status={
                        leave.status === "approved"
                          ? "active"
                          : leave.status === "rejected"
                            ? "lost"
                            : leave.status
                      }
                    >
                      {labelOf(leave.status)}
                    </StatusBadge>

                  </div>

                  <p className="mt-2 text-xs leading-6 text-[#525866]">
                    {formatDateTime(leave.startDate)}
                    {" – "}
                    {formatDateTime(leave.endDate)}
                  </p>

                  {leave.reason && (
                    <p className="mt-2 text-sm text-[#6B7280]">
                      {leave.reason}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap gap-2">

                    {leave.status === "pending" && (
                      <>

                        <button
                          type="button"
                          disabled={Boolean(busy)}
                          onClick={() =>
                            handleLeaveAction(leave, "approved")
                          }
                          className={primaryButton}
                        >
                          Approve
                        </button>

                        <button
                          type="button"
                          disabled={Boolean(busy)}
                          onClick={() =>
                            handleLeaveAction(leave, "rejected")
                          }
                          className={secondaryButton}
                        >
                          Reject
                        </button>

                      </>
                    )}

                    {["pending", "approved"].includes(leave.status) && (
                      <button
                        type="button"
                        disabled={Boolean(busy)}
                        onClick={() =>
                          handleLeaveAction(leave, "cancelled")
                        }
                        className={secondaryButton}
                      >
                        Cancel leave
                      </button>
                    )}

                  </div>

                </div>
              ))}

            </div>
          )}

          <p className="text-xs leading-6 text-[#6B7280]">
            Approved leave affects eligibility for new bookings.
            Review existing lessons separately; leave approval
            does not automatically recover already scheduled lessons.
          </p>

        </>
      )}

    </DetailsDialog>
  );
}

// =====================================
// MAIN INSTRUCTOR PAGE
// =====================================

const PAGE_SIZE = 12;

export default function Instructors() {
  const resource = useApiResource(getInstructors);

  const statsResource = useApiResource(
    getInstructorStats
  );

  const [search, setSearch] = useState("");

  const [status, setStatus] = useState("all");

  const [shift, setShift] = useState("all");

  const [gender, setGender] = useState("all");

  const [page, setPage] = useState(1);

  const [editor, setEditor] = useState(null);

  const [details, setDetails] = useState(null);

  const [notice, setNotice] = useState("");

  const stats = statsResource.data;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return (resource.data || []).filter((instructor) => {

      const searchable = [
        getName(instructor),
        instructor.employeeId,
        instructor.user?.email,
        instructor.user?.phone,
        ...(instructor.languages || []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        (!query || searchable.includes(query)) &&

        (
          status === "all" ||
          instructor.status === status
        ) &&

        (
          shift === "all" ||
          instructor.shift === shift
        ) &&

        (
          gender === "all" ||
          instructor.gender === gender
        )
      );

    });

  }, [
    resource.data,
    search,
    status,
    shift,
    gender,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  function refreshAll() {
    resource.refresh();
    statsResource.refresh();
  }

  function openEditor(type, instructor = null) {
    setDetails(null);

    setEditor({
      type,
      instructor,
    });
  }

  function handleSaved(response) {
    const previousEditor = editor;

    setEditor(null);

    setNotice(
      response.message || "Instructor updated successfully."
    );

    refreshAll();

    if (
      previousEditor?.type === "leave" &&
      previousEditor.instructor
    ) {
      setDetails(previousEditor.instructor);
    }
  }

  const modalProps = {
    instructor: editor?.instructor,

    onClose: () => setEditor(null),

    onSuccess: handleSaved,
  };

  return (
    <AnimatedPage>

      <PageHeader
        title="Instructors"
        description="Manage instructor profiles, working shifts, qualifications and leave requests."
      >

        <button
          type="button"
          onClick={refreshAll}
          className={secondaryButton}
        >

          <RefreshCw size={16} />

          Refresh

        </button>

        <button
          type="button"
          onClick={() => openEditor("create")}
          className={primaryButton}
        >

          <Plus size={19} />

          Add instructor

        </button>

      </PageHeader>

      {/* INSTRUCTOR STATISTICS */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <StatCard
          title="Total instructors"
          value={stats?.total}
          icon={UsersRound}
        />

        <StatCard
          title="Active instructors"
          value={stats?.active}
          icon={UserCheck}
        />

        <StatCard
          title="Active women instructors"
          value={stats?.female}
          icon={UserRound}
        />

        <StatCard
          title="Currently on approved leave"
          value={stats?.onLeave}
          icon={CalendarDays}
        />

      </div>

      {statsResource.error && (
        <ErrorState
          message={statsResource.error}
          onRetry={statsResource.refresh}
        />
      )}

      {stats?.expiredLicences > 0 && (
        <div className="flex items-center gap-3 rounded-xl border border-[#E5484D]/20 bg-[#E5484D]/5 p-4 text-sm text-[#E5484D]">

          <CircleAlert size={20} />

          {stats.expiredLicences} instructor licence records
          have expired.

        </div>
      )}

      <SuccessNotice
        message={notice}
        onDismiss={() => setNotice("")}
      />

      {/* SEARCH AND FILTERS */}

      <div className="flex flex-col gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 xl:flex-row">

        <div className="relative flex-1">

          <Search
            size={19}
            className="pointer-events-none absolute left-3 top-3 text-[#9CA3AF]"
          />

          <input
            type="search"
            aria-label="Search instructors"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search name, employee ID or phone"
            className={`${inputClass} pl-10`}
          />

        </div>

        <select
          aria-label="Filter instructor gender"
          value={gender}
          onChange={(event) => {
            setGender(event.target.value);
            setPage(1);
          }}
          className={`${inputClass} xl:max-w-[165px]`}
        >

          <option value="all">All genders</option>

          <option value="male">Male</option>

          <option value="female">Female</option>

          <option value="other">Other</option>

        </select>

        <select
          aria-label="Filter shift"
          value={shift}
          onChange={(event) => {
            setShift(event.target.value);
            setPage(1);
          }}
          className={`${inputClass} xl:max-w-[165px]`}
        >

          <option value="all">All shifts</option>

          {SHIFT_OPTIONS.map((item) => (
            <option key={item} value={item}>
              {labelOf(item)}
            </option>
          ))}

        </select>

        <select
          aria-label="Filter instructor status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className={`${inputClass} xl:max-w-[165px]`}
        >

          <option value="all">All statuses</option>

          {INSTRUCTOR_STATUSES.map((item) => (
            <option key={item} value={item}>
              {labelOf(item)}
            </option>
          ))}

        </select>

      </div>

      {/* LIVE INSTRUCTOR DIRECTORY */}

      {resource.error ? (
        <ErrorState
          message={resource.error}
          onRetry={resource.refresh}
        />
      ) : resource.loading ? (
        <LoadingCards />
      ) : visible.length === 0 ? (
        <EmptyState
          title="No instructor profiles found"
          description="Add an instructor profile using an existing verified instructor account, or change your filters."
        >

          <button
            type="button"
            onClick={() => openEditor("create")}
            className={primaryButton}
          >

            <Plus size={17} />

            Add instructor

          </button>

        </EmptyState>
      ) : (
        <>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">

            {visible.map((instructor) => (
              <InstructorCard
                key={instructor.id}
                instructor={instructor}
                onAction={openEditor}
                onDetails={setDetails}
              />
            ))}

          </div>

          <Pagination
            page={currentPage}
            totalPages={totalPages}
            onChange={setPage}
          />

        </>
      )}

      {/* DIALOGS */}

      {editor?.type === "create" && (
        <InstructorEditor {...modalProps} />
      )}

      {editor?.type === "edit" && (
        <InstructorEditor {...modalProps} />
      )}

      {editor?.type === "shift" && (
        <ShiftEditor {...modalProps} />
      )}

      {editor?.type === "status" && (
        <InstructorStatusEditor {...modalProps} />
      )}

      {editor?.type === "leave" && (
        <LeaveEditor {...modalProps} />
      )}

      {details && (
        <InstructorDetails
          key={details.id}
          instructor={details}
          onClose={() => setDetails(null)}
          onAction={openEditor}
          onRefresh={refreshAll}
        />
      )}

    </AnimatedPage>
  );
}