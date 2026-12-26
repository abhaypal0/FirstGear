import { apiRequest } from "../../../services/api.js";

export const LICENCE_STAGES = [
  {
    id: "documents",
    title: "Documents",
    description: "Document collection and verification",
  },
  {
    id: "ll",
    title: "Learner licence",
    description: "LL application and test",
  },
  {
    id: "waiting",
    title: "Waiting period",
    description: "30-day eligibility countdown",
  },
  {
    id: "dl",
    title: "Driving test",
    description: "DL application and appointments",
  },
  {
    id: "passed",
    title: "Passed",
    description: "Tests passed or licences issued",
  },
  {
    id: "attention",
    title: "Needs attention",
    description: "Expired, rejected or blocked records",
  },
];

export function getId(record) {
  if (!record) return "";

  if (typeof record === "string") {
    return record;
  }

  return String(record._id || record.id || "");
}

export function formatStatus(value) {
  return String(value || "Unknown")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function formatDateTime(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function formatPaise(value) {
  if (value === null || value === undefined) {
    return "—";
  }

  const amount = Number(value);

  if (!Number.isFinite(amount)) return "—";

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount / 100);
}

function calendarDay(value) {
  if (!value) return null;

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) return null;

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const result = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );

  return Date.UTC(
    Number(result.year),
    Number(result.month) - 1,
    Number(result.day)
  );
}

export function daysRemaining(value) {
  const target = calendarDay(value);
  const today = calendarDay(new Date());

  if (target === null) return null;

  return Math.round((target - today) / 86400000);
}

function eligibilityFromIssueDate(issueDate) {
  const day = calendarDay(issueDate);

  if (day === null) return null;

  return new Date(
    day + 30 * 86400000 - 330 * 60000
  ).toISOString();
}

function normalizeApplicationStatus(
  record,
  applicationType
) {
  const application =
    applicationType === "ll"
      ? record.learnerLicence
      : record.drivingLicence;

  if (application?.status) {
    return application.status;
  }

  const status = record.status || "";

  if (status.startsWith(`${applicationType}_`)) {
    const result = status.slice(
      applicationType.length + 1
    );

    if (result === "issued") {
      return "licence_issued";
    }

    if (result === "expired") {
      return "expired";
    }

    return result;
  }

  if (applicationType === "ll") {
    if (status.startsWith("dl_")) {
      return "licence_issued";
    }

    if (status.startsWith("documents_")) {
      return status;
    }
  }

  if (["cancelled", "on_hold"].includes(status)) {
    return status;
  }

  return "not_started";
}

function normalizeAppointments(record) {
  if (Array.isArray(record.appointments)) {
    return record.appointments.map((item) => ({
      ...item,
      id: getId(item),
      testType: String(item.testType || "").toUpperCase(),
    }));
  }

  const llAttempts = (
    record.learnerLicence?.testAttempts || []
  ).map((item) => ({
    ...item,
    id: getId(item),
    testType: "LL",
  }));

  const dlAttempts = (
    record.drivingLicence?.testAttempts || []
  ).map((item) => ({
    ...item,
    id: getId(item),
    testType: "DL",
  }));

  return [...llAttempts, ...dlAttempts];
}

export function normalizeRTO(record) {
  const ll = {
    ...(record.learnerLicence || {}),
    status: normalizeApplicationStatus(record, "ll"),
  };

  const dl = {
    ...(record.drivingLicence || {}),
    status: normalizeApplicationStatus(record, "dl"),
  };

  const eligibilityDate =
    ll.eligibleForDLFrom ||
    record.dlEligibilityDate ||
    eligibilityFromIssueDate(ll.issueDate);

  const documents = Array.isArray(record.documents)
    ? record.documents
    : [];

  const verifiedDocuments = documents.filter(
    (document) => document.status === "verified"
  ).length;

  const feePayments = Array.isArray(
    record.governmentFeePayments
  )
    ? record.governmentFeePayments
    : Array.isArray(record.feePayments)
      ? record.feePayments
      : null;

  const paidFeePaise =
    record.paidRtoFeePaise ??
    record.paidGovernmentFeePaise ??
    (
      feePayments
        ? feePayments.reduce(
            (total, payment) =>
              total + Number(payment.amountPaise || 0),
            0
          )
        : null
    );

  const totalFeePaise =
    record.totalRtoFeePaise ??
    record.estimatedGovernmentFeePaise ??
    null;

  const outstandingFeePaise =
    totalFeePaise !== null && paidFeePaise !== null
      ? Math.max(0, totalFeePaise - paidFeePaise)
      : null;

  return {
    ...record,

    id: getId(record),

    learnerName: record.learner?.name || "Learner",

    learnerPhone: record.learner?.phone || "",

    courseName:
      record.enrollment?.courseSnapshot?.name ||
      "Course unavailable",

    vehicleType:
      record.vehicleType ||
      record.enrollment?.courseSnapshot?.vehicleType ||
      "",

    licenceClass:
      record.licenceClass ||
      record.licenceClasses?.join(", ") ||
      "—",

    learnerLicence: ll,

    drivingLicence: dl,

    eligibilityDate,

    waitingDays: daysRemaining(eligibilityDate),

    documents,

    verifiedDocuments,

    documentProgress: documents.length
      ? Math.round(
          (verifiedDocuments / documents.length) * 100
        )
      : null,

    appointments: normalizeAppointments(record),

    feePayments: feePayments || [],

    totalFeePaise,

    paidFeePaise,

    outstandingFeePaise,

    feeIsEstimate:
      record.totalRtoFeePaise == null &&
      record.estimatedGovernmentFeePaise != null,

    statusHistory: record.statusHistory || [],
  };
}

