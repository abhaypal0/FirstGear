import {
  apiRequest,
} from "../../../services/api.js";

import {
  normalizeId,
} from "./admissionsApi.js";

// =====================================
// CONSTANTS
// =====================================

export const VEHICLE_STATUSES = [
  "active",
  "maintenance",
  "breakdown",
  "inactive",
];

export const INSTRUCTOR_STATUSES = [
  "active",
  "inactive",
  "suspended",
];

export const SHIFT_OPTIONS = [
  "morning",
  "evening",
  "custom",
];

export const WEEKDAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

export const LEAVE_TYPES = [
  "sick",
  "casual",
  "emergency",
  "other",
];

export const FUEL_TYPES = [
  "petrol",
  "diesel",
  "cng",
  "electric",
  "hybrid",
];

export const MAINTENANCE_TYPES = [
  "regular_service",
  "repair",
  "breakdown",
  "other",
];

// =====================================
// HELPERS
// =====================================

export function labelOf(value) {
  return String(value || "Unknown")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) =>
      character.toUpperCase()
    );
}

export function dateInputValue(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Date(
    date.getTime() + 19800000
  ).toISOString().slice(0, 10);
}

export function daysRemaining(value) {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const offset = 19800000;
  const day = 86400000;

  return (
    Math.floor((date.getTime() + offset) / day) -
    Math.floor((Date.now() + offset) / day)
  );
}

function parseNonNegative(value, label) {
  const input = String(value ?? "").trim();

  if (
    !input ||
    !Number.isFinite(Number(input)) ||
    Number(input) < 0
  ) {
    throw new Error(`${label} must be a valid non-negative number.`);
  }

  return Number(input);
}

function parseMoney(value, label) {
  const input = String(value ?? "").trim();

  if (!/^\d+(\.\d{1,2})?$/.test(input)) {
    throw new Error(`${label} must have valid monetary precision.`);
  }

  const amount = Number(input);

  if (!Number.isSafeInteger(Math.round(amount * 100))) {
    throw new Error(`${label} is too large.`);
  }

  return amount;
}

function normalizeRecord(record) {
  return {
    ...record,
    id: normalizeId(record),
  };
}

function requiredText(value, label) {
  const text = String(value || "").trim();

  if (!text) {
    throw new Error(`${label} is required.`);
  }

  return text;
}

// =====================================
// VEHICLES
// =====================================

export async function getVehicles(signal) {
  const response = await apiRequest("/vehicles", {
    signal,
  });

  return response.vehicles.map(normalizeRecord);
}

export async function getVehicleStats(signal) {
  const response = await apiRequest("/vehicles/stats", {
    signal,
  });

  return response.stats;
}

export async function getVehicleDetails(
  vehicleId,
  signal
) {
  const response = await apiRequest(
    `/vehicles/${encodeURIComponent(vehicleId)}`,
    { signal }
  );

  return normalizeRecord(response.vehicle);
}

// CREATE OR EDIT VEHICLE

export function saveVehicle(form, vehicleId = "") {
  const manufacturingYear = Number(
    form.manufacturingYear
  );

  if (
    !Number.isInteger(manufacturingYear) ||
    manufacturingYear < 1900 ||
    manufacturingYear > new Date().getFullYear() + 1
  ) {
    throw new Error("Enter a valid manufacturing year.");
  }

  if (!["car", "scooter"].includes(form.vehicleType)) {
    throw new Error("Select a valid vehicle type.");
  }

  if (!["manual", "automatic"].includes(form.transmission)) {
    throw new Error("Select a valid transmission.");
  }

  if (!FUEL_TYPES.includes(form.fuelType)) {
    throw new Error("Select a valid fuel type.");
  }

  if (!form.insuranceExpiry) {
    throw new Error("Insurance expiry date is required.");
  }

  if (
    form.fuelType !== "electric" &&
    !form.pucExpiry
  ) {
    throw new Error("PUC expiry date is required.");
  }

  const body = {
    registrationNumber: requiredText(
      form.registrationNumber,
      "Registration number"
    ).toUpperCase(),

    brand: requiredText(form.brand, "Brand"),

    model: requiredText(form.model, "Model"),

    manufacturingYear,

    transmission: form.transmission,

    fuelType: form.fuelType,

    color: form.color.trim(),

    insurance: {
      policyNumber: requiredText(
        form.insurancePolicy,
        "Insurance policy number"
      ),
      expiryDate: form.insuranceExpiry,
    },

    puc: {
      certificateNumber: form.pucNumber.trim(),
      expiryDate: form.pucExpiry || null,
    },

    fitnessCertificate: {
      certificateNumber: form.fitnessNumber.trim(),
      expiryDate: form.fitnessExpiry || null,
    },

    hasDualControls:
      form.vehicleType === "car" &&
      Boolean(form.hasDualControls),
  };

  if (!vehicleId) {
    body.vehicleType = form.vehicleType;

    body.odometerReading = parseNonNegative(
      form.odometerReading,
      "Odometer reading"
    );
  }

  return apiRequest(
    vehicleId
      ? `/vehicles/${encodeURIComponent(vehicleId)}`
      : "/vehicles",
    {
      method: vehicleId ? "PATCH" : "POST",
      body,
    }
  );
}

