import mongoose from "mongoose";
import { createHash } from "node:crypto";

import slotLockModel, {
  LOCK_RESOURCE_TYPES,
} from "../models/slotLock.model.js";

// ================= CONSTANTS =================

export const SLOT_MS = 15 * 60 * 1000;

export const SCHOOL_OPEN_TIME = "06:00";
export const SCHOOL_CLOSE_TIME = "20:00";

const RESOURCE_TYPES = LOCK_RESOURCE_TYPES;

// ================= ERROR HELPER =================

export const fail = (statusCode, message) => {
  const error = new Error(message);

  error.statusCode = statusCode;
  error.status = statusCode;

  throw error;
};

// ================= IST TIME =================

export const getISTParts = (date) => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
};

// ================= VALIDATE TIME RANGE =================

const validateTimeRange = (startTime, endTime) => {
  if (
    !(startTime instanceof Date) ||
    !(endTime instanceof Date) ||
    !Number.isFinite(startTime.getTime()) ||
    !Number.isFinite(endTime.getTime())
  ) {
    fail(400, "Invalid scheduling timing");
  }

  if (endTime <= startTime) {
    fail(400, "Invalid scheduling time range");
  }
};

// ================= VALIDATE SLOT =================

export const validateSlot = (startTime, endTime) => {
  validateTimeRange(startTime, endTime);

  if (startTime <= new Date()) {
    fail(400, "Session must be scheduled in the future");
  }

  if (
    startTime.getTime() % SLOT_MS !== 0 ||
    endTime.getTime() % SLOT_MS !== 0
  ) {
    fail(400, "Session must follow 15-minute slots");
  }

  const start = getISTParts(startTime);
  const end = getISTParts(endTime);

  if (
    start.year !== end.year ||
    start.month !== end.month ||
    start.day !== end.day ||
    `${start.hour}:${start.minute}` < SCHOOL_OPEN_TIME ||
    `${end.hour}:${end.minute}` > SCHOOL_CLOSE_TIME
  ) {
    fail(400, "School timing is 06:00 AM to 08:00 PM");
  }
};

// ================= GENERATE SLOT TIMES =================

export const generateSlots = (startTime, endTime) => {
  validateTimeRange(startTime, endTime);

  const slots = [];

  const firstSlot = Math.floor(startTime.getTime() / SLOT_MS) * SLOT_MS;

  const lastSlot = Math.ceil(endTime.getTime() / SLOT_MS) * SLOT_MS;

  for (let time = firstSlot; time < lastSlot; time += SLOT_MS) {
    slots.push(new Date(time));
  }

  return slots;
};

// ================= OBJECT ID HELPER =================

const normalizeObjectId = (value, fieldName) => {
  const id = value?._id ?? value;

  if (!mongoose.isObjectIdOrHexString(id)) {
    fail(400, `Invalid ${fieldName}`);
  }

  return new mongoose.Types.ObjectId(String(id));
};

// ================= CLASSROOM IDENTIFIER =================

export const getClassroomResourceId = (location, roomNumber) => {
  if (
    typeof location !== "string" ||
    typeof roomNumber !== "string" ||
    !location.trim() ||
    !roomNumber.trim()
  ) {
    fail(400, "Location and room number are required");
  }

  const normalize = (value) => value.trim().toLowerCase().replace(/\s+/g, " ");

  const classroomKey = JSON.stringify([
    normalize(location),
    normalize(roomNumber),
  ]);

  const hash = createHash("sha256")
    .update(classroomKey)
    .digest("hex")
    .slice(0, 24);

  return new mongoose.Types.ObjectId(hash);
};

// ================= TRANSACTION VALIDATION =================

const requireTransaction = (session) => {
  if (!session?.inTransaction()) {
    fail(500, "Resource locking requires an active database transaction");
  }
};

// ================= RESOURCE VALIDATION =================

const normalizeResources = (resources) => {
  if (!Array.isArray(resources) || !resources.length) {
    fail(400, "At least one scheduling resource is required");
  }

  const uniqueResources = new Map();

  for (const resource of resources) {
    if (!RESOURCE_TYPES.includes(resource.resourceType)) {
      fail(400, "Invalid scheduling resource type");
    }

    const resourceId = normalizeObjectId(
      resource.resourceId,
      `${resource.resourceType} ID`,
    );

    const bufferMinutes = resource.bufferMinutes ?? 0;

    if (
      !Number.isInteger(bufferMinutes) ||
      bufferMinutes < 0 ||
      bufferMinutes > 60
    ) {
      fail(400, "Invalid resource buffer duration");
    }

    const key = `${resource.resourceType}:${resourceId}`;

    const existing = uniqueResources.get(key);

    uniqueResources.set(key, {
      resourceType: resource.resourceType,
      resourceId,
      bufferMinutes: Math.max(existing?.bufferMinutes ?? 0, bufferMinutes),
    });
  }

  return [...uniqueResources.values()];
};

