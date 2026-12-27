import { apiRequest } from "../../../services/api.js";

// ========================================
// COMMON HELPERS
// ========================================

export function recordId(value) {
  return String(
    value?._id || value?.id || value || ""
  );
}

export function labelOf(value) {
  return String(value || "Not available")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function formatPaise(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0) / 100);
}

export function toPaise(value, allowZero = false) {
  const input = String(value ?? "").trim();

  if (!/^\d+(\.\d{1,2})?$/.test(input)) {
    throw new Error("Enter a valid amount.");
  }

  const amount = Math.round(Number(input) * 100);

  if (
    !Number.isSafeInteger(amount) ||
    amount < (allowZero ? 0 : 1)
  ) {
    throw new Error("Invalid amount.");
  }

  return amount;
}

export function dateTimeIST(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function dateInputIST(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return new Date(
    date.getTime() + 19800000
  ).toISOString().slice(0, 16);
}

export function toISO(value) {
  if (!value) {
    throw new Error("Select a valid date and time.");
  }

  const date = new Date(`${value}:00+05:30`);

  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid date and time.");
  }

  return date.toISOString();
}

function encode(id) {
  return encodeURIComponent(recordId(id));
}

function queryString(params = {}) {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (
      value !== undefined &&
      value !== null &&
      value !== ""
    ) {
      query.set(key, String(value));
    }
  });

  const result = query.toString();

  return result ? `?${result}` : "";
}

export async function getAllRecords(
  endpoint,
  responseKey,
  filters = {},
  signal
) {
  let page = 1;
  let totalPages = 1;

  const records = new Map();

  do {
    const response = await apiRequest(
      `${endpoint}${queryString({
        ...filters,
        page,
        limit: 100,
      })}`,
      { signal }
    );

    if (!Array.isArray(response[responseKey])) {
      throw new Error("Unexpected backend response.");
    }

    response[responseKey].forEach((record) => {
      records.set(recordId(record), record);
    });

    totalPages = Number(
      response.pagination?.totalPages || 1
    );

    page += 1;
  } while (page <= totalPages);

  return Array.from(records.values());
}

// ========================================
// CHALLAN CONSTANTS
// ========================================

export const VIOLATIONS = [
  "overspeeding",
  "signal_violation",
  "wrong_parking",
  "helmet_violation",
  "seatbelt_violation",
  "wrong_side_driving",
  "document_violation",
  "mobile_phone_usage",
  "other",
];

export const CHALLAN_STATUSES = [
  "open",
  "under_review",
  "disputed",
  "resolved",
  "dismissed",
];

export const RESPONSIBILITIES = [
  "unassigned",
  "instructor",
  "learner",
  "school",
  "shared",
];

export const PAYMENT_METHODS = [
  "cash",
  "upi",
  "card",
  "bank_transfer",
  "government_portal",
  "other",
];

// ========================================
// TRAFFIC CHALLAN MANAGEMENT
// ========================================

export function getChallans(signal) {
  return getAllRecords(
    "/challans",
    "challans",
    {},
    signal
  );
}

export async function getChallanStats(signal) {
  const response = await apiRequest(
    "/challans/stats",
    { signal }
  );

  return response.stats;
}

export async function getChallanDetails(id, signal) {
  const response = await apiRequest(
    `/challans/${encode(id)}`,
    { signal }
  );

  return response.challan;
}

export function previewChallan(form) {
  return apiRequest("/challans/preview", {
    method: "POST",
    body: {
      registrationNumber:
        form.registrationNumber.trim().toUpperCase(),

      violationDateTime:
        toISO(form.violationDateTime),
    },
  });
}

export function createChallan(form) {
  const violationDateTime = toISO(
    form.violationDateTime
  );

  if (
    new Date(violationDateTime).getTime() >
    Date.now()
  ) {
    throw new Error(
      "Violation time cannot be in the future."
    );
  }

  return apiRequest("/challans", {
    method: "POST",
    body: {
      challanNumber: form.challanNumber.trim(),

      registrationNumber:
        form.registrationNumber.trim().toUpperCase(),

      violationType: form.violationType,

      violationDateTime,

      location: form.location.trim(),

      description: form.description || "",

      amountPaise: toPaise(form.amount),

      dueDate: form.dueDate
        ? toISO(`${form.dueDate}T23:59`)
        : null,
    },
  });
}

export function challanAction(
  id,
  action,
  body = {}
) {
  return apiRequest(
    `/challans/${encode(id)}${
      action ? `/${action}` : ""
    }`,
    {
      method:
        action === "payment" ? "POST" : "PATCH",

      body,
    }
  );
}

