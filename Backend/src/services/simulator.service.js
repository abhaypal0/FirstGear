import mongoose from "mongoose";

import simulatorModel, {
  SIMULATOR_TYPES,
  SIMULATOR_STATUSES,
  SIMULATOR_TRANSMISSIONS,
} from "../models/simulator.model.js";

import trainingSessionModel, {
  TRAINING_SESSION_TYPES,
  TRAINING_SESSION_MODES,
  TRAINING_SESSION_STATUSES,
  ATTENDANCE_STATUSES,
  THEORY_TOPICS,
  SIMULATOR_SCENARIOS,
} from "../models/trainingSession.model.js";

import instructorModel from "../models/instructor.model.js";
import enrollmentModel from "../models/enrollment.model.js";
import lessonModel from "../models/lesson.model.js";

import { fail } from "../utils/slot.utils.js";

// ================= CONSTANTS =================

const STAFF_ROLES = ["owner", "admin"];

const ACTIVE_SESSION_STATUSES = ["scheduled", "in_progress"];

const ACTIVE_LESSON_STATUSES = ["scheduled", "confirmed", "in_progress"];

const ACTIVE_ENROLLMENT_STATUSES = ["active"];

// Existing model field mappings

const FIELDS = {
  instructorUser: "user",

  enrollmentLearner: "learner",
  enrollmentCourse: "course",
  enrollmentStatus: "status",
  enrollmentVehicleType: "vehicleType",

  lessonInstructor: "instructor",
  lessonLearner: "learner",
  lessonStart: "startTime",
  lessonEnd: "endTime",
  lessonStatus: "status",
};

// ================= COMMON HELPERS =================

const isStaff = (user) => {
  return STAFF_ROLES.includes(user?.role);
};

const requireStaff = (user) => {
  if (!isStaff(user)) {
    fail(403, "Staff access required");
  }
};

const requireUser = (user) => {
  if (!user?.id) {
    fail(401, "Authentication required");
  }
};

const validateId = (id, field = "ID") => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    fail(400, `Invalid ${field}`);
  }
};

const sameId = (first, second) => {
  return String(first?._id ?? first) === String(second?._id ?? second);
};

const requiredText = (value, field, maxLength = 500) => {
  if (typeof value !== "string" || !value.trim()) {
    fail(400, `${field} is required`);
  }

  const text = value.trim();

  if (text.length > maxLength) {
    fail(400, `${field} cannot exceed ${maxLength} characters`);
  }

  return text;
};

const parseDate = (value, field) => {
  if (!value) {
    fail(400, `${field} is required`);
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    fail(400, `Invalid ${field}`);
  }

  return date;
};

const validateInteger = (value, field, min, max = Number.MAX_SAFE_INTEGER) => {
  const number = Number(value);

  if (
    value === null ||
    value === "" ||
    !Number.isSafeInteger(number) ||
    number < min ||
    number > max
  ) {
    fail(400, `${field} must be an integer between ${min} and ${max}`);
  }

  return number;
};

const validateEnum = (value, allowedValues, field) => {
  if (!allowedValues.includes(value)) {
    fail(400, `Invalid ${field}`);
  }

  return value;
};

const pickFields = (data, fields) => {
  const result = {};

  for (const field of fields) {
    if (data?.[field] !== undefined) {
      result[field] = data[field];
    }
  }

  return result;
};

const getPagination = (page = 1, limit = 20) => {
  const currentPage = validateInteger(page, "Page", 1);

  const pageSize = validateInteger(limit, "Limit", 1, 100);

  return {
    page: currentPage,
    limit: pageSize,
    skip: (currentPage - 1) * pageSize,
  };
};

const paginate = async (
  model,
  filter,
  page,
  limit,
  sort = { createdAt: -1 },
) => {
  const pagination = getPagination(page, limit);

  const [records, total] = await Promise.all([
    model.find(filter).sort(sort).skip(pagination.skip).limit(pagination.limit),

    model.countDocuments(filter),
  ]);

  return {
    records,

    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total,
      totalPages: Math.ceil(total / pagination.limit),
    },
  };
};

const saveDocument = async (document) => {
  try {
    return await document.save();
  } catch (error) {
    if (error.code === 11000) {
      fail(409, "Duplicate record already exists");
    }

    if (error.name === "VersionError") {
      fail(409, "Record was modified by another request. Please retry");
    }

    throw error;
  }
};

// ================= DATABASE HELPERS =================

const findSimulator = async (simulatorId) => {
  validateId(simulatorId, "simulator ID");

  const simulator = await simulatorModel.findById(simulatorId);

  if (!simulator) {
    fail(404, "Simulator not found");
  }

  return simulator;
};

const findSession = async (sessionId) => {
  validateId(sessionId, "session ID");

  const session = await trainingSessionModel.findById(sessionId);

  if (!session) {
    fail(404, "Training session not found");
  }

  return session;
};

const findInstructor = async (instructorId) => {
  validateId(instructorId, "instructor ID");

  const instructor = await instructorModel.findById(instructorId);

  if (!instructor) {
    fail(404, "Instructor not found");
  }

  if (instructor.isActive === false || instructor.status === "inactive") {
    fail(409, "Instructor is inactive");
  }

  return instructor;
};

const findInstructorByUser = async (userId) => {
  validateId(userId, "user ID");

  const instructor = await instructorModel.findOne({
    [FIELDS.instructorUser]: userId,
  });

  if (!instructor) {
    fail(404, "Instructor profile not found");
  }

  return instructor;
};

const findEnrollment = async (enrollmentId) => {
  validateId(enrollmentId, "enrollment ID");

  const enrollment = await enrollmentModel.findById(enrollmentId);

  if (!enrollment) {
    fail(404, "Enrollment not found");
  }

  return enrollment;
};

// ================= AUTHORIZATION HELPERS =================

const requireSessionManager = async (session, user) => {
  requireUser(user);

  if (isStaff(user)) {
    return;
  }

  if (user.role !== "instructor") {
    fail(403, "Session management access denied");
  }

  const instructor = await findInstructorByUser(user.id);

  if (!sameId(instructor._id, session.instructor)) {
    fail(403, "You are not assigned to this training session");
  }
};

const requireSessionAccess = async (session, user) => {
  requireUser(user);

  if (isStaff(user)) {
    return;
  }

  if (user.role === "instructor") {
    await requireSessionManager(session, user);
    return;
  }

  if (user.role === "learner") {
    const hasBooking = session.participants.some((participant) =>
      sameId(participant.learner, user.id),
    );

    if (!hasBooking) {
      fail(403, "Session access denied");
    }

    return;
  }

  fail(403, "Session access denied");
};

// Learners must not see other learners' personal records

const serializeSession = (session, user) => {
  const result = session.toObject({
    virtuals: true,
  });

  if (user.role === "learner") {
    result.participants = result.participants.filter((participant) =>
      sameId(participant.learner, user.id),
    );

    delete result.instructorRemarks;
    delete result.remarks;
    delete result.statusHistory;
    delete result.rescheduleHistory;
    delete result.createdBy;
    delete result.lastUpdatedBy;
    delete result.startedBy;
    delete result.completedBy;
  }

  return result;
};

