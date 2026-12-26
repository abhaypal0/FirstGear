import mongoose from "mongoose";

import slotLockModel, {
  LOCK_RESOURCE_TYPES,
} from "../models/slotLock.model.js";

import { asyncHandler } from "../utils/asyncHandler.js";

import {
  fail,
  validateSlot,
  generateSlots,
  getClassroomResourceId,
  findResourceConflicts,
  SLOT_MS,
  SCHOOL_OPEN_TIME,
  SCHOOL_CLOSE_TIME,
} from "../utils/slot.utils.js";

// ================= VALIDATE DATE =================

const validateDate = (date) => {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    fail(400, "Date must be in YYYY-MM-DD format");
  }

  const parsed = new Date(`${date}T00:00:00Z`);

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== date
  ) {
    fail(400, "Invalid date");
  }
};

// ================= VALIDATE OBJECT ID =================

const validateId = (id, fieldName) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    fail(400, `Invalid ${fieldName}`);
  }
};

// ================= GET DAILY SLOTS =================

export const getDailySlots = asyncHandler(async (req, res) => {
  const { date, resourceType, location, roomNumber } = req.query;

  let { resourceId } = req.query;

  // Validate requested date

  validateDate(date);

  // Validate resource type

  if (!LOCK_RESOURCE_TYPES.includes(resourceType)) {
    fail(400, "Invalid resource type");
  }

  // Generate classroom resource ID

  if (resourceType === "classroom" && !resourceId) {
    resourceId = getClassroomResourceId(location, roomNumber);
  }

  validateId(resourceId, "resource ID");

  // School operating hours in IST

  const startTime = new Date(`${date}T${SCHOOL_OPEN_TIME}:00+05:30`);

  const endTime = new Date(`${date}T${SCHOOL_CLOSE_TIME}:00+05:30`);

  // Generate all daily slots

  const slots = generateSlots(startTime, endTime);

  // Find existing resource reservations

  const locks = await slotLockModel
    .find({
      resourceType,
      resourceId,

      slotStart: {
        $gte: startTime,
        $lt: endTime,
      },
    })
    .select("slotStart")
    .lean();

  const bookedSlots = new Set(locks.map((lock) => lock.slotStart.getTime()));

  const now = new Date();

  // Prepare slot calendar

  const result = slots.map((slot) => ({
    startTime: slot,

    endTime: new Date(slot.getTime() + SLOT_MS),

    status: bookedSlots.has(slot.getTime())
      ? "booked"
      : slot <= now
        ? "past"
        : "unreserved",
  }));

  // Calculate slot summary

  const summary = {
    total: result.length,

    booked: result.filter((slot) => slot.status === "booked").length,

    past: result.filter((slot) => slot.status === "past").length,

    unreserved: result.filter((slot) => slot.status === "unreserved").length,
  };

  return res.status(200).json({
    success: true,

    date,
    resourceType,
    resourceId,

    totalSlots: result.length,

    summary,

    slots: result,
  });
});

// ================= CHECK SLOT AVAILABILITY =================

export const checkSlotAvailability = asyncHandler(async (req, res) => {
  const { learnerId, instructorId, vehicleId, startTime, durationMins } =
    req.body;

  // Validate practical lesson resources

  validateId(learnerId, "learner ID");

  validateId(instructorId, "instructor ID");

  validateId(vehicleId, "vehicle ID");

  // Validate lesson duration

  if (![30, 45, 60].includes(durationMins)) {
    fail(400, "Lesson duration must be 30, 45 or 60 minutes");
  }

  // Validate start time

  if (!startTime) {
    fail(400, "Start time is required");
  }

  const start = new Date(startTime);

  if (!Number.isFinite(start.getTime())) {
    fail(400, "Invalid start time");
  }

  const end = new Date(start.getTime() + durationMins * 60 * 1000);

  // Validate scheduling rules

  validateSlot(start, end);

  // Use common scheduling conflict engine

  const conflicts = await findResourceConflicts({
    startTime: start,

    endTime: end,

    resources: [
      {
        resourceType: "learner",
        resourceId: learnerId,
      },
      {
        resourceType: "instructor",
        resourceId: instructorId,
      },
      {
        resourceType: "vehicle",
        resourceId: vehicleId,
      },
    ],
  });

  const conflictFree = conflicts.length === 0;

  const conflictingResources = [
    ...new Set(conflicts.map((lock) => lock.resourceType)),
  ];

  return res.status(200).json({
    success: true,

    conflictFree,

    startTime: start,

    endTime: end,

    durationMins,

    conflictingResources,

    conflicts,

    message: conflictFree
      ? "No existing slot reservation conflicts"
      : "Requested resources have booking conflicts",
  });
});

// ================= GET LESSON SLOT LOCKS =================

export const getLessonSlots = asyncHandler(async (req, res) => {
  const { lessonId } = req.params;

  validateId(lessonId, "lesson ID");

  const slots = await slotLockModel
    .find({
      lesson: lessonId,
    })
    .sort({
      slotStart: 1,
      resourceType: 1,
    })
    .lean();

  return res.status(200).json({
    success: true,

    lessonId,

    count: slots.length,

    slots,
  });
});

// ================= GET TRAINING SESSION SLOT LOCKS =================

export const getTrainingSessionSlots = asyncHandler(async (req, res) => {
  const { trainingSessionId } = req.params;

  validateId(trainingSessionId, "training session ID");

  const slots = await slotLockModel
    .find({
      trainingSession: trainingSessionId,
    })
    .sort({
      slotStart: 1,
      resourceType: 1,
    })
    .lean();

  return res.status(200).json({
    success: true,

    trainingSessionId,

    count: slots.length,

    slots,
  });
});
