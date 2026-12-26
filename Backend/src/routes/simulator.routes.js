import express from "express";

// ================= AUTH MIDDLEWARE =================

import {
  authUser,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

// ================= CONTROLLER IMPORTS =================

import {
  getAvailableSimulatorOptions,
  registerSimulator,
  getSimulatorRecords,
  getSimulatorDetails,
  editSimulator,
  changeSimulatorOperationalStatus,
  retireSimulatorMachine,
  getAvailableSimulatorMachines,
  createMaintenanceRecord,
  startSimulatorMaintenance,
  completeSimulatorMaintenance,
  cancelSimulatorMaintenance,
  getSimulatorMaintenanceHistory,
  getUpcomingSimulatorMaintenance,
  createSession,
  getSessionRecords,
  getSessionDetails,
  editTrainingSession,
  rescheduleSession,
  cancelSession,
  bookSession,
  cancelSessionBooking,
  getBookableTrainingSessions,
  getMySessionRecords,
  getTrainingParticipants,
  startSession,
  markSessionAttendance,
  getSessionAttendance,
  saveSimulatorAssessment,
  saveTheoryAssessment,
  completeSession,
  getTrainingAssessments,
  getSimulatorStatistics,
  getTrainingStatistics,
  getMyTrainingOverview,
} from "../controllers/simulator.controller.js";

// ================= INITIALIZE ROUTER =================

const router = express.Router();

// ================= AUTHENTICATION =================

router.use(authUser);

// ================= ROLE MIDDLEWARE =================

const staffOnly = authorizeRoles("owner", "admin");

const sessionManager = authorizeRoles("owner", "admin", "instructor");

const learnerOnly = authorizeRoles("learner");

const bookingAccess = authorizeRoles("owner", "admin", "learner");

const trainingAccess = authorizeRoles("owner", "admin", "instructor", "learner");

// ====================================================
//                  MODULE OPTIONS
// ====================================================

router.get("/options", trainingAccess, getAvailableSimulatorOptions);

// ====================================================
//                  STATISTICS
// ====================================================

router.get("/stats", staffOnly, getSimulatorStatistics);

router.get("/sessions/stats", staffOnly, getTrainingStatistics);

// ====================================================
//                  SIMULATOR AVAILABILITY
// ====================================================

router.get("/available", staffOnly, getAvailableSimulatorMachines);

// ====================================================
//                  MAINTENANCE DUE
// ====================================================

router.get("/maintenance/due", staffOnly, getUpcomingSimulatorMaintenance);

// ====================================================
//                  LEARNER SESSION ROUTES
// ====================================================

router.get("/sessions/available", learnerOnly, getBookableTrainingSessions);

router.get("/sessions/me", learnerOnly, getMySessionRecords);

router.get("/sessions/me/dashboard", learnerOnly, getMyTrainingOverview);

// ====================================================
//                  TRAINING SESSION MANAGEMENT
// ====================================================

// Create simulator or theory session

router.post("/sessions", staffOnly, createSession);

// Get all training sessions

router.get("/sessions", sessionManager, getSessionRecords);

// Get session details

router.get("/sessions/:sessionId", trainingAccess, getSessionDetails);

// Update session details

router.patch("/sessions/:sessionId", staffOnly, editTrainingSession);

// Reschedule session

router.patch("/sessions/:sessionId/reschedule", staffOnly, rescheduleSession);

// Cancel session

router.patch("/sessions/:sessionId/cancel", staffOnly, cancelSession);

// ====================================================
//                  LEARNER BOOKING MANAGEMENT
// ====================================================

// Book learner seat

router.post("/sessions/:sessionId/bookings", bookingAccess, bookSession);

// Cancel learner booking

router.patch(
  "/sessions/:sessionId/bookings/cancel",
  bookingAccess,
  cancelSessionBooking,
);

// Get session participants

router.get(
  "/sessions/:sessionId/participants",
  sessionManager,
  getTrainingParticipants,
);

// ====================================================
//                  SESSION EXECUTION
// ====================================================

// Start training session

router.patch("/sessions/:sessionId/start", sessionManager, startSession);

// Complete training session

router.patch("/sessions/:sessionId/complete", sessionManager, completeSession);

// ====================================================
//                  ATTENDANCE MANAGEMENT
// ====================================================

// Mark individual learner attendance

router.patch(
  "/sessions/:sessionId/attendance/:learnerId",
  sessionManager,
  markSessionAttendance,
);

// Get complete attendance summary

router.get(
  "/sessions/:sessionId/attendance",
  sessionManager,
  getSessionAttendance,
);

// ====================================================
//                  ASSESSMENT MANAGEMENT
// ====================================================

// Record simulator performance assessment

router.put(
  "/sessions/:sessionId/assessments/:learnerId/simulator",
  sessionManager,
  saveSimulatorAssessment,
);

// Record theory assessment

router.put(
  "/sessions/:sessionId/assessments/:learnerId/theory",
  sessionManager,
  saveTheoryAssessment,
);

// Get assessment records

router.get(
  "/sessions/:sessionId/assessments",
  trainingAccess,
  getTrainingAssessments,
);

// ====================================================
//                  SIMULATOR MACHINE MANAGEMENT
// ====================================================

// Register simulator

router.post("/", staffOnly, registerSimulator);

// Get all simulators

router.get("/", staffOnly, getSimulatorRecords);

// Get simulator details

router.get("/:id", staffOnly, getSimulatorDetails);

// Update simulator

router.patch("/:id", staffOnly, editSimulator);

// Change operational status

router.patch("/:id/status", staffOnly, changeSimulatorOperationalStatus);

// Retire simulator

router.patch("/:id/retire", staffOnly, retireSimulatorMachine);

// ====================================================
//                  MAINTENANCE MANAGEMENT
// ====================================================

// Schedule maintenance

router.post("/:id/maintenance", staffOnly, createMaintenanceRecord);

// Get maintenance history

router.get("/:id/maintenance", staffOnly, getSimulatorMaintenanceHistory);

// Start maintenance

router.patch(
  "/:id/maintenance/:maintenanceId/start",
  staffOnly,
  startSimulatorMaintenance,
);

// Complete maintenance

router.patch(
  "/:id/maintenance/:maintenanceId/complete",
  staffOnly,
  completeSimulatorMaintenance,
);

// Cancel maintenance

router.patch(
  "/:id/maintenance/:maintenanceId/cancel",
  staffOnly,
  cancelSimulatorMaintenance,
);

// ================= EXPORT ROUTER =================

export default router;