// ================= STATUS HELPERS =================

const changeSimulatorStatus = (simulator, newStatus, reason, user) => {
  const previousStatus = simulator.status;

  simulator.status = newStatus;
  simulator.statusReason = reason || "";
  simulator.lastUpdatedBy = user.id;

  if (previousStatus !== newStatus) {
    simulator.statusHistory.push({
      previousStatus,
      newStatus,
      reason: reason || "",
      changedBy: user.id,
      changedAt: new Date(),
    });
  }
};

const changeSessionStatus = (session, newStatus, reason, user) => {
  const previousStatus = session.status;

  session.status = newStatus;
  session.lastUpdatedBy = user.id;

  if (previousStatus !== newStatus) {
    session.statusHistory.push({
      previousStatus,
      newStatus,
      reason: reason || "",
      changedBy: user.id,
      changedAt: new Date(),
    });
  }
};

const requireScheduledSession = (session) => {
  if (session.status !== "scheduled") {
    fail(409, "Only scheduled sessions can be modified");
  }
};

const findActiveParticipant = (session, learnerId) => {
  validateId(learnerId, "learner ID");

  const participant = session.participants.find(
    (item) =>
      sameId(item.learner, learnerId) && item.bookingStatus === "booked",
  );

  if (!participant) {
    fail(404, "Active learner booking not found");
  }

  return participant;
};

// ================= SCHEDULING HELPERS =================

const validateSessionTiming = (startTime, endTime) => {
  const start = parseDate(startTime, "Start time");

  const end = parseDate(endTime, "End time");

  if (start <= new Date()) {
    fail(400, "Session must be scheduled in the future");
  }

  const duration = (end.getTime() - start.getTime()) / 60000;

  if (!Number.isInteger(duration) || duration < 15 || duration > 180) {
    fail(400, "Session duration must be between 15 and 180 whole minutes");
  }

  return {
    startTime: start,
    endTime: end,
    durationMinutes: duration,
  };
};

const getTrainingOverlapFilter = ({
  startTime,
  endTime,
  bufferMinutes = 0,
  excludeSessionId,
}) => {
  const releaseTime = new Date(endTime.getTime() + bufferMinutes * 60000);

  const filter = {
    status: {
      $in: ACTIVE_SESSION_STATUSES,
    },

    startTime: {
      $lt: releaseTime,
    },

    $expr: {
      $gt: [
        {
          $add: [
            "$endTime",
            {
              $multiply: [
                {
                  $ifNull: ["$bufferMinutes", 0],
                },
                60000,
              ],
            },
          ],
        },
        startTime,
      ],
    },
  };

  if (excludeSessionId) {
    filter._id = {
      $ne: excludeSessionId,
    };
  }

  return filter;
};

const getLessonOverlapFilter = (startTime, endTime) => ({
  [FIELDS.lessonStatus]: {
    $in: ACTIVE_LESSON_STATUSES,
  },

  [FIELDS.lessonStart]: {
    $lt: endTime,
  },

  [FIELDS.lessonEnd]: {
    $gt: startTime,
  },
});

const checkResourceConflicts = async ({
  simulatorId,
  instructorId,
  location,
  roomNumber,
  startTime,
  endTime,
  bufferMinutes = 0,
  excludeSessionId,
}) => {
  const overlap = getTrainingOverlapFilter({
    startTime,
    endTime,
    bufferMinutes,
    excludeSessionId,
  });

  // Instructor training session conflict

  const instructorConflict = await trainingSessionModel.exists({
    ...overlap,
    instructor: instructorId,
  });

  if (instructorConflict) {
    fail(409, "Instructor already has a training session during this time");
  }

  // Instructor practical lesson conflict

  const practicalConflict = await lessonModel.exists({
    ...getLessonOverlapFilter(
      startTime,
      new Date(endTime.getTime() + bufferMinutes * 60000),
    ),

    [FIELDS.lessonInstructor]: instructorId,
  });

  if (practicalConflict) {
    fail(409, "Instructor already has a practical driving lesson");
  }

  // Simulator machine conflict

  if (simulatorId) {
    const simulatorConflict = await trainingSessionModel.exists({
      ...overlap,
      simulator: simulatorId,
    });

    if (simulatorConflict) {
      fail(409, "Simulator is already reserved during this time");
    }
  }

  // Classroom or training room conflict

  if (location && roomNumber) {
    const roomConflict = await trainingSessionModel.exists({
      ...overlap,
      location,
      roomNumber,
    });

    if (roomConflict) {
      fail(409, "Training room is already reserved");
    }
  }
};

const checkLearnerConflicts = async ({
  learnerId,
  startTime,
  endTime,
  excludeSessionId,
}) => {
  const trainingConflict = await trainingSessionModel.exists({
    ...getTrainingOverlapFilter({
      startTime,
      endTime,
      excludeSessionId,
    }),

    participants: {
      $elemMatch: {
        learner: learnerId,
        bookingStatus: "booked",
      },
    },
  });

  if (trainingConflict) {
    fail(409, "Learner already has a training session during this time");
  }

  const lessonConflict = await lessonModel.exists({
    ...getLessonOverlapFilter(startTime, endTime),

    [FIELDS.lessonLearner]: learnerId,
  });

  if (lessonConflict) {
    fail(409, "Learner already has a practical driving lesson");
  }
};

const verifySimulatorCompatibility = (simulator, vehicleType, scenarios) => {
  if (!simulator.isOperational) {
    fail(409, "Simulator is not operational");
  }

  if (
    simulator.simulatorType !== "multi_vehicle" &&
    simulator.simulatorType !== vehicleType
  ) {
    fail(400, "Simulator does not support this vehicle type");
  }

  for (const scenario of scenarios) {
    if (!simulator.supportedScenarios.includes(scenario)) {
      fail(400, `Simulator does not support scenario: ${scenario}`);
    }
  }
};

const verifyEnrollmentEligibility = (enrollment, session) => {
  if (
    !ACTIVE_ENROLLMENT_STATUSES.includes(
      enrollment.get(FIELDS.enrollmentStatus),
    )
  ) {
    fail(409, "Enrollment is not active");
  }

  const enrollmentCourse = enrollment.get(FIELDS.enrollmentCourse);

  if (session.course && !sameId(session.course, enrollmentCourse)) {
    fail(400, "Enrollment is not eligible for this course session");
  }

  const vehicleType = enrollment.get(FIELDS.enrollmentVehicleType);

  if (
    session.vehicleType !== "both" &&
    vehicleType &&
    vehicleType !== session.vehicleType
  ) {
    fail(400, "Enrollment vehicle type does not match session");
  }
};