// ================= BOOKING REFERENCE =================

const getBookingFilter = ({ lessonId, trainingSessionId }) => {
  if ((!lessonId && !trainingSessionId) || (lessonId && trainingSessionId)) {
    fail(400, "Exactly one booking reference is required");
  }

  if (lessonId) {
    return {
      lesson: normalizeObjectId(lessonId, "lesson ID"),
    };
  }

  return {
    trainingSession: normalizeObjectId(
      trainingSessionId,
      "training session ID",
    ),
  };
};

// ================= LOCK KEY =================

const getLockKey = (lock) =>
  `${lock.resourceType}:${lock.resourceId}:${lock.slotStart.getTime()}`;

// ================= BUILD RESOURCE LOCKS =================

export const buildResourceLocks = ({
  startTime,
  endTime,
  resources,
  lessonId,
  trainingSessionId,
}) => {
  validateTimeRange(startTime, endTime);

  if (endTime.getTime() - startTime.getTime() > 14 * 60 * 60 * 1000) {
    fail(400, "Scheduling duration exceeds school hours");
  }

  const bookingFilter = getBookingFilter({
    lessonId,
    trainingSessionId,
  });

  const normalizedResources = normalizeResources(resources);

  const locks = [];

  for (const resource of normalizedResources) {
    const resourceEndTime = new Date(
      endTime.getTime() + resource.bufferMinutes * 60 * 1000,
    );

    const slots = generateSlots(startTime, resourceEndTime);

    for (const slotStart of slots) {
      locks.push({
        resourceType: resource.resourceType,
        resourceId: resource.resourceId,
        slotStart,
        ...bookingFilter,
      });
    }
  }

  return locks;
};

// ================= INSERT LOCKS =================

const insertLocks = async (locks, session) => {
  if (!locks.length) {
    return;
  }

  try {
    await slotLockModel.insertMany(locks, {
      session,
      ordered: true,
    });
  } catch (error) {
    if (error.code === 11000) {
      error.statusCode = 409;
      error.status = 409;

      error.message = "One or more scheduling resources are already booked";
    }

    throw error;
  }
};

// ================= CHECK RESOURCE CONFLICTS =================

export const findResourceConflicts = async ({
  startTime,
  endTime,
  resources,
  excludeLessonId,
  excludeTrainingSessionId,
  session,
}) => {
  validateTimeRange(startTime, endTime);

  const normalizedResources = normalizeResources(resources);

  const conditions = normalizedResources.map((resource) => {
    const resourceEndTime = new Date(
      endTime.getTime() + resource.bufferMinutes * 60 * 1000,
    );

    return {
      resourceType: resource.resourceType,
      resourceId: resource.resourceId,

      slotStart: {
        $gte: new Date(Math.floor(startTime.getTime() / SLOT_MS) * SLOT_MS),

        $lt: new Date(Math.ceil(resourceEndTime.getTime() / SLOT_MS) * SLOT_MS),
      },
    };
  });

  const filter = {
    $or: conditions,
  };

  if (excludeLessonId) {
    filter.lesson = {
      $ne: normalizeObjectId(excludeLessonId, "lesson ID"),
    };
  }

  if (excludeTrainingSessionId) {
    filter.trainingSession = {
      $ne: normalizeObjectId(excludeTrainingSessionId, "training session ID"),
    };
  }

  const query = slotLockModel.find(filter).sort({ slotStart: 1 }).lean();

  if (session) {
    query.session(session);
  }

  return query;
};

// ================= ASSERT RESOURCE AVAILABILITY =================

export const assertResourcesAvailable = async (options) => {
  const conflicts = await findResourceConflicts(options);

  if (conflicts.length) {
    const resourceTypes = [
      ...new Set(conflicts.map((lock) => lock.resourceType)),
    ];

    fail(
      409,
      `Scheduling conflict: ${resourceTypes.join(", ")} already booked`,
    );
  }
};

// ================= GENERIC RESERVE LOCKS =================

export const reserveResourceLocks = async (options, session) => {
  requireTransaction(session);

  const locks = buildResourceLocks(options);

  await insertLocks(locks, session);
};

// ================= GENERIC RELEASE LOCKS =================

export const releaseResourceLocks = async (booking, session) => {
  requireTransaction(session);

  const filter = getBookingFilter(booking);

  await slotLockModel.deleteMany(filter, {
    session,
  });
};

// ================= GENERIC REPLACE LOCKS =================