export function getExpiry(record) {
  const isDL =
    record.drivingLicence.status === "licence_issued";

  const expiryDate = isDL
    ? record.drivingLicence.expiryDate
    : record.learnerLicence.expiryDate;

  const days = daysRemaining(expiryDate);

  return {
    type: isDL ? "DL" : "LL",
    expiryDate,
    days,
    expired: days !== null && days < 0,
    warning: days !== null && days >= 0 && days <= 15,
  };
}

export function getLicenceStage(record) {
  const llStatus = record.learnerLicence.status;
  const dlStatus = record.drivingLicence.status;

  const attentionStatuses = [
    "cancelled",
    "rejected",
    "on_hold",
    "expired",
    "test_failed",
  ];

  if (
    attentionStatuses.includes(record.status) ||
    attentionStatuses.includes(llStatus) ||
    attentionStatuses.includes(dlStatus)
  ) {
    return "attention";
  }

  if (
    ["test_passed", "licence_issued"].includes(dlStatus) ||
    (
      record.applicationType === "ll_only" &&
      llStatus === "licence_issued"
    )
  ) {
    return "passed";
  }

  if (getExpiry(record).expired) {
    return "attention";
  }

  if (
    ["application_submitted", "test_scheduled"].includes(
      dlStatus
    )
  ) {
    return "dl";
  }

  if (llStatus === "licence_issued") {
    return record.waitingDays !== null &&
      record.waitingDays > 0
      ? "waiting"
      : "dl";
  }

  if (
    [
      "application_submitted",
      "test_scheduled",
      "test_passed",
    ].includes(llStatus)
  ) {
    return "ll";
  }

  return "documents";
}

export function getNextAppointment(record) {
  return record.appointments
    .filter(
      (appointment) =>
        appointment.status === "scheduled" &&
        new Date(
          appointment.appointmentDate
        ).getTime() >= Date.now()
    )
    .sort(
      (a, b) =>
        new Date(a.appointmentDate) -
        new Date(b.appointmentDate)
    )[0] || null;
}

// GET /api/rto
export async function getRTORecords(signal) {
  const records = [];
  const limit = 100;

  let page = 1;
  let totalPages = 1;

  do {
    const response = await apiRequest(
      `/rto?page=${page}&limit=${limit}`,
      { signal }
    );

    if (!Array.isArray(response.records)) {
      throw new Error("Invalid RTO records response.");
    }

    records.push(
      ...response.records.map(normalizeRTO)
    );

    totalPages = Number(
      response.pagination?.totalPages ?? 1
    );

    page += 1;
  } while (page <= totalPages);

  // Prevent duplicate cards if pagination changes
  // while data is being loaded.
  return [
    ...new Map(
      records.map((record) => [record.id, record])
    ).values(),
  ];
}

// GET /api/rto/:id
export async function getRTODetails(id, signal) {
  const response = await apiRequest(
    `/rto/${encodeURIComponent(id)}`,
    { signal }
  );

  if (!response.record) {
    throw new Error("RTO record was not returned.");
  }

  return normalizeRTO(response.record);
}

// GET /api/rto/enrollment/:enrollmentId
export async function getEnrollmentRTO(
  enrollmentId,
  signal
) {
  const response = await apiRequest(
    `/rto/enrollment/${encodeURIComponent(enrollmentId)}`,
    { signal }
  );

  return normalizeRTO(response.record);
}

// Used by the tracker and future dashboard integration.
export function calculateRTOStats(records) {
  return {
    total: records.length,

    expiring: records.filter(
      (record) => getExpiry(record).warning
    ).length,

    expired: records.filter(
      (record) => getExpiry(record).expired
    ).length,

    waiting: records.filter(
      (record) => getLicenceStage(record) === "waiting"
    ).length,

    passed: records.filter(
      (record) => getLicenceStage(record) === "passed"
    ).length,

    upcomingTests: records.filter(
      (record) => Boolean(getNextAppointment(record))
    ).length,
  };
}