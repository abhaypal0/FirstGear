import {
  apiRequest,
} from "../../../services/api.js";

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

// ========================================
// DASHBOARD PERIODS
// ========================================

export const DASHBOARD_PERIODS = [
  {
    id: "today",
    label: "Today",
  },
  {
    id: "week",
    label: "Week",
  },
  {
    id: "month",
    label: "Month",
  },
];

// ========================================
// NUMBER FORMATTING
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
    minimumFractionDigits: 0,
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

  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(Number(value));
}

export function formatDashboardPercentage(value) {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return "—";
  }

  return `${formatDashboardNumber(value)}%`;
}

export function formatDashboardStatus(value) {
  return String(value || "Unknown")
    .replaceAll("_", " ")
    .replace(
      /\b\w/g,
      (character) =>
        character.toUpperCase()
    );
}

// ========================================
// DATE FORMATTING
// ========================================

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

export function formatChartDate(value) {
  if (!value) return "—";

  const date = new Date(
    `${value}T00:00:00+05:30`
  );

  if (!Number.isFinite(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
  }).format(date);
}

export function formatDashboardRange(range) {
  if (
    !range?.start ||
    !range?.endExclusive
  ) {
    return "Date range unavailable";
  }

  const start = new Date(range.start);

  const end = new Date(
    new Date(range.endExclusive).getTime() - 1
  );

  if (
    !Number.isFinite(start.getTime()) ||
    !Number.isFinite(end.getTime())
  ) {
    return "Date range unavailable";
  }

  const firstDate =
    formatDashboardDate(start);

  const lastDate =
    formatDashboardDate(end);

  return firstDate === lastDate
    ? `${firstDate} · IST`
    : `${firstDate} – ${lastDate} · IST`;
}

// ========================================
// NEW DASHBOARD SUMMARY API
// ========================================

export async function getOwnerDashboard(
  period = "today",
  signal
) {
  const validPeriod =
    DASHBOARD_PERIODS.some(
      (item) => item.id === period
    );

  if (!validPeriod) {
    throw new Error(
      "Invalid dashboard period."
    );
  }

  const response = await apiRequest(
    `/dashboard/summary?period=${encodeURIComponent(period)}`,
    {
      signal,
    }
  );

  if (
    !response?.dashboard ||
    response.dashboard.period !== period
  ) {
    throw new Error(
      "Invalid dashboard summary response."
    );
  }

  return {
    ...response.dashboard,

    fetchedAt:
      new Date().toISOString(),
  };
}

// ========================================
// RECENT ENQUIRIES API
// ========================================

async function getRecentEnquiries(signal) {
  const response = await apiRequest(
    "/leads?page=1&limit=5",
    {
      signal,
    }
  );

  if (!Array.isArray(response.leads)) {
    throw new Error(
      "Invalid enquiries response."
    );
  }

  return response.leads;
}

// ========================================
// ADDITIONAL DASHBOARD DETAILS
// ========================================

export async function getOwnerDashboardDetails(
  signal
) {
  const requests = [
    {
      key: "enquiries",
      label: "Recent enquiries",

      load: () =>
        getRecentEnquiries(signal),
    },

    {
      key: "lessons",
      label: "Lesson schedule",

      load: () =>
        getLessons(signal),
    },

    {
      key: "vehicles",
      label: "Vehicle availability",

      load: () =>
        getVehicles(signal),
    },
  ];

  const results =
    await Promise.allSettled(
      requests.map(
        ({ load }) =>
          Promise.resolve().then(load)
      )
    );

  if (signal?.aborted) {
    throw new DOMException(
      "Request aborted",
      "AbortError"
    );
  }

  const details = {
    enquiries: null,

    lessons: null,

    vehicles: null,

    errors: [],

    fetchedAt:
      new Date().toISOString(),
  };

  results.forEach(
    (result, index) => {
      const request =
        requests[index];

      if (
        result.status === "fulfilled"
      ) {
        details[request.key] =
          result.value;
      } else {
        details.errors.push({
          key: request.key,

          label: request.label,

          message:
            result.reason?.message ||
            "Unable to load records.",
        });
      }
    }
  );

  return details;
}