const ensureNoActiveSimulatorSessions = async (simulatorId) => {
  const activeSession = await trainingSessionModel.exists({
    simulator: simulatorId,

    $or: [
      {
        status: "in_progress",
      },
      {
        status: "scheduled",
        endTime: {
          $gt: new Date(),
        },
      },
    ],
  });

  if (activeSession) {
    fail(
      409,
      "Simulator has active or upcoming sessions. Cancel or reschedule them first",
    );
  }
};

// ====================================================
//                  SIMULATOR MANAGEMENT
// ====================================================

// ================= 1. GET MODULE OPTIONS =================

export const getSimulatorOptions = async ({ user }) => {
  requireUser(user);

  return {
    simulatorTypes: SIMULATOR_TYPES,
    simulatorStatuses: SIMULATOR_STATUSES,
    transmissions: SIMULATOR_TRANSMISSIONS,
    sessionTypes: TRAINING_SESSION_TYPES,
    sessionModes: TRAINING_SESSION_MODES,
    sessionStatuses: TRAINING_SESSION_STATUSES,
    attendanceStatuses: ATTENDANCE_STATUSES,
    simulatorScenarios: SIMULATOR_SCENARIOS,
    theoryTopics: THEORY_TOPICS,
    timezone: "Asia/Kolkata",
    currency: "INR",
    amountUnit: "paise",
  };
};

// ================= 2. REGISTER SIMULATOR =================

export const createSimulator = async ({ data, user }) => {
  requireStaff(user);

  const allowedFields = [
    "name",
    "simulatorCode",
    "simulatorType",
    "manufacturer",
    "modelName",
    "serialNumber",
    "description",
    "location",
    "roomNumber",
    "specifications",
    "supportedScenarios",
    "defaultSessionDurationMinutes",
    "bufferMinutes",
    "purchaseDate",
    "installationDate",
    "purchaseCostPaise",
    "warrantyExpiryDate",
    "nextMaintenanceDate",
    "remarks",
  ];

  const simulator = new simulatorModel({
    ...pickFields(data, allowedFields),

    status: "available",
    isActive: true,
    createdBy: user.id,
    lastUpdatedBy: user.id,

    statusHistory: [
      {
        previousStatus: null,
        newStatus: "available",
        reason: "Simulator registered",
        changedBy: user.id,
      },
    ],
  });

  return saveDocument(simulator);
};

// ================= 3. GET ALL SIMULATORS =================

export const getAllSimulators = async ({
  simulatorType,
  status,
  location,
  page = 1,
  limit = 20,
  user,
}) => {
  requireStaff(user);

  const filter = {};

  if (simulatorType) {
    filter.simulatorType = validateEnum(
      simulatorType,
      SIMULATOR_TYPES,
      "simulator type",
    );
  }

  if (status) {
    filter.status = validateEnum(
      status,
      SIMULATOR_STATUSES,
      "simulator status",
    );
  }

  if (location) {
    filter.location = requiredText(location, "Location", 200);
  }

  return paginate(simulatorModel, filter, page, limit);
};

// ================= 4. GET SIMULATOR DETAILS =================

export const getSimulatorById = async ({ simulatorId, user }) => {
  requireStaff(user);

  return findSimulator(simulatorId);
};

// ================= 5. UPDATE SIMULATOR =================

export const updateSimulator = async ({ simulatorId, data, user }) => {
  requireStaff(user);

  const simulator = await findSimulator(simulatorId);

  if (simulator.status === "retired") {
    fail(409, "Retired simulator cannot be modified");
  }

  const allowedFields = [
    "name",
    "simulatorType",
    "manufacturer",
    "modelName",
    "serialNumber",
    "description",
    "location",
    "roomNumber",
    "specifications",
    "supportedScenarios",
    "defaultSessionDurationMinutes",
    "bufferMinutes",
    "purchaseDate",
    "installationDate",
    "purchaseCostPaise",
    "warrantyExpiryDate",
    "nextMaintenanceDate",
    "remarks",
  ];

  const updates = pickFields(data, allowedFields);

  const resourceFields = [
    "simulatorType",
    "location",
    "roomNumber",
    "supportedScenarios",
    "bufferMinutes",
  ];

  if (resourceFields.some((field) => field in updates)) {
    await ensureNoActiveSimulatorSessions(simulatorId);
  }

  simulator.set(updates);

  simulator.lastUpdatedBy = user.id;

  return saveDocument(simulator);
};

// ================= 6. UPDATE SIMULATOR STATUS =================

export const updateSimulatorStatus = async ({
  simulatorId,
  status,
  reason,
  user,
}) => {
  requireStaff(user);

  const simulator = await findSimulator(simulatorId);

  validateEnum(
    status,
    ["available", "maintenance", "out_of_service"],
    "simulator status",
  );

  if (simulator.status === "retired") {
    fail(409, "Retired simulator cannot be reactivated");
  }

  if (simulator.status === status) {
    fail(409, "Simulator already has this status");
  }

  const statusReason = requiredText(reason, "Status change reason");

  if (status !== "available") {
    await ensureNoActiveSimulatorSessions(simulatorId);
  }

  if (
    simulator.maintenanceHistory.some(
      (record) => record.status === "in_progress",
    ) &&
    status !== "maintenance"
  ) {
    fail(409, "Active maintenance must be completed first");
  }

  changeSimulatorStatus(simulator, status, statusReason, user);

  return saveDocument(simulator);
};

// ================= 7. RETIRE SIMULATOR =================

export const retireSimulator = async ({ simulatorId, reason, user }) => {
  requireStaff(user);

  const simulator = await findSimulator(simulatorId);

  if (simulator.status === "retired") {
    fail(409, "Simulator is already retired");
  }

  await ensureNoActiveSimulatorSessions(simulatorId);

  if (
    simulator.maintenanceHistory.some((record) =>
      ["scheduled", "in_progress"].includes(record.status),
    )
  ) {
    fail(409, "Resolve pending maintenance before retirement");
  }

  changeSimulatorStatus(
    simulator,
    "retired",
    requiredText(reason, "Retirement reason"),
    user,
  );

  simulator.isActive = false;
  simulator.retiredAt = new Date();
  simulator.retiredBy = user.id;

  return saveDocument(simulator);
};

// ================= 8. GET AVAILABLE SIMULATORS =================

export const getAvailableSimulators = async ({
  simulatorType,
  startTime,
  endTime,
  user,
}) => {
  requireStaff(user);

  const timing = validateSessionTiming(startTime, endTime);

  const filter = {
    status: "available",
    isActive: true,
  };

  if (simulatorType) {
    validateEnum(simulatorType, SIMULATOR_TYPES, "simulator type");

    filter.simulatorType = {
      $in: [simulatorType, "multi_vehicle"],
    };
  }

  const simulators = await simulatorModel.find(filter);

  const available = [];

  for (const simulator of simulators) {
    const conflict = await trainingSessionModel.exists({
      ...getTrainingOverlapFilter({
        ...timing,
        bufferMinutes: simulator.bufferMinutes,
      }),

      simulator: simulator._id,
    });

    if (!conflict) {
      available.push(simulator);
    }
  }

  return available;
};

