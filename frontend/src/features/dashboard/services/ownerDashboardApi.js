import { apiRequest } from "../../../services/api.js";

import {
  getEnrollmentDirectory,
} from "./learnerPaymentsApi.js";

import {
  getVehicles,
} from "./fleetManagementApi.js";

import {
  getLessons,
  getEligibleVehicles,
  recordId,
  istDate,
  istMinutes,
} from "./timetableApi.js";

import {
  getRTORecords,
  getExpiry,
} from "./rtoApi.js";

// ========================================
// FORMATTERS
// ========================================

export function formatDashboardMoney(paise) {
  if (
    paise === null ||
    paise === undefined ||
    !Number.isFinite(Number(paise))
  ) {
    return "—";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(paise) / 100);
}

export function formatDashboardNumber(value) {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return "—";
  }

  return new Intl.NumberFormat("en-IN").format(
    Number(value)
  );
}

export function formatDashboardDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDashboardTime(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export function formatDashboardStatus(value) {
  return String(value || "Unknown")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) =>
      character.toUpperCase()
    );
}

// ========================================
// CRM AND INSTRUCTOR APIs
// ========================================

async function getRecentEnquiries(signal) {
  const response = await apiRequest(
    "/leads?page=1&limit=5",
    { signal }
  );

  if (!Array.isArray(response.leads)) {
    throw new Error("Invalid enquiries response.");
  }

  return response.leads;
}

async function getCRMStatistics(signal) {
  const response = await apiRequest(
    "/leads/stats",
    { signal }
  );

  if (!response.stats) {
    throw new Error("CRM statistics were not returned.");
  }

  return response.stats;
}

async function getStaffStatistics(signal) {
  const response = await apiRequest(
    "/instructors/stats",
    { signal }
  );

  if (!response.stats) {
    throw new Error(
      "Instructor statistics were not returned."
    );
  }

  return response.stats;
}

// ========================================
// LOAD DASHBOARD DATA
// ========================================

export async function getOwnerDashboard(signal) {
  const requests = [
    {
      key: "lessons",
      label: "Lessons",
      load: () => getLessons(signal),
    },
    {
      key: "enrollments",
      label: "Enrollments and payments",
      load: () => getEnrollmentDirectory(signal),
    },
    {
      key: "licences",
      label: "Licence records",
      load: () => getRTORecords(signal),
    },
    {
      key: "vehicles",
      label: "Vehicles",
      load: () => getVehicles(signal),
    },
    {
      key: "instructors",
      label: "Instructor statistics",
      load: () => getStaffStatistics(signal),
    },
    {
      key: "enquiries",
      label: "Recent enquiries",
      load: () => getRecentEnquiries(signal),
    },
    {
      key: "crm",
      label: "CRM statistics",
      load: () => getCRMStatistics(signal),
    },
  ];

  const results = await Promise.allSettled(
    requests.map(({ load }) =>
      Promise.resolve().then(load)
    )
  );

  if (signal?.aborted) {
    throw new DOMException(
      "Request aborted",
      "AbortError"
    );
  }

  const dashboard = {
    lessons: null,
    enrollments: null,
    licences: null,
    vehicles: null,
    instructors: null,
    enquiries: null,
    crm: null,

    errors: [],
    fetchedAt: new Date().toISOString(),
  };

  results.forEach((result, index) => {
    const request = requests[index];

    if (result.status === "fulfilled") {
      dashboard[request.key] = result.value;
    } else {
      dashboard.errors.push({
        key: request.key,
        label: request.label,
        message:
          result.reason?.message ||
          "Unable to load data.",
      });
    }
  });

  return dashboard;
}

// ========================================
// PAYMENT CALCULATIONS
// ========================================

function enrollmentDue(enrollment) {
  return Math.max(
    0,
    Number(enrollment.totalFeePaise || 0) -
      Number(enrollment.paidAmountPaise || 0)
  );
}

function calculateFinance(enrollments) {
  if (!Array.isArray(enrollments)) {
    return null;
  }

  const activeBalances = enrollments.filter(
    (enrollment) =>
      enrollment.status !== "cancelled"
  );

  const pendingEnrollments = activeBalances.filter(
    (enrollment) => enrollmentDue(enrollment) > 0
  );

  const pendingLearners = new Set(
    pendingEnrollments
      .map(
        (enrollment) =>
          recordId(enrollment.learner) ||
          enrollment.learnerId
      )
      .filter(Boolean)
  ).size;

  const collectedPaise = enrollments.reduce(
    (total, enrollment) =>
      total + Number(enrollment.paidAmountPaise || 0),
    0
  );

  const outstandingPaise = activeBalances.reduce(
    (total, enrollment) =>
      total + enrollmentDue(enrollment),
    0
  );

  return {
    collectedPaise,
    outstandingPaise,
    pendingLearners,

    pendingEnrollments: pendingEnrollments.length,

    activeEnrollments: enrollments.filter(
      (enrollment) => enrollment.status === "active"
    ).length,

    totalLearners: new Set(
      enrollments
        .map(
          (enrollment) =>
            recordId(enrollment.learner) ||
            enrollment.learnerId
        )
        .filter(Boolean)
    ).size,

    totalEnrollments: enrollments.length,
  };
}

// ========================================
// COURSE COLLECTIONS
// ========================================