// UPDATE STATUS

export function updateVehicleStatus(vehicleId, status) {
  if (!["active", "maintenance", "inactive"].includes(status)) {
    throw new Error(
      "Use breakdown reporting to mark a vehicle as broken down."
    );
  }

  return apiRequest(
    `/vehicles/${encodeURIComponent(vehicleId)}/status`,
    {
      method: "PATCH",
      body: { status },
    }
  );
}

// UPDATE ODOMETER

export function updateOdometer(vehicle, reading) {
  const odometerReading = parseNonNegative(
    reading,
    "Odometer reading"
  );

  if (odometerReading < Number(vehicle.odometerReading || 0)) {
    throw new Error(
      "New reading cannot be less than the previous reading."
    );
  }

  return apiRequest(
    `/vehicles/${encodeURIComponent(vehicle.id)}/odometer`,
    {
      method: "PATCH",
      body: { odometerReading },
    }
  );
}

// MAINTENANCE HISTORY

export function addMaintenance(vehicleId, form) {
  if (!MAINTENANCE_TYPES.includes(form.type)) {
    throw new Error("Select a valid maintenance type.");
  }

  if (!form.serviceDate) {
    throw new Error("Service date is required.");
  }

  if (
    form.nextServiceDate &&
    form.nextServiceDate <= form.serviceDate
  ) {
    throw new Error(
      "Next service must be after the current service date."
    );
  }

  return apiRequest(
    `/vehicles/${encodeURIComponent(vehicleId)}/maintenance`,
    {
      method: "POST",

      body: {
        type: form.type,

        description: requiredText(
          form.description,
          "Maintenance description"
        ),

        cost: parseMoney(
          form.cost,
          "Maintenance cost"
        ),

        serviceDate: form.serviceDate,

        nextServiceDate:
          form.nextServiceDate || null,
      },
    }
  );
}

// REPORT BREAKDOWN

export function reportVehicleBreakdown(
  vehicleId,
  reason
) {
  return apiRequest(
    `/vehicles/${encodeURIComponent(vehicleId)}/breakdown`,
    {
      method: "POST",
      body: {
        reason: requiredText(reason, "Breakdown reason"),
      },
    }
  );
}

// =====================================
// INSTRUCTORS
// =====================================

export async function getInstructors(signal) {
  const records = new Map();

  let page = 1;
  let totalPages = 1;

  do {
    const response = await apiRequest(
      `/instructors?page=${page}&limit=100`,
      { signal }
    );

    response.instructors.forEach((record) => {
      const instructor = normalizeRecord(record);

      records.set(instructor.id, instructor);
    });

    totalPages = Number(
      response.pagination?.totalPages || 0
    );

    page += 1;

  } while (page <= totalPages);

  return Array.from(records.values());
}

export async function getInstructorStats(signal) {
  const response = await apiRequest(
    "/instructors/stats",
    { signal }
  );

  return response.stats;
}

export async function getInstructorDetails(
  instructorId,
  signal
) {
  const response = await apiRequest(
    `/instructors/${encodeURIComponent(instructorId)}`,
    { signal }
  );

  return normalizeRecord(response.instructor);
}

// =====================================
// SHIFT VALIDATION
// =====================================

function buildShift(form) {
  const shift = form.shift;

  if (!SHIFT_OPTIONS.includes(shift)) {
    throw new Error("Select a valid shift.");
  }

  const startTime = form.startTime;
  const endTime = form.endTime;

  if (
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime) ||
    startTime < "06:00" ||
    endTime > "20:00" ||
    startTime >= endTime
  ) {
    throw new Error(
      "Working hours must be between 06:00 and 20:00."
    );
  }

  return {
    shift,

    workingHours: {
      startTime,
      endTime,
    },

    weeklyOffs: [...new Set(form.weeklyOffs)],
  };
}

