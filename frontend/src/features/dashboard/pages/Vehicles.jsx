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
  Bike,
  CarFront,
  CircleCheck,
  CircleAlert,
  Gauge,
  Wrench,
  CalendarDays,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Power,
  FileText,
  AlertTriangle,
} from "lucide-react";

import useApiResource from "../hooks/useApiResource.js";

import {
  formatDate,
  formatMoney,
} from "../services/admissionsApi.js";

import {
  VEHICLE_STATUSES,
  FUEL_TYPES,
  MAINTENANCE_TYPES,
  labelOf,
  dateInputValue,
  daysRemaining,
  getVehicles,
  getVehicleStats,
  getVehicleDetails,
  saveVehicle,
  updateVehicleStatus,
  updateOdometer,
  addMaintenance,
  reportVehicleBreakdown,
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
  FormDialog,
  inputClass,
  primaryButton,
  secondaryButton,
} from "../components/AdmissionUI.jsx";

import {
  DetailsDialog,
} from "../components/EnrollmentUI.jsx";

// =====================================
// SELECT FIELD
// =====================================

function SelectField({
  label,
  value,
  options,
  onChange,
  disabled,
}) {
  return (
    <Field label={label}>

      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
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
// VEHICLE FORM
// =====================================

function VehicleEditor({
  vehicle,
  onClose,
  onSuccess,
}) {
  const [form, setForm] = useState({
    registrationNumber: vehicle?.registrationNumber || "",
    brand: vehicle?.brand || "",
    model: vehicle?.model || "",
    vehicleType: vehicle?.vehicleType || "car",

    manufacturingYear:
      vehicle?.manufacturingYear || new Date().getFullYear(),

    transmission: vehicle?.transmission || "manual",
    fuelType: vehicle?.fuelType || "petrol",
    color: vehicle?.color || "",

    insurancePolicy: vehicle?.insurance?.policyNumber || "",
    insuranceExpiry: dateInputValue(vehicle?.insurance?.expiryDate),

    pucNumber: vehicle?.puc?.certificateNumber || "",
    pucExpiry: dateInputValue(vehicle?.puc?.expiryDate),

    fitnessNumber: vehicle?.fitnessCertificate?.certificateNumber || "",
    fitnessExpiry: dateInputValue(vehicle?.fitnessCertificate?.expiryDate),

    odometerReading: vehicle?.odometerReading ?? 0,

    hasDualControls: Boolean(vehicle?.hasDualControls),
  });

  function change(key, value) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  return (
    <FormDialog
      title={vehicle ? "Edit vehicle" : "Add vehicle"}
      description="Manage vehicle specifications and documentation."
      submitLabel={vehicle ? "Save changes" : "Create vehicle"}
      onClose={onClose}
      onSubmit={() => saveVehicle(form, vehicle?.id)}
      onSuccess={onSuccess}
    >

      <Field label="Registration number">
        <input
          required
          value={form.registrationNumber}
          onChange={(event) =>
            change("registrationNumber", event.target.value.toUpperCase())
          }
          placeholder="MH12AB1234"
          className={inputClass}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">

        <Field label="Brand">
          <input
            required
            value={form.brand}
            onChange={(event) =>
              change("brand", event.target.value)
            }
            placeholder="Maruti Suzuki"
            className={inputClass}
          />
        </Field>

        <Field label="Model">
          <input
            required
            value={form.model}
            onChange={(event) =>
              change("model", event.target.value)
            }
            placeholder="Swift"
            className={inputClass}
          />
        </Field>

        <SelectField
          label="Vehicle type"
          value={form.vehicleType}
          options={["car", "scooter"]}
          disabled={Boolean(vehicle)}
          onChange={(value) => {
            setForm((previous) => ({
              ...previous,
              vehicleType: value,
              hasDualControls:
                value === "car" && previous.hasDualControls,
            }));
          }}
        />

        <Field label="Manufacturing year">
          <input
            type="number"
            required
            min="1900"
            max={new Date().getFullYear() + 1}
            step="1"
            value={form.manufacturingYear}
            onChange={(event) =>
              change("manufacturingYear", event.target.value)
            }
            className={inputClass}
          />
        </Field>

        <SelectField
          label="Transmission"
          value={form.transmission}
          options={["manual", "automatic"]}
          onChange={(value) => change("transmission", value)}
        />

        <SelectField
          label="Fuel type"
          value={form.fuelType}
          options={FUEL_TYPES}
          onChange={(value) => change("fuelType", value)}
        />

        <Field label="Colour">
          <input
            value={form.color}
            onChange={(event) =>
              change("color", event.target.value)
            }
            placeholder="White"
            className={inputClass}
          />
        </Field>

        {!vehicle && (
          <Field label="Current odometer (km)">
            <input
              type="number"
              min="0"
              step="0.1"
              required
              value={form.odometerReading}
              onChange={(event) =>
                change("odometerReading", event.target.value)
              }
              className={inputClass}
            />
          </Field>
        )}

      </div>

      {form.vehicleType === "car" && (
        <label className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] p-3 text-sm">

          <input
            type="checkbox"
            checked={form.hasDualControls}
            onChange={(event) =>
              change("hasDualControls", event.target.checked)
            }
            className="h-4 w-4 accent-[#FFB800]"
          />

          Vehicle has instructor dual controls

        </label>
      )}

      {/* INSURANCE */}

      <div className="space-y-4 border-t border-[#E5E7EB] pt-4">

        <h3 className="font-heading font-semibold">
          Insurance
        </h3>

        <div className="grid gap-4 sm:grid-cols-2">

          <Field label="Policy number">
            <input
              required
              value={form.insurancePolicy}
              onChange={(event) =>
                change("insurancePolicy", event.target.value)
              }
              className={inputClass}
            />
          </Field>

          <Field label="Expiry date">
            <input
              type="date"
              required
              value={form.insuranceExpiry}
              onChange={(event) =>
                change("insuranceExpiry", event.target.value)
              }
              className={inputClass}
            />
          </Field>

        </div>

      </div>

      {/* PUC */}

      <div className="space-y-4 border-t border-[#E5E7EB] pt-4">

        <h3 className="font-heading font-semibold">
          PUC certificate
        </h3>

        <div className="grid gap-4 sm:grid-cols-2">

          <Field label="Certificate number">
            <input
              value={form.pucNumber}
              onChange={(event) =>
                change("pucNumber", event.target.value)
              }
              className={inputClass}
            />
          </Field>

          <Field label="Expiry date">
            <input
              type="date"
              required={form.fuelType !== "electric"}
              value={form.pucExpiry}
              onChange={(event) =>
                change("pucExpiry", event.target.value)
              }
              className={inputClass}
            />
          </Field>

        </div>

        {form.fuelType === "electric" && (
          <p className="text-xs text-[#6B7280]">
            PUC expiry is optional for electric vehicles.
          </p>
        )}

      </div>

      {/* FITNESS CERTIFICATE */}

      <div className="space-y-4 border-t border-[#E5E7EB] pt-4">

        <h3 className="font-heading font-semibold">
          Fitness certificate
        </h3>

        <div className="grid gap-4 sm:grid-cols-2">

          <Field label="Certificate number">
            <input
              value={form.fitnessNumber}
              onChange={(event) =>
                change("fitnessNumber", event.target.value)
              }
              className={inputClass}
            />
          </Field>

          <Field label="Expiry date">
            <input
              type="date"
              value={form.fitnessExpiry}
              onChange={(event) =>
                change("fitnessExpiry", event.target.value)
              }
              className={inputClass}
            />
          </Field>

        </div>

      </div>

    </FormDialog>
  );
}

// =====================================
// VEHICLE STATUS FORM
// =====================================

function VehicleStatusEditor({
  vehicle,
  onClose,
  onSuccess,
}) {
  const [status, setStatus] = useState(
    vehicle.status === "breakdown"
      ? "maintenance"
      : vehicle.status
  );

  const [confirmed, setConfirmed] = useState(false);

  return (
    <FormDialog
      title="Update vehicle status"
      description={vehicle.registrationNumber}
      onClose={onClose}
      submitLabel="Update status"
      onSubmit={() =>
        updateVehicleStatus(vehicle.id, status)
      }
      onSuccess={onSuccess}
    >

      <SelectField
        label="Vehicle status"
        value={status}
        options={["active", "maintenance", "inactive"]}
        onChange={(value) => {
          setStatus(value);
          setConfirmed(false);
        }}
      />

      {status === "active" && (
        <label className="flex items-start gap-3 rounded-xl border border-[#E5E7EB] p-3 text-sm">

          <input
            type="checkbox"
            required
            checked={confirmed}
            onChange={(event) =>
              setConfirmed(event.target.checked)
            }
            className="mt-1 h-4 w-4 accent-[#FFB800]"
          />

          I confirm this vehicle is ready for training and
          any required repairs have been completed.

        </label>
      )}

      <p className="text-xs leading-6 text-[#6B7280]">
        The backend checks document expiry before activation.
        Changing maintenance or inactive status does not
        automatically recover already scheduled lessons.
      </p>

    </FormDialog>
  );
}

// =====================================
// BREAKDOWN FORM
// =====================================

function BreakdownEditor({
  vehicle,
  onClose,
  onSuccess,
}) {
  const [reason, setReason] = useState("");

  return (
    <FormDialog
      title="Report breakdown"
      description={`${vehicle.brand} ${vehicle.model} — ${vehicle.registrationNumber}`}
      onClose={onClose}
      submitLabel="Report breakdown"
      onSubmit={() =>
        reportVehicleBreakdown(vehicle.id, reason)
      }
      onSuccess={onSuccess}
    >

      <div className="flex items-start gap-3 rounded-xl bg-[#E5484D]/10 p-4 text-sm text-[#E5484D]">

        <AlertTriangle
          size={21}
          className="shrink-0"
        />

        <p>
          This marks the vehicle unavailable and triggers
          the backend's recovery process for affected lessons.
        </p>

      </div>

      <Field label="Breakdown reason">

        <textarea
          rows={4}
          required
          maxLength={500}
          value={reason}
          onChange={(event) =>
            setReason(event.target.value)
          }
          placeholder="Describe the actual mechanical problem"
          className={inputClass}
        />

      </Field>

      <p className="text-xs leading-5 text-[#6B7280]">
        If the request fails after submission, refresh the fleet
        before retrying. The vehicle status may already have changed.
      </p>

    </FormDialog>
  );
}

// =====================================
// ODOMETER FORM
// =====================================

function OdometerEditor({
  vehicle,
  onClose,
  onSuccess,
}) {
  const [reading, setReading] = useState(
    String(vehicle.odometerReading || 0)
  );

  return (
    <FormDialog
      title="Update odometer"
      description={vehicle.registrationNumber}
      submitLabel="Save reading"
      onClose={onClose}
      onSubmit={() => updateOdometer(vehicle, reading)}
      onSuccess={onSuccess}
    >

      <p className="text-sm text-[#6B7280]">
        Previous reading:{" "}
        <strong className="text-[#16181D]">
          {Number(vehicle.odometerReading || 0).toLocaleString("en-IN")} km
        </strong>
      </p>

      <Field label="New reading (km)">

        <input
          type="number"
          required
          min={vehicle.odometerReading || 0}
          step="0.1"
          value={reading}
          onChange={(event) =>
            setReading(event.target.value)
          }
          className={inputClass}
        />

      </Field>

    </FormDialog>
  );
}

// =====================================
// MAINTENANCE FORM
// =====================================

function MaintenanceEditor({
  vehicle,
  onClose,
  onSuccess,
}) {
  const [form, setForm] = useState({
    type: "regular_service",
    description: "",
    cost: "0",
    serviceDate: dateInputValue(new Date()),
    nextServiceDate: "",
  });

  function change(key, value) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  return (
    <FormDialog
      title="Add maintenance record"
      description={vehicle.registrationNumber}
      submitLabel="Save maintenance"
      onClose={onClose}
      onSubmit={() => addMaintenance(vehicle.id, form)}
      onSuccess={onSuccess}
    >

      <SelectField
        label="Maintenance type"
        value={form.type}
        options={MAINTENANCE_TYPES}
        onChange={(value) => change("type", value)}
      />

      <Field label="Description">

        <textarea
          required
          rows={3}
          value={form.description}
          onChange={(event) =>
            change("description", event.target.value)
          }
          placeholder="Oil change, brake service, tyre replacement"
          className={inputClass}
        />

      </Field>

      <Field label="Maintenance cost (Rs)">

        <input
          type="number"
          min="0"
          step="0.01"
          required
          value={form.cost}
          onChange={(event) =>
            change("cost", event.target.value)
          }
          className={inputClass}
        />

      </Field>

      <div className="grid gap-4 sm:grid-cols-2">

        <Field label="Service date">

          <input
            type="date"
            required
            value={form.serviceDate}
            onChange={(event) =>
              change("serviceDate", event.target.value)
            }
            className={inputClass}
          />

        </Field>

        <Field label="Next service date">

          <input
            type="date"
            value={form.nextServiceDate}
            onChange={(event) =>
              change("nextServiceDate", event.target.value)
            }
            className={inputClass}
          />

        </Field>

      </div>

      <p className="text-xs leading-6 text-[#6B7280]">
        A maintenance record does not change the vehicle's
        availability automatically. Update its status separately.
      </p>

    </FormDialog>
  );
}

// =====================================
// DOCUMENT EXPIRY
// =====================================

function DocumentDate({
  label,
  value,
  expired = false,
  notRequired = false,
}) {
  const remaining = daysRemaining(value);

  const warning =
    expired ||
    (remaining !== null && remaining <= 15);

  return (
    <div className="flex items-start justify-between gap-3 py-2">

      <span className="text-xs text-[#6B7280]">
        {label}
      </span>

      <div className="text-right">

        <p className={`text-xs font-semibold ${
          warning
            ? "text-[#E5484D]"
            : "text-[#16181D]"
        }`}>

          {notRequired
            ? "Not required"
            : value
              ? formatDate(value)
              : "Not recorded"}

        </p>

        {!notRequired && value && (
          <p className={`mt-1 text-[11px] ${
            warning
              ? "text-[#E5484D]"
              : "text-[#6B7280]"
          }`}>
            {expired || remaining < 0
              ? "Expired"
              : remaining === 0
                ? "Due today"
                : remaining !== null
                  ? `${remaining} days remaining`
                  : ""}
          </p>
        )}

      </div>

    </div>
  );
}

// =====================================
// VEHICLE CARD
// =====================================

function VehicleCard({
  vehicle,
  onAction,
  onDetails,
}) {
  const reduced = useReducedMotion();

  const Icon =
    vehicle.vehicleType === "scooter"
      ? Bike
      : CarFront;

  const documentsExpired = Boolean(
    vehicle.isInsuranceExpired ||
    vehicle.isPucExpired ||
    vehicle.isFitnessExpired
  );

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

      {/* VEHICLE HEADER */}

      <div className="flex items-start justify-between gap-3">

        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[#F3F4F6]">
          <Icon size={30} strokeWidth={1.7} />
        </div>

        <StatusBadge
          status={
            vehicle.status === "breakdown"
              ? "lost"
              : vehicle.status
          }
        >
          {labelOf(vehicle.status)}
        </StatusBadge>

      </div>

      <h2 className="mt-5 font-heading text-lg font-bold">
        {vehicle.brand} {vehicle.model}
      </h2>

      <p className="mt-1 font-mono text-sm font-semibold text-[#525866]">
        {vehicle.registrationNumber}
      </p>

      <p className="mt-3 text-xs text-[#6B7280]">
        {labelOf(vehicle.transmission)}
        {" · "}
        {labelOf(vehicle.fuelType)}
        {" · "}
        {vehicle.manufacturingYear}
      </p>

      {/* DOCUMENTS */}

      <div className="my-4 divide-y divide-[#E5E7EB] rounded-xl bg-[#F8F9FB] px-4">

        <DocumentDate
          label="Insurance"
          value={vehicle.insurance?.expiryDate}
          expired={vehicle.isInsuranceExpired}
        />

        <DocumentDate
          label="PUC"
          value={vehicle.puc?.expiryDate}
          expired={vehicle.isPucExpired}
          notRequired={vehicle.fuelType === "electric"}
        />

        <DocumentDate
          label="Fitness"
          value={vehicle.fitnessCertificate?.expiryDate}
          expired={vehicle.isFitnessExpired}
        />

      </div>

      {documentsExpired && (
        <p className="mb-3 flex items-center gap-2 rounded-lg bg-[#E5484D]/10 p-2 text-xs font-medium text-[#E5484D]">

          <CircleAlert size={15} />

          Vehicle documents require attention

        </p>
      )}

      {/* ODOMETER */}

      <div className="flex items-center justify-between text-sm">

        <span className="flex items-center gap-2 text-[#6B7280]">
          <Gauge size={17} />

          Odometer
        </span>

        <span className="font-semibold">
          {Number(vehicle.odometerReading || 0).toLocaleString("en-IN")} km
        </span>

      </div>

      {vehicle.status === "breakdown" &&
        vehicle.breakdownDetails?.reason && (
          <p className="mt-3 text-xs leading-5 text-[#E5484D]">
            {vehicle.breakdownDetails.reason}
          </p>
        )}

      {/* VEHICLE ACTIONS */}

      <div className="mt-auto space-y-2 pt-5">

        <button
          type="button"
          onClick={() => onDetails(vehicle)}
          className={`${secondaryButton} w-full`}
        >
          <FileText size={16} />

          Details & service history
        </button>

        <div className="grid grid-cols-2 gap-2">

          <button
            type="button"
            onClick={() => onAction("edit", vehicle)}
            className={secondaryButton}
          >
            <Pencil size={15} />

            Edit
          </button>

          <button
            type="button"
            onClick={() => onAction("status", vehicle)}
            className={secondaryButton}
          >
            <Power size={16} />

            Status
          </button>

          <button
            type="button"
            onClick={() => onAction("odometer", vehicle)}
            className={secondaryButton}
          >
            <Gauge size={16} />

            Reading
          </button>

          <button
            type="button"
            onClick={() => onAction("maintenance", vehicle)}
            className={secondaryButton}
          >
            <Wrench size={16} />

            Service
          </button>

        </div>

        {vehicle.status !== "breakdown" && (
          <button
            type="button"
            onClick={() => onAction("breakdown", vehicle)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E5484D]/20 bg-[#E5484D]/5 px-4 py-2.5 text-sm font-semibold text-[#E5484D] transition-colors hover:bg-[#E5484D]/10"
          >

            <AlertTriangle size={16} />

            Report breakdown

          </button>
        )}

      </div>

    </Motion.article>
  );
}

// =====================================
// VEHICLE DETAILS & SERVICE HISTORY
// =====================================

function VehicleDetails({
  vehicle,
  onClose,
  onAddMaintenance,
}) {
  const loader = useCallback(
    (signal) =>
      getVehicleDetails(vehicle.id, signal),
    [vehicle.id]
  );

  const resource = useApiResource(loader);

  const details = resource.data || vehicle;

  const records = [...(details.maintenanceHistory || [])]
    .sort(
      (first, second) =>
        new Date(second.serviceDate).getTime() -
        new Date(first.serviceDate).getTime()
    );

  const latestService = records[0];

  return (
    <DetailsDialog
      title={`${details.brand} ${details.model}`}
      description={details.registrationNumber}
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

          <div className="grid gap-4 sm:grid-cols-2">

            <div className="rounded-xl bg-[#F8F9FB] p-4">

              <p className="text-xs text-[#6B7280]">
                Last recorded service
              </p>

              <p className="mt-2 font-heading font-bold">
                {latestService?.serviceDate
                  ? formatDate(latestService.serviceDate)
                  : "No service recorded"}
              </p>

            </div>

            <div className="rounded-xl bg-[#F8F9FB] p-4">

              <p className="text-xs text-[#6B7280]">
                Next scheduled service
              </p>

              <div className="mt-1">

                <DocumentDate
                  label="Due"
                  value={latestService?.nextServiceDate}
                />

              </div>

            </div>

          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">

            <h3 className="font-heading text-lg font-bold">
              Maintenance history
            </h3>

            <button
              type="button"
              onClick={() => onAddMaintenance(details)}
              className={primaryButton}
            >
              <Plus size={17} />

              Add record
            </button>

          </div>

          {records.length === 0 ? (
            <EmptyState
              title="No maintenance records"
              description="Record vehicle servicing and repairs here."
            />
          ) : (
            <div className="space-y-3">

              {records.map((record) => (
                <div
                  key={record._id || record.id}
                  className="rounded-xl border border-[#E5E7EB] p-4"
                >

                  <div className="flex items-center justify-between gap-3">

                    <p className="font-semibold">
                      {labelOf(record.type)}
                    </p>

                    <p className="font-heading font-bold">
                      {formatMoney(Number(record.costPaise || 0) / 100)}
                    </p>

                  </div>

                  <p className="mt-2 text-sm text-[#525866]">
                    {record.description}
                  </p>

                  <p className="mt-3 flex items-center gap-2 text-xs text-[#6B7280]">

                    <CalendarDays size={15} />

                    {formatDate(record.serviceDate)}

                  </p>

                  {record.nextServiceDate && (
                    <p className="mt-1 text-xs text-[#6B7280]">
                      Next service: {formatDate(record.nextServiceDate)}
                    </p>
                  )}

                </div>
              ))}

            </div>
          )}

        </>
      )}

    </DetailsDialog>
  );
}