// ====================================================
//                  MAINTENANCE MANAGEMENT
// ====================================================

// ================= 9. SCHEDULE MAINTENANCE =================

export const scheduleMaintenance = async ({ simulatorId, data, user }) => {
  requireStaff(user);

  const simulator = await findSimulator(simulatorId);

  if (simulator.status === "retired") {
    fail(409, "Simulator is retired");
  }

  const scheduledAt = parseDate(data.scheduledAt, "Maintenance date");

  if (scheduledAt <= new Date()) {
    fail(400, "Maintenance date must be in the future");
  }

  simulator.maintenanceHistory.push({
    type: data.type,

    description: requiredText(
      data.description,
      "Maintenance description",
      1000,
    ),

    scheduledAt,

    technicianName: data.technicianName || "",

    remarks: data.remarks || "",

    status: "scheduled",
    recordedBy: user.id,
  });

  simulator.lastUpdatedBy = user.id;

  return saveDocument(simulator);
};

// ================= 10. START MAINTENANCE =================

export const startMaintenance = async ({
  simulatorId,
  maintenanceId,
  user,
}) => {
  requireStaff(user);

  validateId(maintenanceId, "maintenance ID");

  const simulator = await findSimulator(simulatorId);

  if (simulator.status === "retired") {
    fail(409, "Simulator is retired");
  }

  const maintenance = simulator.maintenanceHistory.id(maintenanceId);

  if (!maintenance) {
    fail(404, "Maintenance record not found");
  }

  if (maintenance.status !== "scheduled") {
    fail(409, "Maintenance is not scheduled");
  }

  if (
    simulator.maintenanceHistory.some(
      (record) => record.status === "in_progress",
    )
  ) {
    fail(409, "Another maintenance is already active");
  }

  await ensureNoActiveSimulatorSessions(simulatorId);

  maintenance.status = "in_progress";
  maintenance.startedAt = new Date();

  changeSimulatorStatus(
    simulator,
    "maintenance",
    maintenance.description,
    user,
  );

  return saveDocument(simulator);
};

// ================= 11. COMPLETE MAINTENANCE =================

export const completeMaintenance = async ({
  simulatorId,
  maintenanceId,
  costPaise = 0,
  nextMaintenanceDate,
  remarks,
  operational = true,
  user,
}) => {
  requireStaff(user);

  validateId(maintenanceId, "maintenance ID");

  const simulator = await findSimulator(simulatorId);

  const maintenance = simulator.maintenanceHistory.id(maintenanceId);

  if (!maintenance) {
    fail(404, "Maintenance record not found");
  }

  if (maintenance.status !== "in_progress") {
    fail(409, "Maintenance is not in progress");
  }

  if (typeof operational !== "boolean") {
    fail(400, "Operational must be a boolean");
  }

  maintenance.status = "completed";

  maintenance.costPaise = validateInteger(costPaise, "Maintenance cost", 0);

  maintenance.completedAt = new Date();
  maintenance.completedBy = user.id;

  if (remarks !== undefined) {
    maintenance.remarks = remarks;
  }

  simulator.lastMaintenanceDate = maintenance.completedAt;

  simulator.nextMaintenanceDate = nextMaintenanceDate
    ? parseDate(nextMaintenanceDate, "Next maintenance date")
    : null;

  changeSimulatorStatus(
    simulator,
    operational ? "available" : "out_of_service",
    operational ? "Maintenance completed" : "Simulator requires further repair",
    user,
  );

  return saveDocument(simulator);
};

// ================= 12. CANCEL MAINTENANCE =================

export const cancelMaintenance = async ({
  simulatorId,
  maintenanceId,
  reason,
  user,
}) => {
  requireStaff(user);

  validateId(maintenanceId, "maintenance ID");

  const simulator = await findSimulator(simulatorId);

  const maintenance = simulator.maintenanceHistory.id(maintenanceId);

  if (!maintenance) {
    fail(404, "Maintenance record not found");
  }

  if (!["scheduled", "in_progress"].includes(maintenance.status)) {
    fail(409, "Maintenance cannot be cancelled");
  }

  const wasInProgress = maintenance.status === "in_progress";

  maintenance.status = "cancelled";

  maintenance.cancellationReason = requiredText(reason, "Cancellation reason");

  simulator.lastUpdatedBy = user.id;

  if (wasInProgress) {
    changeSimulatorStatus(
      simulator,
      "out_of_service",
      "Maintenance cancelled; inspection required",
      user,
    );
  }

  return saveDocument(simulator);
};

// ================= 13. GET MAINTENANCE HISTORY =================

export const getMaintenanceHistory = async ({ simulatorId, user }) => {
  requireStaff(user);

  const simulator = await findSimulator(simulatorId);

  return {
    simulatorId: simulator._id,
    simulatorCode: simulator.simulatorCode,

    lastMaintenanceDate: simulator.lastMaintenanceDate,

    nextMaintenanceDate: simulator.nextMaintenanceDate,

    totalMaintenanceCount: simulator.totalMaintenanceCount,

    totalMaintenanceCostPaise: simulator.totalMaintenanceCostPaise,

    maintenanceHistory: simulator.maintenanceHistory,
  };
};

// ================= 14. GET MAINTENANCE DUE =================

export const getMaintenanceDue = async ({ days = 7, user }) => {
  requireStaff(user);

  const numberOfDays = validateInteger(days, "Days", 0, 365);

  const until = new Date(Date.now() + numberOfDays * 86400000);

  return simulatorModel
    .find({
      isActive: true,

      status: {
        $ne: "retired",
      },

      nextMaintenanceDate: {
        $ne: null,
        $lte: until,
      },
    })
    .sort({
      nextMaintenanceDate: 1,
    });
};

// ====================================================
//                  TRAINING SESSION MANAGEMENT
// ====================================================

// ================= 15. CREATE TRAINING SESSION =================

export const createTrainingSession = async ({ data, user }) => {
  requireStaff(user);

  validateEnum(data.sessionType, TRAINING_SESSION_TYPES, "session type");

  await findInstructor(data.instructor);

  const timing = validateSessionTiming(data.startTime, data.endTime);

  const allowedFields = [
    "title",
    "description",
    "sessionType",
    "sessionMode",
    "vehicleType",
    "simulator",
    "instructor",
    "course",
    "location",
    "roomNumber",
    "simulatorScenarios",
    "theoryTopics",
    "learningObjectives",
    "difficultyLevel",
    "bookingDeadline",
    "capacity",
    "allowLearnerBooking",
    "remarks",
  ];

  const sessionData = pickFields(data, allowedFields);

  let bufferMinutes = validateInteger(
    data.bufferMinutes ?? 0,
    "Buffer minutes",
    0,
    60,
  );

  if (data.sessionType === "simulator") {
    const simulator = await findSimulator(data.simulator);

    verifySimulatorCompatibility(
      simulator,
      data.vehicleType,
      data.simulatorScenarios || [],
    );

    sessionData.location = simulator.location;

    sessionData.roomNumber = simulator.roomNumber;

    bufferMinutes = simulator.bufferMinutes;
  }

  const session = new trainingSessionModel({
    ...sessionData,
    ...timing,
    bufferMinutes,

    status: "scheduled",
    participants: [],
    createdBy: user.id,
    lastUpdatedBy: user.id,

    statusHistory: [
      {
        previousStatus: null,
        newStatus: "scheduled",
        reason: "Training session created",
        changedBy: user.id,
      },
    ],
  });

  await session.validate();

  await checkResourceConflicts({
    simulatorId: session.simulator,
    instructorId: session.instructor,
    location: session.location,
    roomNumber: session.roomNumber,
    startTime: session.startTime,
    endTime: session.endTime,
    bufferMinutes: session.bufferMinutes,
  });

  return saveDocument(session);
};

