import mongoose from "mongoose";

import lessonModel from "../models/lesson.model.js";
import enrollmentModel from "../models/enrollment.model.js";

import {
  fail,
  SLOT_MS,
  validateSlot,
  replaceSlotLocks,
  SCHOOL_OPEN_TIME,
  SCHOOL_CLOSE_TIME,
} from "../utils/slot.utils.js";

import {
  getEligibleInstructors,
  getEligibleVehicles,
  getFreeResources,
  selectBestResources,
} from "./scheduling.service.js";

import { notifyLessonEvent } from "./notification.service.js";

// ================= CONSTANTS =================

const STAFF_ROLES = ["owner", "admin"];

const LESSON_DURATIONS = [30, 45, 60];

const RESCHEDULING_NOTICE_HOURS = 3;

// ================= TRANSACTION =================

const runTransaction = async (callback) => {
  const session = await mongoose.startSession();

  try {
    return await session.withTransaction(() => callback(session));
  } finally {
    await session.endSession();
  }
};

// ================= STAFF CHECK =================

const isStaff = (user) => {
  return STAFF_ROLES.includes(user?.role);
};

// ================= LESSON ACCESS =================

const getAccessibleLesson = async (lessonId, user, session = null) => {
  if (!user?.id) {
    fail(401, "Authentication required");
  }

  if (!mongoose.isObjectIdOrHexString(lessonId)) {
    fail(400, "Invalid lesson ID");
  }

  const lesson = await lessonModel.findById(lessonId).session(session);

  if (!lesson) {
    fail(404, "Lesson not found");
  }

  if (
    !isStaff(user) &&
    (user.role !== "learner" || String(lesson.learner) !== String(user.id))
  ) {
    fail(403, "You cannot access this lesson");
  }

  return lesson;
};

// ================= RESCHEDULING VALIDATION =================

const validateRescheduling = (lesson, user) => {
  if (
    lesson.currentDisruption ||
    (lesson.disruptionStatus && lesson.disruptionStatus !== "none")
  ) {
    fail(409, "Use priority rescheduling for disrupted lessons");
  }

  if (lesson.status !== "scheduled") {
    fail(400, "Only scheduled lessons can be rescheduled");
  }

  if (lesson.creditStatus !== "reserved") {
    fail(400, "Lesson credit is not reserved");
  }

  if (!LESSON_DURATIONS.includes(lesson.durationMins)) {
    fail(400, "Invalid lesson duration");
  }

  const now = Date.now();

  if (lesson.startTime.getTime() <= now) {
    fail(400, "Lesson has already started or passed");
  }

  const hoursRemaining = (lesson.startTime.getTime() - now) / (1000 * 60 * 60);

  if (!isStaff(user) && hoursRemaining < RESCHEDULING_NOTICE_HOURS) {
    fail(
      400,
      `Rescheduling requires at least ${RESCHEDULING_NOTICE_HOURS} hours notice`,
    );
  }
};

// ================= VALIDATE ENROLLMENT =================

const validateEnrollment = async (lesson, session = null) => {
  const enrollment = await enrollmentModel
    .findById(lesson.enrollment)
    .session(session);

  if (!enrollment) {
    fail(404, "Enrollment not found");
  }

  if (enrollment.status !== "active") {
    fail(400, "Enrollment is not active");
  }

  if (String(enrollment.learner) !== String(lesson.learner)) {
    fail(409, "Lesson enrollment does not match learner");
  }

  if (enrollment.practicalCredits.reserved < 1) {
    fail(400, "No reserved lesson credit found");
  }

  return enrollment;
};

// ================= AVAILABLE RESCHEDULING SLOTS =================

export const getReschedulingSlots = async ({ lessonId, date, user }) => {
  // ================= VALIDATE DATE =================

  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    fail(400, "Date must be in YYYY-MM-DD format");
  }

  const parsedDate = new Date(`${date}T00:00:00Z`);

  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== date
  ) {
    fail(400, "Invalid date");
  }

  // ================= CHECK LESSON =================

  const lesson = await getAccessibleLesson(lessonId, user);

  validateRescheduling(lesson, user);

  await validateEnrollment(lesson);

  // ================= SCHOOL WORKING HOURS =================

  const dayStart = new Date(`${date}T${SCHOOL_OPEN_TIME}:00+05:30`);

  const dayEnd = new Date(`${date}T${SCHOOL_CLOSE_TIME}:00+05:30`);

  // ================= LESSON DURATION =================

  const durationMs = lesson.durationMins * 60 * 1000;

  const availableSlots = [];

  const instructorGender = lesson.preferences?.instructorGender ?? "any";

  // ================= GENERATE AVAILABLE SLOTS =================

  for (
    let time = dayStart.getTime();
    time + durationMs <= dayEnd.getTime();
    time += SLOT_MS
  ) {
    // Skip past slots

    if (time <= Date.now()) {
      continue;
    }

    // Skip current lesson timing

    if (time === lesson.startTime.getTime()) {
      continue;
    }

    const startTime = new Date(time);

    const endTime = new Date(time + durationMs);

    // ================= ELIGIBLE INSTRUCTORS =================

    const instructors = await getEligibleInstructors({
      vehicleType: lesson.vehicleType,
      startTime,
      endTime,
      instructorGender,
    });

    // ================= ELIGIBLE VEHICLES =================

    const vehicles = await getEligibleVehicles({
      vehicleType: lesson.vehicleType,
      endTime,
    });

    // ================= CHECK SHARED RESOURCE AVAILABILITY =================

    // Includes practical, simulator and theory locks.
    // Only the current practical lesson is excluded.

    const free = await getFreeResources({
      learnerId: lesson.learner,
      instructors,
      vehicles,
      startTime,
      endTime,
      excludeLessonId: lesson._id,
    });

    if (!free.learnerBusy && free.instructors.length && free.vehicles.length) {
      availableSlots.push({
        startTime,
        endTime,
        durationMins: lesson.durationMins,
        availableInstructors: free.instructors.length,
        availableVehicles: free.vehicles.length,
      });
    }
  }

  return availableSlots;
};