// =====================================
// BREAKDOWN RECOVERY SUMMARY
// =====================================

function RecoverySummary({
  recovery,
  onDismiss,
}) {
  if (!recovery) return null;

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">

      <div className="flex items-center justify-between gap-3">

        <h3 className="font-heading font-bold">
          Breakdown recovery result
        </h3>

        <button
          type="button"
          onClick={onDismiss}
          className={secondaryButton}
        >
          Dismiss
        </button>

      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">

        {[
          ["Affected lessons", recovery.totalAffected],
          ["Resolved", recovery.resolved],
          ["Awaiting consent", recovery.awaitingConsent],
          ["Awaiting reschedule", recovery.awaitingReschedule],
          ["Failed", recovery.failed],
          ["Skipped", recovery.skipped],
        ].map(([title, value]) => (
          <div
            key={title}
            className="rounded-xl bg-[#F8F9FB] p-3"
          >

            <p className="text-xs text-[#6B7280]">
              {title}
            </p>

            <p className={`mt-2 font-heading text-xl font-bold ${
              title === "Failed" && value > 0
                ? "text-[#E5484D]"
                : title === "Resolved"
                  ? "text-[#1FA971]"
                  : ""
            }`}>
              {value ?? "—"}
            </p>

          </div>
        ))}

      </div>

      {(recovery.failed > 0 ||
        recovery.awaitingConsent > 0 ||
        recovery.awaitingReschedule > 0) && (
          <p className="mt-4 text-sm text-[#E5484D]">
            Some affected lessons still require attention.
          </p>
        )}

    </div>
  );
}

