import { apiRequest } from "../../../services/api.js";

import {
  getEnrollmentRTO,
} from "../../dashboard/services/rtoApi.js";

export function portalId(record) {
  if (typeof record === "string") return record;

  return String(record?._id || record?.id || "");
}

export function statusLabel(value) {
  return String(value || "Unknown")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
}

export function todayIST() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

export function dateIST(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function dateTimeIST(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export function money(paise) {
  if (paise == null) return "—";

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(Number(paise) / 100);
}

export function courseName(enrollment) {
  return (
    enrollment?.courseSnapshot?.name ||
    enrollment?.course?.name ||
    "Course"
  );
}

function requireArray(value, label) {
  if (!Array.isArray(value)) {
    throw new Error(`Invalid ${label} response.`);
  }

  return value;
}

// ========================================
// INDEPENDENT API ERROR HANDLING
// ========================================

async function loadSections(requests, signal) {
  const entries = Object.entries(requests);

  const results = await Promise.allSettled(
    entries.map(([, load]) =>
      Promise.resolve().then(load)
    )
  );

  if (signal?.aborted) {
    throw new DOMException(
      "Request aborted",
      "AbortError"
    );
  }

  const data = {
    errors: [],
  };

  results.forEach((result, index) => {
    const [key] = entries[index];

    if (result.status === "fulfilled") {
      data[key] = result.value;
    } else {
      data[key] = null;

      data.errors.push({
        key,
        message:
          result.reason?.message ||
          "Unable to load data.",
      });
    }
  });

  return data;
}

// ========================================
// LEARNER PORTAL
// ========================================

export async function getMyEnrollments(signal) {
  const response = await apiRequest(
    "/enrollments/me",
    { signal }
  );

  return requireArray(
    response.enrollments,
    "enrollment"
  );
}

export async function getMyLessons(signal) {
  const response = await apiRequest(
    "/lessons/me",
    { signal }
  );

  return requireArray(response.lessons, "lesson");
}

export async function getLearnerPortal(signal) {
  return loadSections(
    {
      enrollments: () => getMyEnrollments(signal),
      lessons: () => getMyLessons(signal),
    },
    signal
  );
}

export async function getMyEnrollmentDetails(
  enrollmentId,
  signal
) {
  const result = await loadSections(
    {
      progress: async () => {
        const response = await apiRequest(
          `/progress/me/${enrollmentId}`,
          { signal }
        );

        return response.summary;
      },

      payments: () =>
        apiRequest(
          `/enrollments/${enrollmentId}/payments`,
          { signal }
        ),

      licence: async () => {
        try {
          return await getEnrollmentRTO(
            enrollmentId,
            signal
          );
        } catch (error) {
          if (
            error.status === 404 &&
            /rto record not found/i.test(
              error.message || ""
            )
          ) {
            return null;
          }

          throw error;
        }
      },
    },
    signal
  );

  return {
    enrollmentId,
    ...result,
  };
}

// ========================================
// LEARNER AUTOMATIC BOOKING
// ========================================

export async function getAvailableSlots({
  enrollmentId,
  date,
  instructorGender = "any",
}) {
  const query = new URLSearchParams({
    enrollmentId,
    date,
    instructorGender,
    homePickup: "false",
  });

  const response = await apiRequest(
    `/scheduling/available-slots?${query.toString()}`
  );

  return requireArray(response.slots, "slot");
}

export async function bookMyLesson({
  enrollmentId,
  startTime,
  instructorGender = "any",
}) {
  return apiRequest("/scheduling/book", {
    method: "POST",

    body: {
      enrollmentId,
      startTime,

      preferences: {
        instructorGender,
        homePickup: false,
      },
    },
  });
}

export async function cancelMyLesson(
  lessonId,
  reason
) {
  return apiRequest(
    `/lessons/${lessonId}/cancel`,
    {
      method: "PATCH",

      body: {
        reason,
        schoolCancellation: false,
      },
    }
  );
}

// ========================================
// INSTRUCTOR PORTAL
// ========================================

export async function getInstructorPortal(signal) {
  return loadSections(
    {
      profile: async () => {
        const response = await apiRequest(
          "/instructors/me",
          { signal }
        );

        return response.instructor;
      },

      lessons: async () => {
        const response = await apiRequest(
          "/lessons/instructor/me",
          { signal }
        );

        return requireArray(
          response.lessons,
          "assigned lesson"
        );
      },
    },
    signal
  );
}

export async function startAssignedLesson(id) {
  return apiRequest(`/lessons/${id}/start`, {
    method: "PATCH",
  });
}

export async function completeAssignedLesson(
  id,
  instructorRemarks
) {
  return apiRequest(
    `/lessons/${id}/complete`,
    {
      method: "PATCH",

      body: {
        instructorRemarks,
      },
    }
  );
}

export async function markLearnerAbsent(id) {
  return apiRequest(
    `/lessons/${id}/no-show`,
    { method: "PATCH" }
  );
}

export async function saveInstructorRemarks(
  id,
  remarks
) {
  return apiRequest(
    `/lessons/${id}/remarks`,
    {
      method: "PATCH",
      body: { remarks },
    }
  );
}

// ========================================
// INSTRUCTOR LEAVE
// ========================================

export async function submitInstructorLeave(
  instructorId,
  { type, startDate, endDate, reason }
) {
  const start = new Date(
    `${startDate}:00+05:30`
  );

  const end = new Date(
    `${endDate}:00+05:30`
  );

  if (
    !Number.isFinite(start.getTime()) ||
    !Number.isFinite(end.getTime()) ||
    start.getTime() < Date.now() ||
    end <= start
  ) {
    throw new Error(
      "Choose a valid future leave period."
    );
  }

  return apiRequest(
    `/instructors/${instructorId}/leaves`,
    {
      method: "POST",

      body: {
        type,
        startDate: start.toISOString(),
        endDate: end.toISOString(),
        reason: reason.trim(),
      },
    }
  );
}