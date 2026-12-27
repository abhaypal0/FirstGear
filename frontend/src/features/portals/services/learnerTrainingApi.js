import {
  apiRequest,
} from "../../../services/api.js";

import {
  getAllRecords,
  trainingAction,
} from "../../dashboard/services/trainingManagementApi.js";

// =====================================
// TRAINING DASHBOARD
// =====================================

export async function getMyTrainingDashboard(signal) {
  const response = await apiRequest(
    "/simulators/sessions/me/dashboard",
    { signal }
  );

  return response.dashboard;
}

// =====================================
// MY TRAINING SESSIONS
// =====================================

export function getMyTrainingSessions(signal) {
  return getAllRecords(
    "/simulators/sessions/me",
    "records",
    {},
    signal
  );
}

// =====================================
// AVAILABLE TRAINING SESSIONS
// =====================================

export function getAvailableTrainingSessions(
  enrollmentId,
  sessionType,
  signal
) {
  if (!enrollmentId) {
    return Promise.resolve([]);
  }

  return getAllRecords(
    "/simulators/sessions/available",
    "records",
    {
      enrollmentId,
      sessionType,
    },
    signal
  );
}

// =====================================
// BOOK TRAINING
// =====================================

export function bookMyTraining(
  sessionId,
  enrollmentId
) {
  if (!sessionId || !enrollmentId) {
    throw new Error(
      "A valid session and enrollment are required."
    );
  }

  return trainingAction(
    sessionId,
    "bookings",
    { enrollmentId },
    "POST"
  );
}

// =====================================
// CANCEL TRAINING
// =====================================

export function cancelMyTraining(
  sessionId,
  reason
) {
  const cleanReason = String(reason || "").trim();

  if (!cleanReason) {
    throw new Error(
      "Please enter a cancellation reason."
    );
  }

  return trainingAction(
    sessionId,
    "bookings/cancel",
    {
      reason: cleanReason,
    }
  );
}

// =====================================
// COMBINED TRAINING DATA
// =====================================

export async function getLearnerTrainingData(signal) {
  const [dashboard, sessions] = await Promise.all([
    getMyTrainingDashboard(signal),
    getMyTrainingSessions(signal),
  ]);

  return {
    dashboard,
    sessions,
  };
}