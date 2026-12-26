import { asyncHandler } from "../utils/asyncHandler.js";

import {
  getSimulatorOptions,
  createSimulator,
  getAllSimulators,
  getSimulatorById,
  updateSimulator,
  updateSimulatorStatus,
  retireSimulator,
  getAvailableSimulators,
  scheduleMaintenance,
  startMaintenance,
  completeMaintenance,
  cancelMaintenance,
  getMaintenanceHistory,
  getMaintenanceDue,
  createTrainingSession,
  getAllTrainingSessions,
  getTrainingSessionById,
  updateTrainingSession,
  rescheduleTrainingSession,
  cancelTrainingSession,
  bookTrainingSession,
  cancelTrainingBooking,
  getAvailableTrainingSessions,
  getMyTrainingSessions,
  getSessionParticipants,
  startTrainingSession,
  markTrainingAttendance,
  getTrainingAttendance,
  recordSimulatorAssessment,
  recordTheoryAssessment,
  completeTrainingSession,
  getSessionAssessments,
  getSimulatorStats,
  getTrainingSessionStats,
  getMyTrainingDashboard,
} from "../services/simulator.service.js";

// ====================================================
//                  SIMULATOR MANAGEMENT
// ====================================================

// ================= 1. GET MODULE OPTIONS =================

export const getAvailableSimulatorOptions = asyncHandler(async (req, res) => {
  const options = await getSimulatorOptions({
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Simulator options fetched successfully",
    options,
  });
});

// ================= 2. REGISTER SIMULATOR =================

export const registerSimulator = asyncHandler(async (req, res) => {
  const simulator = await createSimulator({
    data: req.body ?? {},
    user: req.user,
  });

  return res.status(201).json({
    success: true,
    message: "Simulator registered successfully",
    simulator,
  });
});

// ================= 3. GET ALL SIMULATORS =================

export const getSimulatorRecords = asyncHandler(async (req, res) => {
  const { simulatorType, status, location, page, limit } = req.query;

  const result = await getAllSimulators({
    simulatorType,
    status,
    location,
    page,
    limit,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Simulators fetched successfully",
    count: result.records.length,
    ...result,
  });
});

// ================= 4. GET SIMULATOR DETAILS =================

export const getSimulatorDetails = asyncHandler(async (req, res) => {
  const simulator = await getSimulatorById({
    simulatorId: req.params.id,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Simulator details fetched successfully",
    simulator,
  });
});

// ================= 5. UPDATE SIMULATOR =================

export const editSimulator = asyncHandler(async (req, res) => {
  const simulator = await updateSimulator({
    simulatorId: req.params.id,
    data: req.body ?? {},
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Simulator updated successfully",
    simulator,
  });
});

// ================= 6. UPDATE SIMULATOR STATUS =================

export const changeSimulatorOperationalStatus = asyncHandler(
  async (req, res) => {
    const { status, reason } = req.body ?? {};

    const simulator = await updateSimulatorStatus({
      simulatorId: req.params.id,
      status,
      reason,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Simulator status updated successfully",
      simulator,
    });
  },
);

// ================= 7. RETIRE SIMULATOR =================

export const retireSimulatorMachine = asyncHandler(async (req, res) => {
  const { reason } = req.body ?? {};

  const simulator = await retireSimulator({
    simulatorId: req.params.id,
    reason,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Simulator retired successfully",
    simulator,
  });
});

// ================= 8. AVAILABLE SIMULATORS =================

export const getAvailableSimulatorMachines = asyncHandler(async (req, res) => {
  const { simulatorType, startTime, endTime } = req.query;

  const simulators = await getAvailableSimulators({
    simulatorType,
    startTime,
    endTime,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Available simulators fetched successfully",
    count: simulators.length,
    simulators,
  });
});

// ====================================================
//                  MAINTENANCE MANAGEMENT
// ====================================================

// ================= 9. SCHEDULE MAINTENANCE =================

export const createMaintenanceRecord = asyncHandler(async (req, res) => {
  const simulator = await scheduleMaintenance({
    simulatorId: req.params.id,
    data: req.body ?? {},
    user: req.user,
  });

  return res.status(201).json({
    success: true,
    message: "Maintenance scheduled successfully",
    simulator,
  });
});

// ================= 10. START MAINTENANCE =================