export const replaceResourceLocks = async (options, session) => {
  requireTransaction(session);

  const filter = getBookingFilter(options);

  const oldLocks = await slotLockModel.find(filter).session(session);

  const newLocks = buildResourceLocks(options);

  const oldKeys = new Set(oldLocks.map(getLockKey));

  const newKeys = new Set(newLocks.map(getLockKey));

  const locksToInsert = newLocks.filter(
    (lock) => !oldKeys.has(getLockKey(lock)),
  );

  const locksToDelete = oldLocks
    .filter((lock) => !newKeys.has(getLockKey(lock)))
    .map((lock) => lock._id);

  // Reserve new resources before releasing old ones

  await insertLocks(locksToInsert, session);

  if (locksToDelete.length) {
    await slotLockModel.deleteMany(
      {
        ...filter,

        _id: {
          $in: locksToDelete,
        },
      },
      { session },
    );
  }
};

// ====================================================
//            PRACTICAL LESSON INTEGRATION
// ====================================================

// ================= LESSON RESOURCES =================

export const getLessonResources = (lesson) => [
  {
    resourceType: "learner",
    resourceId: lesson.learner,
  },
  {
    resourceType: "instructor",
    resourceId: lesson.instructor,
  },
  {
    resourceType: "vehicle",
    resourceId: lesson.vehicle,
  },
];

// ================= RESERVE LESSON SLOTS =================

export const reserveSlots = async (lesson, session) => {
  await reserveResourceLocks(
    {
      lessonId: lesson._id,
      startTime: lesson.startTime,
      endTime: lesson.endTime,
      resources: getLessonResources(lesson),
    },
    session,
  );
};

// ================= RELEASE LESSON SLOTS =================

export const releaseSlots = async (lessonId, session) => {
  await releaseResourceLocks({ lessonId }, session);
};

// ================= REPLACE LESSON LOCKS =================

export const replaceSlotLocks = async (lesson, session) => {
  await replaceResourceLocks(
    {
      lessonId: lesson._id,
      startTime: lesson.startTime,
      endTime: lesson.endTime,
      resources: getLessonResources(lesson),
    },
    session,
  );
};

// ====================================================
//          SIMULATOR & THEORY INTEGRATION
// ====================================================

// ================= TRAINING SESSION RESOURCES =================

export const getTrainingSessionResources = ({
  sessionType,
  instructorId,
  simulatorId,
  location,
  roomNumber,
  learnerIds = [],
  bufferMinutes = 0,
}) => {
  if (!["simulator", "theory"].includes(sessionType)) {
    fail(400, "Invalid training session type");
  }

  const resources = [
    {
      resourceType: "instructor",
      resourceId: instructorId,
    },
  ];

  if (sessionType === "simulator") {
    resources.push({
      resourceType: "simulator",
      resourceId: simulatorId,
      bufferMinutes,
    });
  }

  if (sessionType === "theory" || roomNumber) {
    resources.push({
      resourceType: "classroom",

      resourceId: getClassroomResourceId(location, roomNumber),
    });
  }

  for (const learnerId of learnerIds) {
    resources.push({
      resourceType: "learner",
      resourceId: learnerId,
    });
  }

  return normalizeResources(resources);
};

// ================= RESERVE TRAINING SESSION =================

export const reserveTrainingSessionSlots = async (options, session) => {
  await reserveResourceLocks(
    {
      trainingSessionId: options.trainingSessionId,
      startTime: options.startTime,
      endTime: options.endTime,

      resources: getTrainingSessionResources(options),
    },
    session,
  );
};

// ================= RELEASE TRAINING SESSION =================

export const releaseTrainingSessionSlots = async (
  trainingSessionId,
  session,
) => {
  await releaseResourceLocks({ trainingSessionId }, session);
};

// ================= REPLACE TRAINING SESSION LOCKS =================

export const replaceTrainingSessionSlots = async (options, session) => {
  await replaceResourceLocks(
    {
      trainingSessionId: options.trainingSessionId,
      startTime: options.startTime,
      endTime: options.endTime,

      resources: getTrainingSessionResources(options),
    },
    session,
  );
};

// ================= RESERVE LEARNER BOOKING =================

export const reserveTrainingLearnerSlots = async (
  { trainingSessionId, learnerId, startTime, endTime },
  session,
) => {
  await reserveResourceLocks(
    {
      trainingSessionId,
      startTime,
      endTime,

      resources: [
        {
          resourceType: "learner",
          resourceId: learnerId,
        },
      ],
    },
    session,
  );
};

// ================= RELEASE LEARNER BOOKING =================

export const releaseTrainingLearnerSlots = async (
  { trainingSessionId, learnerId },
  session,
) => {
  requireTransaction(session);

  await slotLockModel.deleteMany(
    {
      trainingSession: normalizeObjectId(
        trainingSessionId,
        "training session ID",
      ),

      resourceType: "learner",

      resourceId: normalizeObjectId(learnerId, "learner ID"),
    },
    { session },
  );
};