// ================= 16. GET ALL TRAINING SESSIONS =================

export const getAllTrainingSessions = async ({
  sessionType,
  status,
  instructorId,
  simulatorId,
  from,
  to,
  page = 1,
  limit = 20,
  user,
}) => {
  requireUser(user);

  const filter = {};

  if (user.role === "instructor") {
    const instructor = await findInstructorByUser(user.id);

    filter.instructor = instructor._id;
  } else {
    requireStaff(user);

    if (instructorId) {
      validateId(instructorId, "instructor ID");
      filter.instructor = instructorId;
    }
  }

  if (sessionType) {
    filter.sessionType = validateEnum(
      sessionType,
      TRAINING_SESSION_TYPES,
      "session type",
    );
  }

  if (status) {
    filter.status = validateEnum(
      status,
      TRAINING_SESSION_STATUSES,
      "session status",
    );
  }

  if (simulatorId) {
    validateId(simulatorId, "simulator ID");
    filter.simulator = simulatorId;
  }

  if (from || to) {
    filter.startTime = {};

    if (from) {
      filter.startTime.$gte = parseDate(from, "From date");
    }

    if (to) {
      filter.startTime.$lt = parseDate(to, "To date");
    }
  }

  return paginate(trainingSessionModel, filter, page, limit, { startTime: -1 });
};

// ================= 17. GET SESSION DETAILS =================

export const getTrainingSessionById = async ({ sessionId, user }) => {
  const session = await findSession(sessionId);

  await requireSessionAccess(session, user);

  return serializeSession(session, user);
};

// ================= 18. UPDATE SESSION DETAILS =================

export const updateTrainingSession = async ({ sessionId, data, user }) => {
  requireStaff(user);

  const session = await findSession(sessionId);

  requireScheduledSession(session);

  const allowedFields = [
    "title",
    "description",
    "sessionMode",
    "capacity",
    "allowLearnerBooking",
    "bookingDeadline",
    "learningObjectives",
    "difficultyLevel",
    "simulatorScenarios",
    "theoryTopics",
    "remarks",
  ];

  session.set(pickFields(data, allowedFields));

  if (session.sessionType === "simulator") {
    const simulator = await findSimulator(session.simulator);

    verifySimulatorCompatibility(
      simulator,
      session.vehicleType,
      session.simulatorScenarios,
    );
  }

  session.lastUpdatedBy = user.id;

  return saveDocument(session);
};

// ================= 19. RESCHEDULE TRAINING SESSION =================

export const rescheduleTrainingSession = async ({
  sessionId,
  startTime,
  endTime,
  reason,
  user,
}) => {
  requireStaff(user);

  const session = await findSession(sessionId);

  requireScheduledSession(session);

  const timing = validateSessionTiming(startTime, endTime);

  const rescheduleReason = requiredText(reason, "Reschedule reason");

  if (session.simulator) {
    const simulator = await findSimulator(session.simulator);

    verifySimulatorCompatibility(
      simulator,
      session.vehicleType,
      session.simulatorScenarios,
    );
  }

  await checkResourceConflicts({
    simulatorId: session.simulator,
    instructorId: session.instructor,
    location: session.location,
    roomNumber: session.roomNumber,
    ...timing,
    bufferMinutes: session.bufferMinutes,
    excludeSessionId: session._id,
  });

  for (const participant of session.participants) {
    if (participant.bookingStatus === "booked") {
      await checkLearnerConflicts({
        learnerId: participant.learner,
        ...timing,
        excludeSessionId: session._id,
      });
    }
  }

  session.rescheduleHistory.push({
    previousStartTime: session.startTime,
    previousEndTime: session.endTime,

    newStartTime: timing.startTime,
    newEndTime: timing.endTime,

    reason: rescheduleReason,
    rescheduledBy: user.id,
    rescheduledAt: new Date(),
  });

  if (session.bookingDeadline) {
    const deadlineOffset =
      session.startTime.getTime() - session.bookingDeadline.getTime();

    session.bookingDeadline = new Date(
      timing.startTime.getTime() - deadlineOffset,
    );
  }

  session.startTime = timing.startTime;
  session.endTime = timing.endTime;
  session.durationMinutes = timing.durationMinutes;

  session.lastUpdatedBy = user.id;

  return saveDocument(session);
};

// ================= 20. CANCEL TRAINING SESSION =================

export const cancelTrainingSession = async ({ sessionId, reason, user }) => {
  requireStaff(user);

  const session = await findSession(sessionId);

  requireScheduledSession(session);

  const cancellationReason = requiredText(reason, "Cancellation reason");

  const now = new Date();

  session.cancellation = {
    reason: cancellationReason,
    cancelledBy: user.id,
    cancelledAt: now,
  };

  for (const participant of session.participants) {
    if (participant.bookingStatus === "booked") {
      participant.bookingStatus = "cancelled";
      participant.cancelledAt = now;
      participant.cancelledBy = user.id;

      participant.cancellationReason = cancellationReason;
    }
  }

  changeSessionStatus(session, "cancelled", cancellationReason, user);

  return saveDocument(session);
};

// ====================================================
//                  LEARNER BOOKINGS
// ====================================================

// ================= 21. BOOK TRAINING SESSION =================