// ========================================
// UPCOMING LESSONS
// ========================================

export function getUpcomingLessons(
  lessons,
  now = Date.now()
) {
  if (!Array.isArray(lessons)) {
    return null;
  }

  const today =
    istDate(now);

  return lessons
    .filter((lesson) => {
      const startTime =
        new Date(
          lesson.startTime
        ).getTime();

      return (
        Number.isFinite(startTime) &&
        lesson.status === "scheduled" &&
        startTime > now &&
        istDate(startTime) === today
      );
    })
    .sort(
      (first, second) =>
        new Date(first.startTime) -
        new Date(second.startTime)
    )
    .slice(0, 5);
}

// ========================================
// CURRENT CAR AVAILABILITY
// ========================================

export function calculateAvailableCars(
  vehicles,
  lessons,
  now = Date.now()
) {
  if (
    !Array.isArray(vehicles) ||
    !Array.isArray(lessons)
  ) {
    return null;
  }

  const currentTime =
    new Date(now);

  const minutes =
    istMinutes(currentTime);

  const schoolOpen =
    minutes >= 6 * 60 &&
    minutes < 20 * 60;

  // Reuse existing vehicle eligibility
  // rules from timetable service.

  const eligibleCars =
    getEligibleVehicles(
      vehicles,
      "car",
      currentTime.toISOString()
    );

  const occupiedVehicles =
    new Set(
      lessons
        .filter((lesson) => {
          const start =
            new Date(
              lesson.startTime
            ).getTime();

          const end =
            new Date(
              lesson.endTime
            ).getTime();

          if (
            lesson.status === "in_progress"
          ) {
            return true;
          }

          return (
            lesson.status === "scheduled" &&
            Number.isFinite(start) &&
            Number.isFinite(end) &&
            start <= now &&
            end > now
          );
        })
        .map(
          (lesson) =>
            recordId(lesson.vehicle)
        )
        .filter(Boolean)
    );

  const freeCars = eligibleCars.filter(
    (vehicle) =>
      !occupiedVehicles.has(
        recordId(vehicle)
      )
  );

  return {
    eligibleCars:
      eligibleCars.length,

    freeCars:
      freeCars.length,

    occupiedCars:
      eligibleCars.length -
      freeCars.length,

    schoolOpen,
  };
}

// ========================================
// LICENCE EXPIRY HELPERS
// ========================================

export function getExpiryDays(
  expiryDate,
  now = Date.now()
) {
  const expiry =
    new Date(expiryDate);

  if (
    !expiryDate ||
    !Number.isFinite(expiry.getTime())
  ) {
    return null;
  }

  const currentDay =
    Date.parse(
      `${istDate(now)}T00:00:00+05:30`
    );

  const expiryDay =
    Date.parse(
      `${istDate(expiry)}T00:00:00+05:30`
    );

  return Math.round(
    (expiryDay - currentDay) /
      86400000
  );
}

export function getUrgentLicenceCount(
  alerts,
  now = Date.now()
) {
  if (!Array.isArray(alerts)) {
    return null;
  }

  return alerts.filter(
    (alert) => {
      const days =
        getExpiryDays(
          alert.expiryDate,
          now
        );

      return (
        days !== null &&
        days >= 0 &&
        days <= 15 &&
        alert.status !== "expired"
      );
    }
  ).length;
}

// ========================================
// LESSON COMPLETION RATE
// ========================================

export function calculateCompletionRate(
  lessons
) {
  if (
    !lessons ||
    !Number.isFinite(lessons.total) ||
    !Number.isFinite(lessons.completed)
  ) {
    return null;
  }

  if (lessons.total === 0) {
    return null;
  }

  return Number(
    (
      lessons.completed /
      lessons.total *
      100
    ).toFixed(1)
  );
}