import { apiRequest } from "../../../services/api.js";

// ========================================
// HELPERS
// ========================================

export function recordId(record) {
  if (typeof record === "string") {
    return record;
  }

  return record?._id || record?.id || "";
}

export function displayLabel(value) {
  return String(value || "Unknown")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function formatDateTime(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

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

export function formatTime(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function todayIST() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Kolkata",
  }).formatToParts(new Date());

  const get = (type) =>
    parts.find((part) => part.type === type)?.value;

  return `${get("year")}-${get("month")}-${get("day")}`;
}

function queryString(params) {
  return new URLSearchParams(
    Object.entries(params).filter(
      ([, value]) =>
        value !== undefined &&
        value !== null &&
        value !== ""
    )
  ).toString();
}

// ========================================
// NOTIFICATION CENTRE
// ========================================

export function getNotifications(
  {
    page = 1,
    limit = 20,
    unreadOnly = false,
  } = {},
  signal
) {
  const query = queryString({
    page,
    limit,
    unreadOnly,
  });

  return apiRequest(
    `/notifications?${query}`,
    { signal }
  );
}

export async function getUnreadNotificationCount(signal) {
  const response = await apiRequest(
    "/notifications/unread-count",
    { signal }
  );

  return response.unreadCount;
}

export function markNotificationRead(id) {
  return apiRequest(
    `/notifications/${id}/read`,
    {
      method: "PATCH",
    }
  );
}

export function markAllNotificationsRead() {
  return apiRequest(
    "/notifications/read-all",
    {
      method: "PATCH",
    }
  );
}

export function deleteNotification(id) {
  return apiRequest(
    `/notifications/${id}`,
    {
      method: "DELETE",
    }
  );
}

// ========================================
// INSTRUCTOR SKILL ASSESSMENTS
// ========================================

export function getPendingAssessments(
  page = 1,
  signal
) {
  const query = queryString({
    page,
    limit: 20,
  });

  return apiRequest(
    `/progress/pending?${query}`,
    { signal }
  );
}

export function getAssessments(
  page = 1,
  signal
) {
  const query = queryString({
    page,
    limit: 20,
  });

  return apiRequest(
    `/progress?${query}`,
    { signal }
  );
}

export function getAssessmentById(id, signal) {
  return apiRequest(
    `/progress/${id}`,
    { signal }
  );
}

export function getSkillOptions(
  vehicleType,
  transmission,
  signal
) {
  const query = queryString({
    vehicleType,
    transmission,
  });

  return apiRequest(
    `/progress/skills?${query}`,
    { signal }
  );
}

export function createAssessment(payload) {
  return apiRequest(
    "/progress",
    {
      method: "POST",
      body: payload,
    }
  );
}

export function updateAssessment(id, payload) {
  return apiRequest(
    `/progress/${id}`,
    {
      method: "PATCH",
      body: payload,
    }
  );
}

export function getAssessmentHistory(id, signal) {
  return apiRequest(
    `/progress/${id}/history`,
    { signal }
  );
}

// ========================================
// NORMAL LESSON RESCHEDULING
// ========================================

export async function getScheduledLessons(role, signal) {
  const endpoint =
    role === "learner"
      ? "/lessons/me"
      : "/lessons?status=scheduled";

  const response = await apiRequest(
    endpoint,
    { signal }
  );

  const minimumNotice =
    role === "learner"
      ? 3 * 60 * 60 * 1000
      : 0;

  return (response.lessons || [])
    .filter((lesson) => {
      const startTime = new Date(
        lesson.startTime
      ).getTime();

      return (
        lesson.status === "scheduled" &&
        lesson.creditStatus === "reserved" &&
        !lesson.currentDisruption &&
        (
          !lesson.disruptionStatus ||
          lesson.disruptionStatus === "none"
        ) &&
        startTime > Date.now() &&
        startTime >= Date.now() + minimumNotice
      );
    })
    .sort(
      (first, second) =>
        new Date(first.startTime) -
        new Date(second.startTime)
    );
}

export function getReschedulingSlots(
  lessonId,
  date,
  signal
) {
  return apiRequest(
    `/rescheduling/${lessonId}/available-slots?${queryString({
      date,
    })}`,
    { signal }
  );
}

export function rescheduleLesson(
  lessonId,
  startTime,
  reason
) {
  return apiRequest(
    `/rescheduling/${lessonId}`,
    {
      method: "PATCH",
      body: {
        startTime,
        reason,
      },
    }
  );
}

export function getReschedulingHistory(
  lessonId,
  signal
) {
  return apiRequest(
    `/rescheduling/${lessonId}/history`,
    { signal }
  );
}

// ========================================
// DISRUPTION RECOVERY
// ========================================

export async function getDisruptions(role, signal) {
  const endpoint =
    role === "learner"
      ? "/disruptions/me"
      : "/disruptions";

  const response = await apiRequest(
    endpoint,
    { signal }
  );

  return response.disruptions || [];
}

export function respondToDisruption(id, accepted) {
  return apiRequest(
    `/disruptions/${id}/consent`,
    {
      method: "PATCH",
      body: {
        accepted,
      },
    }
  );
}

export function getPrioritySlots(id, date, signal) {
  return apiRequest(
    `/disruptions/${id}/available-slots?${queryString({
      date,
    })}`,
    { signal }
  );
}

export function rescheduleDisruption(id, startTime) {
  return apiRequest(
    `/disruptions/${id}/reschedule`,
    {
      method: "PATCH",
      body: {
        startTime,
      },
    }
  );
}

export function retryDisruptionRecovery(id) {
  return apiRequest(
    `/disruptions/${id}/retry`,
    {
      method: "PATCH",
    }
  );
}