export const bookTrainingSession = async ({
  sessionId,
  enrollmentId,
  user,
}) => {
  requireUser(user);

  if (!isStaff(user) && user.role !== "learner") {
    fail(403, "Booking access denied");
  }

  const session = await findSession(sessionId);

  requireScheduledSession(session);

  if (session.startTime <= new Date()) {
    fail(409, "Session booking has closed");
  }

  if (session.bookingDeadline && session.bookingDeadline <= new Date()) {
    fail(409, "Booking deadline has passed");
  }

  if (user.role === "learner" && !session.allowLearnerBooking) {
    fail(403, "Learner self-booking is disabled");
  }

  if (session.isFull) {
    fail(409, "Training session is full");
  }

  const enrollment = await findEnrollment(enrollmentId);

  const learnerId = enrollment.get(FIELDS.enrollmentLearner);

  validateId(learnerId, "enrollment learner ID");

  if (user.role === "learner" && !sameId(learnerId, user.id)) {
    fail(403, "Enrollment access denied");
  }

  verifyEnrollmentEligibility(enrollment, session);

  const existingBooking = session.participants.some(
    (participant) =>
      sameId(participant.learner, learnerId) &&
      participant.bookingStatus === "booked",
  );

  if (existingBooking) {
    fail(409, "Learner already booked this session");
  }

  if (session.simulator) {
    const simulator = await findSimulator(session.simulator);

    verifySimulatorCompatibility(
      simulator,
      session.vehicleType,
      session.simulatorScenarios,
    );
  }

  await checkLearnerConflicts({
    learnerId,
    startTime: session.startTime,
    endTime: session.endTime,
    excludeSessionId: session._id,
  });

  session.participants.push({
    learner: learnerId,
    enrollment: enrollment._id,
    bookingStatus: "booked",
    attendanceStatus: "pending",
    bookedBy: user.id,
    bookedAt: new Date(),
  });

  session.lastUpdatedBy = user.id;

  await saveDocument(session);

  return serializeSession(session, user);
};

// ================= 22. CANCEL LEARNER BOOKING =================

export const cancelTrainingBooking = async ({
  sessionId,
  learnerId,
  reason,
  user,
}) => {
  requireUser(user);

  if (!isStaff(user) && user.role !== "learner") {
    fail(403, "Booking cancellation access denied");
  }

  const session = await findSession(sessionId);

  requireScheduledSession(session);

  if (session.startTime <= new Date()) {
    fail(409, "Booking cancellation period has ended");
  }

  const targetLearnerId = user.role === "learner" ? user.id : learnerId;

  const participant = findActiveParticipant(session, targetLearnerId);

  participant.bookingStatus = "cancelled";
  participant.cancelledAt = new Date();
  participant.cancelledBy = user.id;

  participant.cancellationReason = requiredText(reason, "Cancellation reason");

  session.lastUpdatedBy = user.id;

  await saveDocument(session);

  return serializeSession(session, user);
};

// ================= 23. GET AVAILABLE TRAINING SESSIONS =================

export const getAvailableTrainingSessions = async ({
  enrollmentId,
  sessionType,
  page = 1,
  limit = 20,
  user,
}) => {
  requireUser(user);

  if (user.role !== "learner") {
    fail(403, "Learner access required");
  }

  const enrollment = await findEnrollment(enrollmentId);

  if (!sameId(enrollment.get(FIELDS.enrollmentLearner), user.id)) {
    fail(403, "Enrollment access denied");
  }

  if (
    !ACTIVE_ENROLLMENT_STATUSES.includes(
      enrollment.get(FIELDS.enrollmentStatus),
    )
  ) {
    fail(409, "Enrollment is not active");
  }

  const now = new Date();

  const filter = {
    status: "scheduled",

    startTime: {
      $gt: now,
    },

    allowLearnerBooking: true,

    $and: [
      {
        $or: [
          { bookingDeadline: null },
          {
            bookingDeadline: {
              $gt: now,
            },
          },
        ],
      },

      {
        $or: [
          { course: null },
          {
            course: enrollment.get(FIELDS.enrollmentCourse),
          },
        ],
      },
    ],

    participants: {
      $not: {
        $elemMatch: {
          learner: user.id,
          bookingStatus: "booked",
        },
      },
    },

    $expr: {
      $lt: [
        {
          $size: {
            $filter: {
              input: "$participants",
              as: "participant",

              cond: {
                $eq: ["$$participant.bookingStatus", "booked"],
              },
            },
          },
        },

        "$capacity",
      ],
    },
  };

  const vehicleType = enrollment.get(FIELDS.enrollmentVehicleType);

  if (vehicleType) {
    filter.vehicleType = {
      $in: [vehicleType, "both"],
    };
  }

  if (sessionType) {
    filter.sessionType = validateEnum(
      sessionType,
      TRAINING_SESSION_TYPES,
      "session type",
    );
  }

  const result = await paginate(trainingSessionModel, filter, page, limit, {
    startTime: 1,
  });

  result.records = result.records.map((session) => ({
    _id: session._id,
    title: session.title,
    description: session.description,
    sessionType: session.sessionType,
    sessionMode: session.sessionMode,
    vehicleType: session.vehicleType,
    location: session.location,
    roomNumber: session.roomNumber,
    startTime: session.startTime,
    endTime: session.endTime,
    durationMinutes: session.durationMinutes,
    capacity: session.capacity,
    bookedCount: session.bookedCount,
    availableSeats: session.availableSeats,
    theoryTopics: session.theoryTopics,
    simulatorScenarios: session.simulatorScenarios,
  }));

  return result;
};

// ================= 24. GET MY TRAINING SESSIONS =================

export const getMyTrainingSessions = async ({
  sessionType,
  status,
  page = 1,
  limit = 20,
  user,
}) => {
  requireUser(user);

  if (user.role !== "learner") {
    fail(403, "Learner access required");
  }

  const filter = {
    "participants.learner": user.id,
  };

  if (sessionType) {
    filter.sessionType = validateEnum(
      sessionType,
      TRAINING_SESSION_TYPES,
      "session type",
    );
  }

  if (status) {
    filter.status = validateEnum(
      status,
      TRAINING_SESSION_STATUSES,
      "session status",
    );
  }

  const result = await paginate(trainingSessionModel, filter, page, limit, {
    startTime: -1,
  });

  result.records = result.records.map((session) =>
    serializeSession(session, user),
  );

  return result;
};

// ================= 25. GET SESSION PARTICIPANTS =================

export const getSessionParticipants = async ({ sessionId, user }) => {
  const session = await findSession(sessionId);

  await requireSessionManager(session, user);

  return {
    sessionId: session._id,
    capacity: session.capacity,
    bookedCount: session.bookedCount,
    availableSeats: session.availableSeats,
    participants: session.participants,
  };
};

// ====================================================
//                  SESSION EXECUTION
// ====================================================

// ================= 26. START TRAINING SESSION =================

export const startTrainingSession = async ({ sessionId, user }) => {
  const session = await findSession(sessionId);

  await requireSessionManager(session, user);

  requireScheduledSession(session);

  const now = new Date();

  if (now < session.startTime) {
    fail(409, "Session start time has not arrived");
  }

  if (now >= session.endTime) {
    fail(409, "Scheduled session time has expired");
  }

  if (session.bookedCount === 0) {
    fail(409, "Session has no active learners");
  }

  if (session.simulator) {
    const simulator = await findSimulator(session.simulator);

    verifySimulatorCompatibility(
      simulator,
      session.vehicleType,
      session.simulatorScenarios,
    );
  }

  session.actualStartTime = now;
  session.startedBy = user.id;

  changeSessionStatus(session, "in_progress", "Training session started", user);

  return saveDocument(session);
};