// =====================================
// MAIN VEHICLES PAGE
// =====================================

export default function Vehicles() {
  const resource = useApiResource(getVehicles);

  const statsResource = useApiResource(getVehicleStats);

  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");

  const [editor, setEditor] = useState(null);

  const [details, setDetails] = useState(null);

  const [notice, setNotice] = useState("");

  const [recovery, setRecovery] = useState(null);

  const stats = statsResource.data;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return (resource.data || []).filter((vehicle) => {

      const text = [
        vehicle.registrationNumber,
        vehicle.brand,
        vehicle.model,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        (!query || text.includes(query)) &&
        (type === "all" || vehicle.vehicleType === type) &&
        (status === "all" || vehicle.status === status)
      );

    });

  }, [resource.data, search, type, status]);

  function refreshAll() {
    resource.refresh();
    statsResource.refresh();
  }

  function openEditor(type, vehicle = null) {
    setDetails(null);
    setEditor({ type, vehicle });
  }

  function handleSaved(response) {
    setEditor(null);
    setNotice(response.message || "Vehicle record updated.");

    if (response.recovery) {
      setRecovery(response.recovery);
    }

    refreshAll();
  }

  const modalProps = {
    vehicle: editor?.vehicle,
    onClose: () => setEditor(null),
    onSuccess: handleSaved,
  };

  return (
    <AnimatedPage>

      <PageHeader
        title="Vehicles"
        description="Manage your actual training fleet, documentation and maintenance."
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

          Add vehicle

        </button>

      </PageHeader>

      {/* FLEET STATISTICS */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <StatCard
          title="Total vehicles"
          value={stats?.total}
          icon={CarFront}
        />

        <StatCard
          title="Document-eligible vehicles"
          value={stats?.available}
          icon={CircleCheck}
        />

        <StatCard
          title="Under maintenance"
          value={stats?.maintenance}
          icon={Wrench}
        />

        <StatCard
          title="Breakdowns"
          value={stats?.breakdown}
          icon={CircleAlert}
        />

      </div>

      <p className="text-xs text-[#6B7280]">
        Document eligibility does not confirm that a vehicle
        is free for a particular lesson time.
      </p>

      {statsResource.error && (
        <ErrorState
          message={statsResource.error}
          onRetry={statsResource.refresh}
        />
      )}

      <SuccessNotice
        message={notice}
        onDismiss={() => setNotice("")}
      />

      <RecoverySummary
        recovery={recovery}
        onDismiss={() => setRecovery(null)}
      />

      {/* SEARCH AND FILTERS */}

      <div className="flex flex-col gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 lg:flex-row">

        <div className="relative flex-1">

          <Search
            size={19}
            className="pointer-events-none absolute left-3 top-3 text-[#9CA3AF]"
          />

          <input
            type="search"
            aria-label="Search vehicles"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Search registration, brand or model"
            className={`${inputClass} pl-10`}
          />

        </div>

        <select
          aria-label="Filter vehicle type"
          value={type}
          onChange={(event) =>
            setType(event.target.value)
          }
          className={`${inputClass} lg:max-w-[180px]`}
        >

          <option value="all">All vehicles</option>

          <option value="car">Cars</option>

          <option value="scooter">Scooters</option>

        </select>

        <select
          aria-label="Filter vehicle status"
          value={status}
          onChange={(event) =>
            setStatus(event.target.value)
          }
          className={`${inputClass} lg:max-w-[190px]`}
        >

          <option value="all">All statuses</option>

          {VEHICLE_STATUSES.map((item) => (
            <option key={item} value={item}>
              {labelOf(item)}
            </option>
          ))}

        </select>

      </div>

      {/* LIVE FLEET */}

      {resource.error ? (
        <ErrorState
          message={resource.error}
          onRetry={resource.refresh}
        />
      ) : resource.loading ? (
        <LoadingCards />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No vehicles found"
          description="Add a vehicle to the fleet or change your filters."
        >

          <button
            type="button"
            onClick={() => openEditor("create")}
            className={primaryButton}
          >

            <Plus size={17} />

            Add vehicle

          </button>

        </EmptyState>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">

          {filtered.map((vehicle) => (
            <VehicleCard
              key={vehicle.id}
              vehicle={vehicle}
              onAction={openEditor}
              onDetails={setDetails}
            />
          ))}

        </div>
      )}

      {/* DIALOGS */}

      {editor?.type === "create" && (
        <VehicleEditor {...modalProps} />
      )}

      {editor?.type === "edit" && (
        <VehicleEditor {...modalProps} />
      )}

      {editor?.type === "status" && (
        <VehicleStatusEditor {...modalProps} />
      )}

      {editor?.type === "breakdown" && (
        <BreakdownEditor {...modalProps} />
      )}

      {editor?.type === "odometer" && (
        <OdometerEditor {...modalProps} />
      )}

      {editor?.type === "maintenance" && (
        <MaintenanceEditor {...modalProps} />
      )}

      {details && (
        <VehicleDetails
          key={details.id}
          vehicle={details}
          onClose={() => setDetails(null)}
          onAddMaintenance={(vehicle) =>
            openEditor("maintenance", vehicle)
          }
        />
      )}

    </AnimatedPage>
  );
}