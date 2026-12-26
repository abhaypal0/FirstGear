import mongoose from "mongoose";
import slotLockModel from "../models/slotLock.model.js";

import { asyncHandler } from "../utils/asyncHandler.js";

import { fail, validateSlot, generateSlots } from "../utils/slot.utils.js";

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

// ================= GET DAILY SLOTS =================

export const getDailySlots = asyncHandler(async (req, res) => {
  const { date, resourceType, resourceId } = req.query;

  validateDate(date);

  if (!["learner", "instructor", "vehicle"].includes(resourceType)) {
    fail(400, "Invalid resource type");
  }

  if (!mongoose.isObjectIdOrHexString(resourceId)) {
    fail(400, "Invalid resource ID");
  }

  const startTime = new Date(`${date}T06:00:00+05:30`);
  const endTime = new Date(`${date}T20:00:00+05:30`);

  const slots = generateSlots(startTime, endTime);

  const locks = await slotLockModel.find({
    resourceType,
    resourceId,
    slotStart: {
      $gte: startTime,
      $lt: endTime,
    },
  });

  const bookedSlots = new Set(locks.map((lock) => lock.slotStart.getTime()));

  const now = new Date();

  const result = slots.map((slot) => ({
    startTime: slot,
    endTime: new Date(slot.getTime() + 15 * 60 * 1000),
    status: bookedSlots.has(slot.getTime())
      ? "booked"
      : slot <= now
        ? "past"
        : "unreserved",
  }));

  res.status(200).json({
    success: true,
    date,
    totalSlots: result.length,
    slots: result,
  });
});

// ================= CHECK SLOT AVAILABILITY =================

export const checkSlotAvailability = asyncHandler(async (req, res) => {
  const { learnerId, instructorId, vehicleId, startTime, durationMins } =
    req.body;

  for (const id of [learnerId, instructorId, vehicleId]) {
    if (!mongoose.isObjectIdOrHexString(id)) {
      fail(400, "Invalid resource ID");
    }
  }

  if (![30, 45, 60].includes(durationMins)) {
    fail(400, "Invalid lesson duration");
  }

  const start = new Date(startTime);

  const end = new Date(start.getTime() + durationMins * 60 * 1000);

  validateSlot(start, end);

  const conflicts = await slotLockModel.find({
    slotStart: {
      $gte: start,
      $lt: end,
    },

    $or: [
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

  res.status(200).json({
    success: true,
    conflictFree: conflicts.length === 0,
    startTime: start,
    endTime: end,
    conflicts,
    message:
      conflicts.length === 0
        ? "No existing slot reservation conflicts"
        : "Requested resources have booking conflicts",
  });
});

// ================= GET LESSON SLOT LOCKS =================

export const getLessonSlots = asyncHandler(async (req, res) => {
  const { lessonId } = req.params;

  if (!mongoose.isObjectIdOrHexString(lessonId)) {
    fail(400, "Invalid lesson ID");
  }

  const slots = await slotLockModel
    .find({ lesson: lessonId })
    .sort({ slotStart: 1 });

  res.status(200).json({
    success: true,
    count: slots.length,
    slots,
  });
});