function calculateCourseCollections(enrollments) {
  if (!Array.isArray(enrollments)) {
    return null;
  }

  const groupedCourses = new Map();

  enrollments.forEach((enrollment) => {
    const courseId = recordId(enrollment.course);

    const name =
      enrollment.courseSnapshot?.name ||
      enrollment.course?.name ||
      "Other course";

    const key = courseId || name;

    const existing = groupedCourses.get(key) || {
      id: key,
      name,
      collectedPaise: 0,
      outstandingPaise: 0,
      enrollments: 0,
    };

    existing.collectedPaise += Number(
      enrollment.paidAmountPaise || 0
    );

    if (enrollment.status !== "cancelled") {
      existing.outstandingPaise += enrollmentDue(
        enrollment
      );
    }

    existing.enrollments += 1;

    groupedCourses.set(key, existing);
  });

  return [...groupedCourses.values()].sort(
    (a, b) => b.collectedPaise - a.collectedPaise
  );
}

// ========================================
// TODAY'S LESSONS
// ========================================

function calculateLessons(lessons, now) {
  if (!Array.isArray(lessons)) {
    return null;
  }

  const today = istDate(now);

  const todayLessons = lessons.filter(
    (lesson) =>
      istDate(lesson.startTime) === today
  );

  const upcoming = todayLessons
    .filter(
      (lesson) =>
        lesson.status === "scheduled" &&
        new Date(lesson.startTime).getTime() > now
    )
    .sort(
      (a, b) =>
        new Date(a.startTime) -
        new Date(b.startTime)
    )
    .slice(0, 5);

  return {
    total: todayLessons.filter(
      (lesson) => lesson.status !== "cancelled"
    ).length,

    completed: todayLessons.filter(
      (lesson) => lesson.status === "completed"
    ).length,

    scheduled: todayLessons.filter(
      (lesson) => lesson.status === "scheduled"
    ).length,

    inProgress: todayLessons.filter(
      (lesson) => lesson.status === "in_progress"
    ).length,

    cancelled: todayLessons.filter(
      (lesson) => lesson.status === "cancelled"
    ).length,

    noShow: todayLessons.filter(
      (lesson) => lesson.status === "no_show"
    ).length,

    upcoming,
  };
}

// ========================================
// AVAILABLE CARS
// ========================================

function calculateFleet(vehicles, lessons, now) {
  if (!Array.isArray(vehicles)) {
    return null;
  }

  const schoolOpen =
    istMinutes(now) >= 6 * 60 &&
    istMinutes(now) < 20 * 60;

  const eligibleCars = getEligibleVehicles(
    vehicles,
    "car",
    new Date(now).toISOString()
  );

  let freeCars = null;

  if (Array.isArray(lessons)) {
    const occupiedVehicles = new Set(
      lessons
        .filter((lesson) => {
          if (lesson.status === "cancelled") {
            return false;
          }

          const start = new Date(
            lesson.startTime
          ).getTime();

          const end = new Date(
            lesson.endTime
          ).getTime();

          return (
            start <= now &&
            (
              end > now ||
              lesson.status === "in_progress"
            )
          );
        })
        .map((lesson) => recordId(lesson.vehicle))
        .filter(Boolean)
    );

    freeCars = eligibleCars.filter(
      (vehicle) =>
        !occupiedVehicles.has(recordId(vehicle))
    ).length;
  }

  return {
    total: vehicles.length,

    cars: vehicles.filter(
      (vehicle) => vehicle.vehicleType === "car"
    ).length,

    scooters: vehicles.filter(
      (vehicle) => vehicle.vehicleType === "scooter"
    ).length,

    active: vehicles.filter(
      (vehicle) => vehicle.status === "active"
    ).length,

    maintenance: vehicles.filter(
      (vehicle) => vehicle.status === "maintenance"
    ).length,

    breakdown: vehicles.filter(
      (vehicle) => vehicle.status === "breakdown"
    ).length,

    inactive: vehicles.filter(
      (vehicle) => vehicle.status === "inactive"
    ).length,

    eligibleCars: eligibleCars.length,
    freeCars,
    schoolOpen,
  };
}

// ========================================
// LICENCE EXPIRY
// ========================================

function calculateLicences(records) {
  if (!Array.isArray(records)) {
    return null;
  }

  const alerts = records
    .map((record) => ({
      record,
      expiry: getExpiry(record),
    }))
    .filter(
      ({ expiry }) =>
        expiry.warning || expiry.expired
    )
    .sort(
      (a, b) => a.expiry.days - b.expiry.days
    );

  return {
    total: records.length,

    expiring: alerts.filter(
      ({ expiry }) => expiry.warning
    ).length,

    expired: alerts.filter(
      ({ expiry }) => expiry.expired
    ).length,

    alerts: alerts.slice(0, 5),
  };
}

// ========================================
// FINAL DASHBOARD METRICS
// ========================================

export function calculateDashboardMetrics(
  dashboard,
  now = Date.now()
) {
  if (!dashboard) {
    return {
      lessons: null,
      finance: null,
      courses: null,
      fleet: null,
      licences: null,
    };
  }

  return {
    lessons: calculateLessons(
      dashboard.lessons,
      now
    ),

    finance: calculateFinance(
      dashboard.enrollments
    ),

    courses: calculateCourseCollections(
      dashboard.enrollments
    ),

    fleet: calculateFleet(
      dashboard.vehicles,
      dashboard.lessons,
      now
    ),

    licences: calculateLicences(
      dashboard.licences
    ),
  };
}