// ================= 27. MARK LEARNER ATTENDANCE =================

export const markTrainingAttendance = async ({
  sessionId,
  learnerId,
  attendanceStatus,
  checkInAt,
  checkOutAt,
  remarks = "",
  user,
}) => {
  const session = await findSession(sessionId);

  await requireSessionManager(session, user);

  if (session.status !== "in_progress") {
    fail(409, "Attendance requires an in-progress session");
  }

  validateEnum(
    attendanceStatus,
    ["present", "absent", "late"],
    "attendance status",
  );

  const participant = findActiveParticipant(session, learnerId);

  if (
    attendanceStatus === "absent" &&
    (participant.simulatorAssessment || participant.theoryAssessment)
  ) {
    fail(409, "Assessed learner cannot be marked absent");
  }

  const now = new Date();

  participant.attendanceStatus = attendanceStatus;

  participant.attendanceMarkedBy = user.id;
  participant.attendanceMarkedAt = now;
  participant.attendanceRemarks = remarks;

  if (attendanceStatus === "absent") {
    participant.checkInAt = null;
    participant.checkOutAt = null;
  } else {
    participant.checkInAt = checkInAt
      ? parseDate(checkInAt, "Check-in time")
      : participant.checkInAt || now;

    if (checkOutAt !== undefined) {
      participant.checkOutAt = parseDate(checkOutAt, "Check-out time");
    }

    if (
      participant.checkInAt > now ||
      (participant.checkOutAt && participant.checkOutAt > now)
    ) {
      fail(400, "Attendance time cannot be in the future");
    }
  }

  session.lastUpdatedBy = user.id;

  return saveDocument(session);
};

// ================= 28. GET ATTENDANCE SUMMARY =================

export const getTrainingAttendance = async ({ sessionId, user }) => {
  const session = await findSession(sessionId);

  await requireSessionManager(session, user);

  return {
    sessionId: session._id,
    title: session.title,
    attendanceSummary: session.attendanceSummary,

    participants: session.participants
      .filter((participant) => participant.bookingStatus === "booked")
      .map((participant) => ({
        learner: participant.learner,
        enrollment: participant.enrollment,

        attendanceStatus: participant.attendanceStatus,

        checkInAt: participant.checkInAt,
        checkOutAt: participant.checkOutAt,

        attendanceRemarks: participant.attendanceRemarks,
      })),
  };
};

// ================= 29. RECORD SIMULATOR ASSESSMENT =================

export const recordSimulatorAssessment = async ({
  sessionId,
  learnerId,
  data,
  user,
}) => {
  const session = await findSession(sessionId);

  await requireSessionManager(session, user);

  if (session.sessionType !== "simulator") {
    fail(400, "Not a simulator session");
  }

  if (!["in_progress", "completed"].includes(session.status)) {
    fail(409, "Session assessment is not allowed");
  }

  const participant = findActiveParticipant(session, learnerId);

  if (!["present", "late"].includes(participant.attendanceStatus)) {
    fail(409, "Learner did not attend the session");
  }

  const allowedFields = [
    "vehicleControlScore",
    "steeringScore",
    "brakingScore",
    "accelerationScore",
    "gearShiftingScore",
    "parkingScore",
    "trafficRulesScore",
    "hazardPerceptionScore",
    "reactionTimeMs",
    "collisionCount",
    "trafficViolationCount",
    "engineStallCount",
    "result",
    "strengths",
    "improvementAreas",
    "remarks",
  ];

  participant.simulatorAssessment = {
    ...pickFields(data, allowedFields),
    assessedBy: user.id,
    assessedAt: new Date(),
  };

  session.lastUpdatedBy = user.id;

  return saveDocument(session);
};

// ================= 30. RECORD THEORY ASSESSMENT =================

export const recordTheoryAssessment = async ({
  sessionId,
  learnerId,
  totalMarks,
  obtainedMarks,
  passingPercentage = 60,
  remarks = "",
  user,
}) => {
  const session = await findSession(sessionId);

  await requireSessionManager(session, user);

  if (session.sessionType !== "theory") {
    fail(400, "Not a theory session");
  }

  if (!["in_progress", "completed"].includes(session.status)) {
    fail(409, "Session assessment is not allowed");
  }

  const participant = findActiveParticipant(session, learnerId);

  if (!["present", "late"].includes(participant.attendanceStatus)) {
    fail(409, "Learner did not attend the session");
  }

  const maximumMarks = validateInteger(totalMarks, "Total marks", 1);

  const marks = validateInteger(
    obtainedMarks,
    "Obtained marks",
    0,
    maximumMarks,
  );

  participant.theoryAssessment = {
    totalMarks: maximumMarks,
    obtainedMarks: marks,

    passingPercentage: validateInteger(
      passingPercentage,
      "Passing percentage",
      1,
      100,
    ),

    remarks,
    assessedBy: user.id,
    assessedAt: new Date(),
  };

  session.lastUpdatedBy = user.id;

  return saveDocument(session);
};

// ================= 31. COMPLETE TRAINING SESSION =================

export const completeTrainingSession = async ({
  sessionId,
  instructorRemarks = "",
  user,
}) => {
  const session = await findSession(sessionId);

  await requireSessionManager(session, user);

  if (session.status !== "in_progress") {
    fail(409, "Session is not in progress");
  }

  const activeParticipants = session.participants.filter(
    (participant) => participant.bookingStatus === "booked",
  );

  if (
    activeParticipants.some(
      (participant) => participant.attendanceStatus === "pending",
    )
  ) {
    fail(409, "Mark attendance for all learners before completion");
  }

  const now = new Date();

  for (const participant of activeParticipants) {
    if (participant.checkInAt && !participant.checkOutAt) {
      participant.checkOutAt = now;
    }
  }

  session.actualEndTime = now;
  session.completedBy = user.id;

  session.instructorRemarks = instructorRemarks;

  changeSessionStatus(session, "completed", "Training session completed", user);

  return saveDocument(session);
};

// ================= 32. GET SESSION ASSESSMENTS =================

export const getSessionAssessments = async ({ sessionId, user }) => {
  const session = await findSession(sessionId);

  await requireSessionAccess(session, user);

  const participants = session.participants.filter(
    (participant) =>
      participant.bookingStatus === "booked" &&
      (user.role !== "learner" || sameId(participant.learner, user.id)),
  );

  return {
    sessionId: session._id,
    sessionType: session.sessionType,

    assessmentSummary:
      user.role === "learner" ? undefined : session.assessmentSummary,

    assessments: participants.map((participant) => ({
      learner: participant.learner,

      attendanceStatus: participant.attendanceStatus,

      assessment:
        session.sessionType === "simulator"
          ? participant.simulatorAssessment
          : participant.theoryAssessment,
    })),
  };
};

// ====================================================
//                  STATISTICS & ANALYTICS
// ====================================================

// ================= 33. GET SIMULATOR STATISTICS =================

