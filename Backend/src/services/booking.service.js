import mongoose from "mongoose";

import lessonModel from "../models/lesson.model.js";
import enrollmentModel from "../models/enrollment.model.js";
import instructorModel from "../models/instructor.model.js";
import vehicleModel from "../models/vehicle.model.js";
import userModel from "../models/user.model.js";

import {
  fail,
  getISTParts,
  validateSlot,
  reserveSlots,
} from "../utils/slot.utils.js";

import { notifyLessonEvent } from "./notification.service.js";

// ================= CONSTANTS =================

const STAFF_ROLES = ["owner", "admin"];

const LESSON_DURATIONS = [30, 45, 60];

const GENDER_PREFERENCES = ["any", "male", "female", "other"];

// ================= VALIDATE ID =================

const validateId = (id, field = "ID") => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    fail(400, `Invalid ${field}`);
  }
};

// ================= VALIDATE PREFERENCES =================

const validatePreferences = (preferences) => {
  if (
    !preferences ||
    typeof preferences !== "object" ||
    Array.isArray(preferences)
  ) {
    fail(400, "Invalid preferences");
  }

  const { instructorGender = "any", homePickup = false } = preferences;

  if (!GENDER_PREFERENCES.includes(instructorGender)) {
    fail(400, "Invalid instructor gender preference");
  }

  if (typeof homePickup !== "boolean") {
    fail(400, "Invalid home pickup preference");
  }

  return {
    instructorGender,
    homePickup,
    pickupAddress: preferences.pickupAddress,
  };
};

// ================= TRANSACTION =================

const runTransaction = async (callback) => {
  const session = await mongoose.startSession();

  try {
    return await session.withTransaction(() => callback(session));
  } finally {
    await session.endSession();
  }
};

// ================= BOOK LESSON =================