export function recordChallanPayment(id, form) {
  return challanAction(id, "payment", {
    amountPaise: toPaise(form.amount),

    paymentMethod: form.paymentMethod,

    paidBy: form.paidBy,

    transactionReference:
      form.transactionReference || "",
  });
}

// ========================================
// SIMULATOR MANAGEMENT
// ========================================

export async function getTrainingOptions(signal) {
  const response = await apiRequest(
    "/simulators/options",
    { signal }
  );

  return response.options;
}

export function getSimulators(signal) {
  return getAllRecords(
    "/simulators",
    "records",
    {},
    signal
  );
}

export async function getSimulatorStats(signal) {
  const response = await apiRequest(
    "/simulators/stats",
    { signal }
  );

  return response.stats;
}

export async function getSimulatorDetails(id, signal) {
  const response = await apiRequest(
    `/simulators/${encode(id)}`,
    { signal }
  );

  return response.simulator;
}

export function saveSimulator(form, id = "") {
  const body = {
    name: form.name.trim(),

    simulatorType: form.simulatorType,

    manufacturer: form.manufacturer || "",

    modelName: form.modelName || "",

    location: form.location.trim(),

    roomNumber: form.roomNumber || "",

    supportedScenarios:
      form.supportedScenarios || [],

    defaultSessionDurationMinutes:
      Number(form.defaultSessionDurationMinutes),

    bufferMinutes: Number(form.bufferMinutes),
  };

  if (!id) {
    body.simulatorCode =
      form.simulatorCode.trim().toUpperCase();
  }

  return apiRequest(
    id
      ? `/simulators/${encode(id)}`
      : "/simulators",
    {
      method: id ? "PATCH" : "POST",
      body,
    }
  );
}

export function simulatorAction(
  id,
  action,
  body = {},
  method = "PATCH"
) {
  return apiRequest(
    `/simulators/${encode(id)}/${action}`,
    { method, body }
  );
}

// ========================================
// TRAINING SESSION MANAGEMENT
// ========================================

export function getTrainingSessions(signal) {
  return getAllRecords(
    "/simulators/sessions",
    "records",
    {},
    signal
  );
}

export async function getTrainingStats(signal) {
  const response = await apiRequest(
    "/simulators/sessions/stats",
    { signal }
  );

  return response.stats;
}

export async function getTrainingSessionDetails(
  id,
  signal
) {
  const response = await apiRequest(
    `/simulators/sessions/${encode(id)}`,
    { signal }
  );

  return response.session;
}

export function createTrainingSession(form) {
  const startTime = toISO(form.startTime);
  const endTime = toISO(form.endTime);

  if (new Date(startTime) <= new Date()) {
    throw new Error(
      "Training must be scheduled in the future."
    );
  }

  const duration =
    (new Date(endTime) - new Date(startTime)) /
    60000;

  if (duration < 15 || duration > 180) {
    throw new Error(
      "Session duration must be 15–180 minutes."
    );
  }

  const body = {
    title: form.title.trim(),

    sessionType: form.sessionType,

    sessionMode: form.sessionMode,

    vehicleType: form.vehicleType,

    instructor: form.instructor,

    startTime,
    endTime,

    capacity:
      form.sessionMode === "individual"
        ? 1
        : Number(form.capacity),

    allowLearnerBooking: Boolean(
      form.allowLearnerBooking
    ),
  };

  if (form.sessionType === "simulator") {
    body.simulator = form.simulator;

    body.simulatorScenarios =
      form.simulatorScenarios || [];
  } else {
    body.location = form.location.trim();
    body.roomNumber = form.roomNumber.trim();

    body.theoryTopics =
      form.theoryTopics || [];
  }

  return apiRequest("/simulators/sessions", {
    method: "POST",
    body,
  });
}

export function trainingAction(
  id,
  action,
  body = {},
  method = "PATCH"
) {
  return apiRequest(
    `/simulators/sessions/${encode(id)}${
      action ? `/${action}` : ""
    }`,
    { method, body }
  );
}

// ========================================
// REFERENCE DATA
// ========================================

export async function getActiveEnrollments(signal) {
  const records = await getAllRecords(
    "/enrollments",
    "enrollments",
    {},
    signal
  );

  return records.filter(
    (record) => record.status === "active"
  );
}

export async function getTrainingMachinesAvailable(
  form
) {
  const response = await apiRequest(
    `/simulators/available${queryString({
      startTime: toISO(form.startTime),
      endTime: toISO(form.endTime),
    })}`
  );

  return response.simulators;
}