// =====================================
// CREATE / EDIT INSTRUCTOR
// =====================================

export function saveInstructor(form, instructorId = "") {
  if (!instructorId && !/^[a-fA-F0-9]{24}$/.test(form.userId.trim())) {
    throw new Error(
      "Enter a valid existing instructor user ID."
    );
  }

  if (!["male", "female", "other"].includes(form.gender)) {
    throw new Error("Select a valid gender.");
  }

  const vehicleTypes = [...new Set(form.vehicleTypes)];

  if (
    !vehicleTypes.length ||
    vehicleTypes.some(
      (type) => !["car", "scooter"].includes(type)
    )
  ) {
    throw new Error(
      "Select at least one vehicle training type."
    );
  }

  if (
    !form.licenceIssueDate ||
    !form.licenceExpiry ||
    form.licenceIssueDate >= form.licenceExpiry
  ) {
    throw new Error("Enter valid driving licence dates.");
  }

  const body = {
    gender: form.gender,

    vehicleTypes,

    canTeachSimulator: Boolean(form.canTeachSimulator),

    experienceYears: parseNonNegative(
      form.experienceYears,
      "Experience"
    ),

    languages: form.languages
      .split(",")
      .map((language) => language.trim())
      .filter(Boolean),

    hourlyRate: parseMoney(
      form.hourlyRate,
      "Hourly rate"
    ),

    drivingLicence: {
      number: requiredText(
        form.licenceNumber,
        "Driving licence number"
      ).toUpperCase(),

      issueDate: form.licenceIssueDate,

      expiryDate: form.licenceExpiry,

      verified: Boolean(form.licenceVerified),
    },
  };

  if (!instructorId) {
    Object.assign(body, buildShift(form));

    body.userId = form.userId.trim();

    if (form.joiningDate) {
      body.joiningDate = form.joiningDate;
    }
  }

  return apiRequest(
    instructorId
      ? `/instructors/${encodeURIComponent(instructorId)}`
      : "/instructors",
    {
      method: instructorId ? "PATCH" : "POST",
      body,
    }
  );
}

// =====================================
// UPDATE INSTRUCTOR SHIFT
// =====================================

export function updateInstructorShift(
  instructorId,
  form
) {
  return apiRequest(
    `/instructors/${encodeURIComponent(instructorId)}/shift`,
    {
      method: "PATCH",
      body: buildShift(form),
    }
  );
}

// =====================================
// INSTRUCTOR STATUS
// =====================================

export function updateInstructorStatus(
  instructorId,
  status
) {
  if (!INSTRUCTOR_STATUSES.includes(status)) {
    throw new Error("Invalid instructor status.");
  }

  return apiRequest(
    `/instructors/${encodeURIComponent(instructorId)}/status`,
    {
      method: "PATCH",
      body: { status },
    }
  );
}

// =====================================
// APPLY LEAVE
// =====================================

export function applyInstructorLeave(
  instructorId,
  form
) {
  if (
    !form.startDate ||
    !form.endDate
  ) {
    throw new Error("Select the leave start and end time.");
  }

  const start = new Date(
    `${form.startDate}:00+05:30`
  );

  const end = new Date(
    `${form.endDate}:00+05:30`
  );

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end <= start
  ) {
    throw new Error("Invalid leave date range.");
  }

  if (start.getTime() < Date.now()) {
    throw new Error("Leave cannot start in the past.");
  }

  if (!LEAVE_TYPES.includes(form.type)) {
    throw new Error("Invalid leave type.");
  }

  return apiRequest(
    `/instructors/${encodeURIComponent(instructorId)}/leaves`,
    {
      method: "POST",
      body: {
        type: form.type,

        startDate: start.toISOString(),

        endDate: end.toISOString(),

        reason: form.reason.trim(),
      },
    }
  );
}

// =====================================
// APPROVE / REJECT / CANCEL LEAVE
// =====================================

export function updateInstructorLeave(
  instructorId,
  leaveId,
  status
) {
  if (!["approved", "rejected", "cancelled"].includes(status)) {
    throw new Error("Invalid leave action.");
  }

  return apiRequest(
    `/instructors/${encodeURIComponent(instructorId)}/leaves/${encodeURIComponent(leaveId)}`,
    {
      method: "PATCH",
      body: { status },
    }
  );
}