export const startSimulatorMaintenance = asyncHandler(async (req, res) => {
  const simulator = await startMaintenance({
    simulatorId: req.params.id,
    maintenanceId: req.params.maintenanceId,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Simulator maintenance started",
    simulator,
  });
});

// ================= 11. COMPLETE MAINTENANCE =================

export const completeSimulatorMaintenance = asyncHandler(async (req, res) => {
  const { costPaise, nextMaintenanceDate, remarks, operational } =
    req.body ?? {};

  const simulator = await completeMaintenance({
    simulatorId: req.params.id,
    maintenanceId: req.params.maintenanceId,
    costPaise,
    nextMaintenanceDate,
    remarks,
    operational,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Simulator maintenance completed",
    simulator,
  });
});

// ================= 12. CANCEL MAINTENANCE =================

export const cancelSimulatorMaintenance = asyncHandler(async (req, res) => {
  const { reason } = req.body ?? {};

  const simulator = await cancelMaintenance({
    simulatorId: req.params.id,
    maintenanceId: req.params.maintenanceId,
    reason,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Simulator maintenance cancelled",
    simulator,
  });
});

// ================= 13. MAINTENANCE HISTORY =================

export const getSimulatorMaintenanceHistory = asyncHandler(async (req, res) => {
  const result = await getMaintenanceHistory({
    simulatorId: req.params.id,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Maintenance history fetched successfully",
    ...result,
  });
});

// ================= 14. MAINTENANCE DUE =================

export const getUpcomingSimulatorMaintenance = asyncHandler(
  async (req, res) => {
    const { days } = req.query;

    const simulators = await getMaintenanceDue({
      days,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Upcoming maintenance fetched successfully",
      count: simulators.length,
      simulators,
    });
  },
);

// ====================================================
//                  TRAINING SESSION MANAGEMENT
// ====================================================

// ================= 15. CREATE SESSION =================

export const createSession = asyncHandler(async (req, res) => {
  const session = await createTrainingSession({
    data: req.body ?? {},
    user: req.user,
  });

  return res.status(201).json({
    success: true,
    message: "Training session created successfully",
    session,
  });
});

// ================= 16. GET ALL SESSIONS =================

export const getSessionRecords = asyncHandler(async (req, res) => {
  const {
    sessionType,
    status,
    instructorId,
    simulatorId,
    from,
    to,
    page,
    limit,
  } = req.query;

  const result = await getAllTrainingSessions({
    sessionType,
    status,
    instructorId,
    simulatorId,
    from,
    to,
    page,
    limit,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Training sessions fetched successfully",
    count: result.records.length,
    ...result,
  });
});

// ================= 17. GET SESSION DETAILS =================

export const getSessionDetails = asyncHandler(async (req, res) => {
  const session = await getTrainingSessionById({
    sessionId: req.params.sessionId,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Training session details fetched successfully",
    session,
  });
});

// ================= 18. UPDATE SESSION =================

export const editTrainingSession = asyncHandler(async (req, res) => {
  const session = await updateTrainingSession({
    sessionId: req.params.sessionId,
    data: req.body ?? {},
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Training session updated successfully",
    session,
  });
});

// ================= 19. RESCHEDULE SESSION =================

export const rescheduleSession = asyncHandler(async (req, res) => {
  const { startTime, endTime, reason } = req.body ?? {};

  const session = await rescheduleTrainingSession({
    sessionId: req.params.sessionId,
    startTime,
    endTime,
    reason,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Training session rescheduled successfully",
    session,
  });
});

// ================= 20. CANCEL SESSION =================

export const cancelSession = asyncHandler(async (req, res) => {
  const { reason } = req.body ?? {};

  const session = await cancelTrainingSession({
    sessionId: req.params.sessionId,
    reason,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Training session cancelled successfully",
    session,
  });
});

// ====================================================
//                  LEARNER BOOKING MANAGEMENT
// ====================================================

// ================= 21. BOOK SESSION =================

export const bookSession = asyncHandler(async (req, res) => {
  const { enrollmentId } = req.body ?? {};

  const session = await bookTrainingSession({
    sessionId: req.params.sessionId,
    enrollmentId,
    user: req.user,
  });

  return res.status(201).json({
    success: true,
    message: "Training session booked successfully",
    session,
  });
});

// ================= 22. CANCEL BOOKING =================

export const cancelSessionBooking = asyncHandler(async (req, res) => {
  const { learnerId, reason } = req.body ?? {};

  const session = await cancelTrainingBooking({
    sessionId: req.params.sessionId,
    learnerId,
    reason,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Training session booking cancelled",
    session,
  });
});