// ================= RESCHEDULE LESSON =================

export const rescheduleLesson = async ({
  lessonId,
  startTime,
  reason,
  user,
}) => {
  // ================= VALIDATE REASON =================

  if (typeof reason !== "string" || !reason.trim()) {
    fail(400, "Rescheduling reason is required");
  }

  const rescheduleReason = reason.trim();

  // ================= VALIDATE TIMEZONE =================

  if (
    typeof startTime !== "string" ||
    !/(Z|[+-]\d{2}:\d{2})$/.test(startTime)
  ) {
    fail(400, "Start time must include a timezone");
  }

  const newStart = new Date(startTime);

  if (!Number.isFinite(newStart.getTime())) {
    fail(400, "Invalid start time");
  }

  try {
    return await runTransaction(async (session) => {
      // ================= CHECK LESSON =================

      const lesson = await getAccessibleLesson(lessonId, user, session);

      validateRescheduling(lesson, user);

      // ================= CHECK ENROLLMENT =================

      await validateEnrollment(lesson, session);

      // ================= VALIDATE NEW TIMING =================

      const newEnd = new Date(
        newStart.getTime() + lesson.durationMins * 60 * 1000,
      );

      validateSlot(newStart, newEnd);

      if (newStart.getTime() === lesson.startTime.getTime()) {
        fail(400, "New timing is same as existing timing");
      }

      // ================= FIND SUITABLE RESOURCES =================

      const selected = await selectBestResources({
        learnerId: lesson.learner,

        vehicleType: lesson.vehicleType,

        durationMins: lesson.durationMins,

        startTime: newStart,

        instructorGender: lesson.preferences?.instructorGender ?? "any",

        excludeLessonId: lesson._id,

        session,
      });

      if (!selected) {
        fail(409, "No suitable resources available");
      }

      // ================= SAVE PREVIOUS BOOKING DETAILS =================

      lesson.rescheduleHistory.push({
        previousStartTime: lesson.startTime,

        previousEndTime: lesson.endTime,

        previousInstructor: lesson.instructor,

        previousVehicle: lesson.vehicle,

        reason: rescheduleReason,

        rescheduledBy: user.id,

        rescheduledAt: new Date(),
      });

      // ================= UPDATE LESSON TIMING =================

      lesson.startTime = selected.startTime;

      lesson.endTime = selected.endTime;

      // ================= UPDATE RESOURCES =================

      lesson.instructor = selected.instructor._id;

      lesson.vehicle = selected.vehicle._id;

      // ================= UPDATE RESCHEDULING DETAILS =================

      lesson.rescheduleCount += 1;

      lesson.lastRescheduledAt = new Date();

      // ================= REPLACE SHARED SLOT LOCKS =================

      // New locks are reserved and obsolete locks are
      // released inside the same database transaction.
      //
      // Conflicts with practical, simulator and theory
      // sessions cause the entire transaction to roll back.

      await replaceSlotLocks(lesson, session);

      // ================= SAVE LESSON =================

      await lesson.save({ session });

      // ================= CREDIT MANAGEMENT =================

      // The existing reserved practical credit remains
      // unchanged. Rescheduling does not deduct another credit.

      // ================= RESCHEDULING NOTIFICATION =================

      await notifyLessonEvent({
        lesson,
        type: "lesson_rescheduled",
        session,
      });

      // ================= RETURN UPDATED LESSON =================

      return lesson;
    });
  } catch (error) {
    if (error.code === 11000) {
      fail(409, "Requested slot is no longer available");
    }

    if (error.name === "VersionError") {
      fail(409, "Lesson was modified by another request. Please retry");
    }

    throw error;
  }
};

// ================= RESCHEDULING HISTORY =================

export const getRescheduleHistory = async ({ lessonId, user }) => {
  const lesson = await getAccessibleLesson(lessonId, user);

  await lesson.populate([
    {
      path: "rescheduleHistory.previousInstructor",
      select: "employeeId gender",
    },
    {
      path: "rescheduleHistory.previousVehicle",
      select: "registrationNumber brand model",
    },
    {
      path: "rescheduleHistory.rescheduledBy",
      select: "name role",
    },
  ]);

  return {
    lessonId: lesson._id,

    rescheduleCount: lesson.rescheduleCount,

    lastRescheduledAt: lesson.lastRescheduledAt,

    history: lesson.rescheduleHistory,
  };
};