export const bookLesson = async ({
  enrollmentId,
  instructorId,
  vehicleId,
  startTime,
  preferences = {},
  bookedBy,
}) => {
  // ================= VALIDATE REQUEST =================

  validateId(enrollmentId, "enrollment ID");
  validateId(instructorId, "instructor ID");
  validateId(vehicleId, "vehicle ID");
  validateId(bookedBy, "booking user ID");

  const selectedPreferences = validatePreferences(preferences);

  if (!startTime) {
    fail(400, "Start time is required");
  }

  return runTransaction(async (session) => {
    // ================= CHECK ENROLLMENT =================

    const enrollment = await enrollmentModel
      .findById(enrollmentId)
      .session(session);

    if (!enrollment) {
      fail(404, "Enrollment not found");
    }

    // ================= CHECK BOOKING AUTHORIZATION =================

    const bookingUser = await userModel
      .findOne({
        _id: bookedBy,
        status: "active",
        verified: true,
      })
      .session(session);

    if (!bookingUser) {
      fail(403, "Booking user is unavailable");
    }

    const isStaff = STAFF_ROLES.includes(bookingUser.role);

    const isEnrollmentLearner =
      bookingUser.role === "learner" &&
      String(enrollment.learner) === String(bookingUser._id);

    if (!isStaff && !isEnrollmentLearner) {
      fail(403, "You cannot book lessons for this enrollment");
    }

    // ================= CHECK ENROLLMENT STATUS =================

    if (enrollment.status !== "active") {
      fail(400, "Enrollment is not active");
    }

    if (enrollment.practicalCredits.available < 1) {
      fail(400, "No available lesson credits");
    }

    // ================= CHECK LEARNER =================

    const learner = await userModel
      .findOne({
        _id: enrollment.learner,
        role: "learner",
        status: "active",
        verified: true,
      })
      .session(session);

    if (!learner) {
      fail(400, "Learner account is unavailable");
    }

    // ================= LESSON TIMING =================

    const { vehicleType, durationMins } = enrollment.courseSnapshot;

    if (!LESSON_DURATIONS.includes(durationMins)) {
      fail(400, "Invalid lesson duration");
    }

    const start = new Date(startTime);

    if (!Number.isFinite(start.getTime())) {
      fail(400, "Invalid start time");
    }

    const end = new Date(start.getTime() + durationMins * 60 * 1000);

    validateSlot(start, end);

    // ================= CHECK INSTRUCTOR =================

    const instructor = await instructorModel
      .findById(instructorId)
      .session(session);

    if (!instructor || instructor.status !== "active") {
      fail(400, "Instructor is unavailable");
    }

    const instructorUser = await userModel
      .findOne({
        _id: instructor.user,
        role: "instructor",
        status: "active",
        verified: true,
      })
      .session(session);

    if (!instructorUser) {
      fail(400, "Instructor account is unavailable");
    }

    if (!instructor.vehicleTypes.includes(vehicleType)) {
      fail(400, "Instructor cannot teach this vehicle type");
    }

    // ================= CHECK DRIVING LICENCE =================

    if (
      !instructor.drivingLicence?.verified ||
      !instructor.drivingLicence.issueDate ||
      !instructor.drivingLicence.expiryDate ||
      instructor.drivingLicence.issueDate > start ||
      instructor.drivingLicence.expiryDate <= end
    ) {
      fail(400, "Instructor licence is invalid");
    }

    // ================= CHECK WORKING HOURS =================

    const startIST = getISTParts(start);

    const endIST = getISTParts(end);

    const startClock = `${startIST.hour}:${startIST.minute}`;

    const endClock = `${endIST.hour}:${endIST.minute}`;

    if (
      startClock < instructor.workingHours.startTime ||
      endClock > instructor.workingHours.endTime
    ) {
      fail(400, "Lesson is outside instructor working hours");
    }

    // ================= CHECK WEEKLY OFF =================

    if (instructor.weeklyOffs.includes(startIST.weekday.toLowerCase())) {
      fail(400, "Instructor has a weekly off");
    }

    // ================= CHECK LEAVES =================

    const onLeave = instructor.leaves.some(
      (leave) =>
        leave.status === "approved" &&
        leave.startDate < end &&
        leave.endDate > start,
    );

    if (onLeave) {
      fail(400, "Instructor is on leave");
    }

    // ================= CHECK GENDER PREFERENCE =================

    if (
      selectedPreferences.instructorGender !== "any" &&
      selectedPreferences.instructorGender !== instructor.gender
    ) {
      fail(400, "Instructor gender preference does not match");
    }

    // ================= CHECK VEHICLE =================

    const vehicle = await vehicleModel.findById(vehicleId).session(session);

    if (!vehicle || vehicle.status !== "active") {
      fail(400, "Vehicle is unavailable");
    }

    if (vehicle.vehicleType !== vehicleType) {
      fail(400, "Vehicle type does not match course");
    }

    // ================= CHECK DUAL CONTROLS =================

    if (vehicleType === "car" && !vehicle.hasDualControls) {
      fail(400, "Car must have dual controls");
    }

    // ================= CHECK INSURANCE =================

    if (!vehicle.insurance?.expiryDate || vehicle.insurance.expiryDate <= end) {
      fail(400, "Vehicle insurance is invalid");
    }

    // ================= CHECK PUC =================

    if (
      vehicle.fuelType !== "electric" &&
      (!vehicle.puc?.expiryDate || vehicle.puc.expiryDate <= end)
    ) {
      fail(400, "Vehicle PUC is invalid");
    }

    // ================= CHECK FITNESS =================

    if (
      vehicle.fitnessCertificate?.expiryDate &&
      vehicle.fitnessCertificate.expiryDate <= end
    ) {
      fail(400, "Vehicle fitness certificate is invalid");
    }

    // ================= CHECK HOME PICKUP =================

    let pickupAddress = "";

    if (selectedPreferences.homePickup) {
      if (!enrollment.courseSnapshot.includesHomePickup) {
        fail(400, "Home pickup is not included in this course");
      }

      const address =
        selectedPreferences.pickupAddress ?? enrollment.pickupAddress;

      if (typeof address !== "string" || !address.trim()) {
        fail(400, "Pickup address is required");
      }

      pickupAddress = address.trim();
    }

    // ================= CREATE LESSON =================

    const [newLesson] = await lessonModel.create(
      [
        {
          learner: enrollment.learner,

          enrollment: enrollment._id,

          instructor: instructor._id,

          vehicle: vehicle._id,

          vehicleType,

          durationMins,

          startTime: start,

          endTime: end,

          preferences: {
            instructorGender: selectedPreferences.instructorGender,

            homePickup: selectedPreferences.homePickup,

            pickupAddress,
          },

          bookedBy,
        },
      ],
      { session },
    );

    // ================= RESERVE SHARED SLOTS =================

    // Shared SlotLock collection prevents conflicts with:
    // 1. Practical lessons
    // 2. Simulator sessions
    // 3. Theory sessions

    await reserveSlots(newLesson, session);

    // ================= RESERVE PRACTICAL CREDIT =================

    enrollment.practicalCredits.available -= 1;

    enrollment.practicalCredits.reserved += 1;

    await enrollment.save({ session });

    // ================= BOOKING NOTIFICATION =================

    await notifyLessonEvent({
      lesson: newLesson,
      type: "lesson_booked",
      session,
    });

    // ================= RETURN LESSON =================

    return newLesson;
  });
};