export const getSimulatorStats = async ({ user }) => {
  requireStaff(user);

  const [summary] = await simulatorModel.aggregate([
    {
      $group: {
        _id: null,

        totalSimulators: {
          $sum: 1,
        },

        availableCount: {
          $sum: {
            $cond: [{ $eq: ["$status", "available"] }, 1, 0],
          },
        },

        maintenanceCount: {
          $sum: {
            $cond: [{ $eq: ["$status", "maintenance"] }, 1, 0],
          },
        },

        outOfServiceCount: {
          $sum: {
            $cond: [
              {
                $eq: ["$status", "out_of_service"],
              },
              1,
              0,
            ],
          },
        },

        retiredCount: {
          $sum: {
            $cond: [{ $eq: ["$status", "retired"] }, 1, 0],
          },
        },

        totalPurchaseCostPaise: {
          $sum: "$purchaseCostPaise",
        },

        totalMaintenanceCostPaise: {
          $sum: {
            $sum: {
              $map: {
                input: {
                  $filter: {
                    input: "$maintenanceHistory",
                    as: "record",

                    cond: {
                      $eq: ["$$record.status", "completed"],
                    },
                  },
                },

                as: "record",
                in: "$$record.costPaise",
              },
            },
          },
        },
      },
    },

    {
      $project: {
        _id: 0,
      },
    },
  ]);

  return (
    summary || {
      totalSimulators: 0,
      availableCount: 0,
      maintenanceCount: 0,
      outOfServiceCount: 0,
      retiredCount: 0,
      totalPurchaseCostPaise: 0,
      totalMaintenanceCostPaise: 0,
    }
  );
};

// ================= 34. GET TRAINING STATISTICS =================

export const getTrainingSessionStats = async ({ from, to, user }) => {
  requireStaff(user);

  const filter = {};

  if (from || to) {
    filter.startTime = {};

    if (from) {
      filter.startTime.$gte = parseDate(from, "From date");
    }

    if (to) {
      filter.startTime.$lt = parseDate(to, "To date");
    }
  }

  const sessions = await trainingSessionModel.find(filter);

  const stats = {
    totalSessions: sessions.length,
    simulatorSessions: 0,
    theorySessions: 0,
    scheduledSessions: 0,
    inProgressSessions: 0,
    completedSessions: 0,
    cancelledSessions: 0,

    totalBookings: 0,
    totalPresent: 0,
    totalAbsent: 0,
    totalLate: 0,
    totalAssessed: 0,
    totalPassed: 0,
    totalFailed: 0,
    totalNeedsPractice: 0,
    totalTrainingMinutes: 0,
    attendancePercentage: 0,
  };

  for (const session of sessions) {
    if (session.sessionType === "simulator") {
      stats.simulatorSessions++;
    } else {
      stats.theorySessions++;
    }

    switch (session.status) {
      case "scheduled":
        stats.scheduledSessions++;
        break;

      case "in_progress":
        stats.inProgressSessions++;
        break;

      case "completed":
        stats.completedSessions++;
        break;

      case "cancelled":
        stats.cancelledSessions++;
        break;
    }

    stats.totalBookings += session.bookedCount;

    if (session.status !== "completed") {
      continue;
    }

    const attendance = session.attendanceSummary;

    const assessment = session.assessmentSummary;

    stats.totalPresent += attendance.present;
    stats.totalAbsent += attendance.absent;
    stats.totalLate += attendance.late;

    stats.totalAssessed += assessment.assessed;
    stats.totalPassed += assessment.passed;
    stats.totalFailed += assessment.failed;

    stats.totalNeedsPractice += assessment.needsPractice;

    stats.totalTrainingMinutes += session.actualDurationMinutes || 0;
  }

  const totalAttendance =
    stats.totalPresent + stats.totalLate + stats.totalAbsent;

  stats.attendancePercentage =
    totalAttendance > 0
      ? Number(
          (
            ((stats.totalPresent + stats.totalLate) / totalAttendance) *
            100
          ).toFixed(2),
        )
      : 0;

  return stats;
};

// ================= 35. GET MY TRAINING DASHBOARD =================

export const getMyTrainingDashboard = async ({ user }) => {
  requireUser(user);

  if (user.role !== "learner") {
    fail(403, "Learner access required");
  }

  const sessions = await trainingSessionModel.find({
    participants: {
      $elemMatch: {
        learner: user.id,
        bookingStatus: "booked",
      },
    },
  });

  const dashboard = {
    totalBookedSessions: sessions.length,
    upcomingSessions: 0,
    completedSimulatorSessions: 0,
    completedTheorySessions: 0,
    attendedSessions: 0,
    absentSessions: 0,
    totalPassed: 0,
    totalFailed: 0,
    totalNeedsPractice: 0,
    averageSimulatorScore: null,
    averageTheoryScore: null,
    nextSession: null,
  };

  const simulatorScores = [];
  const theoryScores = [];
  const upcoming = [];

  for (const session of sessions) {
    const participant = session.participants.find(
      (item) =>
        sameId(item.learner, user.id) && item.bookingStatus === "booked",
    );

    if (!participant) {
      continue;
    }

    if (session.status === "scheduled" && session.startTime > new Date()) {
      dashboard.upcomingSessions++;
      upcoming.push(session);
    }

    if (session.status !== "completed") {
      continue;
    }

    if (["present", "late"].includes(participant.attendanceStatus)) {
      dashboard.attendedSessions++;

      if (session.sessionType === "simulator") {
        dashboard.completedSimulatorSessions++;
      } else {
        dashboard.completedTheorySessions++;
      }
    }

    if (participant.attendanceStatus === "absent") {
      dashboard.absentSessions++;
    }

    const assessment =
      session.sessionType === "simulator"
        ? participant.simulatorAssessment
        : participant.theoryAssessment;

    if (!assessment || assessment.result === "pending") {
      continue;
    }

    if (assessment.result === "passed") {
      dashboard.totalPassed++;
    }

    if (assessment.result === "failed") {
      dashboard.totalFailed++;
    }

    if (assessment.result === "needs_practice") {
      dashboard.totalNeedsPractice++;
    }

    if (
      session.sessionType === "simulator" &&
      Number.isFinite(assessment.overallScore)
    ) {
      simulatorScores.push(assessment.overallScore);
    }

    if (
      session.sessionType === "theory" &&
      Number.isFinite(assessment.percentage)
    ) {
      theoryScores.push(assessment.percentage);
    }
  }

  const average = (scores) => {
    if (scores.length === 0) {
      return null;
    }

    return Number(
      (
        scores.reduce((total, score) => total + score, 0) / scores.length
      ).toFixed(2),
    );
  };

  dashboard.averageSimulatorScore = average(simulatorScores);

  dashboard.averageTheoryScore = average(theoryScores);

  upcoming.sort((first, second) => first.startTime - second.startTime);

  if (upcoming.length > 0) {
    dashboard.nextSession = serializeSession(upcoming[0], user);
  }

  return dashboard;
};