// ================= 23. AVAILABLE SESSIONS =================

export const getBookableTrainingSessions = asyncHandler(async (req, res) => {
  const { enrollmentId, sessionType, page, limit } = req.query;

  const result = await getAvailableTrainingSessions({
    enrollmentId,
    sessionType,
    page,
    limit,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Available training sessions fetched successfully",
    count: result.records.length,
    ...result,
  });
});

// ================= 24. MY TRAINING SESSIONS =================

export const getMySessionRecords = asyncHandler(async (req, res) => {
  const { sessionType, status, page, limit } = req.query;

  const result = await getMyTrainingSessions({
    sessionType,
    status,
    page,
    limit,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Your training sessions fetched successfully",
    count: result.records.length,
    ...result,
  });
});

// ================= 25. SESSION PARTICIPANTS =================

export const getTrainingParticipants = asyncHandler(async (req, res) => {
  const result = await getSessionParticipants({
    sessionId: req.params.sessionId,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Session participants fetched successfully",
    ...result,
  });
});

// ====================================================
//                  SESSION EXECUTION
// ====================================================

// ================= 26. START SESSION =================

export const startSession = asyncHandler(async (req, res) => {
  const session = await startTrainingSession({
    sessionId: req.params.sessionId,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Training session started successfully",
    session,
  });
});

// ================= 27. MARK ATTENDANCE =================

export const markSessionAttendance = asyncHandler(async (req, res) => {
  const { attendanceStatus, checkInAt, checkOutAt, remarks } = req.body ?? {};

  const session = await markTrainingAttendance({
    sessionId: req.params.sessionId,
    learnerId: req.params.learnerId,
    attendanceStatus,
    checkInAt,
    checkOutAt,
    remarks,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Learner attendance recorded successfully",
    session,
  });
});

// ================= 28. GET ATTENDANCE =================

export const getSessionAttendance = asyncHandler(async (req, res) => {
  const result = await getTrainingAttendance({
    sessionId: req.params.sessionId,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Session attendance fetched successfully",
    ...result,
  });
});

// ================= 29. SIMULATOR ASSESSMENT =================

export const saveSimulatorAssessment = asyncHandler(async (req, res) => {
  const session = await recordSimulatorAssessment({
    sessionId: req.params.sessionId,
    learnerId: req.params.learnerId,
    data: req.body ?? {},
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Simulator assessment recorded successfully",
    session,
  });
});

// ================= 30. THEORY ASSESSMENT =================

export const saveTheoryAssessment = asyncHandler(async (req, res) => {
  const { totalMarks, obtainedMarks, passingPercentage, remarks } =
    req.body ?? {};

  const session = await recordTheoryAssessment({
    sessionId: req.params.sessionId,
    learnerId: req.params.learnerId,
    totalMarks,
    obtainedMarks,
    passingPercentage,
    remarks,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Theory assessment recorded successfully",
    session,
  });
});

// ================= 31. COMPLETE SESSION =================

export const completeSession = asyncHandler(async (req, res) => {
  const { instructorRemarks } = req.body ?? {};

  const session = await completeTrainingSession({
    sessionId: req.params.sessionId,
    instructorRemarks,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Training session completed successfully",
    session,
  });
});

// ================= 32. GET ASSESSMENTS =================

export const getTrainingAssessments = asyncHandler(async (req, res) => {
  const result = await getSessionAssessments({
    sessionId: req.params.sessionId,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Training assessments fetched successfully",
    ...result,
  });
});

// ====================================================
//                  STATISTICS & ANALYTICS
// ====================================================

// ================= 33. SIMULATOR STATISTICS =================

export const getSimulatorStatistics = asyncHandler(async (req, res) => {
  const stats = await getSimulatorStats({
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Simulator statistics fetched successfully",
    stats,
  });
});

// ================= 34. TRAINING STATISTICS =================

export const getTrainingStatistics = asyncHandler(async (req, res) => {
  const { from, to } = req.query;

  const stats = await getTrainingSessionStats({
    from,
    to,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Training statistics fetched successfully",
    stats,
  });
});

// ================= 35. LEARNER DASHBOARD =================

export const getMyTrainingOverview = asyncHandler(async (req, res) => {
  const dashboard = await getMyTrainingDashboard({
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Training dashboard fetched successfully",
    dashboard,
  });
});
