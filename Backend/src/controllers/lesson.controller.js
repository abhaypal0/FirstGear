import mongoose from "mongoose";
import { bookLesson } from "../services/booking.service.js";
import lessonModel from "../models/lesson.model.js";
import enrollmentModel from "../models/enrollment.model.js";
import instructorModel from "../models/instructor.model.js";
import vehicleModel from "../models/vehicle.model.js";
import userModel from "../models/user.model.js";

import { asyncHandler } from "../utils/asyncHandler.js";

import {
  fail,
  getISTParts,
  validateSlot,
  reserveSlots,
  releaseSlots,
} from "../utils/slot.utils.js";

// ================= HELPER FUNCTIONS =================

const isStaff = (req) => ["owner", "admin"].includes(req.user.role);

const validateId = (id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    fail(400, "Invalid ID");
  }
};

const findLesson = async (id, session = null) => {
  validateId(id);

  const lesson = await lessonModel.findById(id).session(session);

  if (!lesson) {
    fail(404, "Lesson not found");
  }

  return lesson;
};

// ================= CHECK LESSON ACCESS =================

const checkLessonAccess = async (req, lesson) => {
  if (isStaff(req)) return;

  if (
    req.user.role === "learner" &&
    lesson.learner.toString() === req.user.id.toString()
  ) {
    return;
  }

  if (req.user.role === "instructor") {
    const instructor = await instructorModel.findOne({
      user: req.user.id,
    });

    if (instructor && instructor._id.equals(lesson.instructor)) {
      return;
    }
  }

  fail(403, "You cannot access this lesson");
};

// ================= TRANSACTION HELPER =================

const runTransaction = async (callback) => {
  const session = await mongoose.startSession();

  try {
    return await session.withTransaction(() => callback(session));
  } finally {
    await session.endSession();
  }
};

// ================= CREATE LESSON =================

export const createLesson = asyncHandler(async (req, res) => {
  const {
    enrollmentId,
    instructorId,
    vehicleId,
    startTime,
    preferences = {},
  } = req.body;

  const lesson = await bookLesson({
    enrollmentId,
    instructorId,
    vehicleId,
    startTime,
    preferences,
    bookedBy: req.user.id,
  });

  res.status(201).json({
    success: true,
    message: "Lesson created successfully",
    lesson,
  });
});

// ================= GET ALL LESSONS =================

export const getAllLessons = asyncHandler(async (req, res) => {
  const { status, instructorId, learnerId, vehicleId } = req.query;

  const filter = {};

  if (status) {
    const statuses = [
      "scheduled",
      "in_progress",
      "completed",
      "cancelled",
      "no_show",
    ];

    if (!statuses.includes(status)) {
      fail(400, "Invalid lesson status");
    }

    filter.status = status;
  }

  if (instructorId) {
    validateId(instructorId);
    filter.instructor = instructorId;
  }

  if (learnerId) {
    validateId(learnerId);
    filter.learner = learnerId;
  }

  if (vehicleId) {
    validateId(vehicleId);
    filter.vehicle = vehicleId;
  }

  const lessons = await lessonModel
    .find(filter)
    .populate("learner", "name phone")
    .populate("instructor", "employeeId user")
    .populate("vehicle", "registrationNumber brand model")
    .sort({ startTime: 1 });

  res.status(200).json({
    success: true,
    count: lessons.length,
    lessons,
  });
});

// ================= GET LESSON BY ID =================

export const getLessonById = asyncHandler(async (req, res) => {
  const lesson = await findLesson(req.params.id);

  await checkLessonAccess(req, lesson);

  await lesson.populate([
    { path: "learner", select: "name phone" },
    { path: "instructor", select: "employeeId user" },
    {
      path: "vehicle",
      select: "registrationNumber brand model",
    },
  ]);

  res.status(200).json({
    success: true,
    lesson,
  });
});

// ================= GET LEARNER LESSONS =================

export const getMyLessons = asyncHandler(async (req, res) => {
  const lessons = await lessonModel
    .find({ learner: req.user.id })
    .populate("vehicle", "registrationNumber brand model")
    .populate({
      path: "instructor",
      select: "employeeId user",
      populate: {
        path: "user",
        select: "name",
      },
    })
    .sort({ startTime: 1 });

  res.status(200).json({
    success: true,
    count: lessons.length,
    lessons,
  });
});

// ================= GET INSTRUCTOR LESSONS =================

export const getInstructorLessons = asyncHandler(async (req, res) => {
  const instructor = await instructorModel.findOne({
    user: req.user.id,
  });

  if (!instructor) {
    fail(404, "Instructor profile not found");
  }

  const lessons = await lessonModel
    .find({ instructor: instructor._id })
    .populate("learner", "name phone")
    .populate("vehicle", "registrationNumber brand model")
    .sort({ startTime: 1 });

  res.status(200).json({
    success: true,
    count: lessons.length,
    lessons,
  });
});

// ================= START LESSON =================

export const startLesson = asyncHandler(async (req, res) => {
  const lesson = await findLesson(req.params.id);

  await checkLessonAccess(req, lesson);

  if (lesson.status !== "scheduled") {
    fail(400, "Only scheduled lessons can be started");
  }

  const now = new Date();

  if (now < lesson.startTime || now >= lesson.endTime) {
    fail(400, "Lesson is outside its scheduled time");
  }

  const instructor = await instructorModel.findById(lesson.instructor);

  const vehicle = await vehicleModel.findById(lesson.vehicle);

  if (
    !instructor ||
    instructor.status !== "active" ||
    !instructor.drivingLicence.verified ||
    instructor.drivingLicence.expiryDate <= lesson.endTime ||
    instructor.leaves.some(
      (leave) =>
        leave.status === "approved" &&
        leave.startDate < lesson.endTime &&
        leave.endDate > now,
    )
  ) {
    fail(400, "Instructor is unavailable");
  }

  if (
    !vehicle ||
    vehicle.status !== "active" ||
    vehicle.insurance.expiryDate <= lesson.endTime ||
    (vehicle.fuelType !== "electric" &&
      (!vehicle.puc?.expiryDate || vehicle.puc.expiryDate <= lesson.endTime)) ||
    (vehicle.fitnessCertificate?.expiryDate &&
      vehicle.fitnessCertificate.expiryDate <= lesson.endTime)
  ) {
    fail(400, "Vehicle is unavailable");
  }

  lesson.status = "in_progress";
  lesson.actualStartTime = now;

  await lesson.save();

  res.status(200).json({
    success: true,
    message: "Lesson started successfully",
    lesson,
  });
});

// ================= COMPLETE LESSON =================

export const completeLesson = asyncHandler(async (req, res) => {
  const lesson = await runTransaction(async (session) => {
    const lesson = await findLesson(req.params.id, session);

    await checkLessonAccess(req, lesson);

    if (lesson.status !== "in_progress" || lesson.creditStatus !== "reserved") {
      fail(400, "Lesson cannot be completed");
    }

    const enrollment = await enrollmentModel
      .findById(lesson.enrollment)
      .session(session);

    if (!enrollment || enrollment.practicalCredits.reserved < 1) {
      fail(409, "Invalid lesson credit balance");
    }

    lesson.status = "completed";
    lesson.creditStatus = "consumed";
    lesson.actualEndTime = new Date();

    if (typeof req.body.instructorRemarks === "string") {
      lesson.instructorRemarks = req.body.instructorRemarks;
    }

    enrollment.practicalCredits.reserved -= 1;
    enrollment.practicalCredits.completed += 1;

    await lesson.save({ session });
    await enrollment.save({ session });

    return lesson;
  });

  res.status(200).json({
    success: true,
    message: "Lesson completed successfully",
    lesson,
  });
});

// ================= CANCEL LESSON =================

export const cancelLesson = asyncHandler(async (req, res) => {
  const { reason, schoolCancellation = false } = req.body;

  if (typeof reason !== "string" || !reason.trim()) {
    fail(400, "Cancellation reason is required");
  }

  if (typeof schoolCancellation !== "boolean") {
    fail(400, "Invalid cancellation type");
  }

  if (schoolCancellation && !isStaff(req)) {
    fail(403, "Only staff can cancel on behalf of school");
  }

  const lesson = await runTransaction(async (session) => {
    const lesson = await findLesson(req.params.id, session);

    await checkLessonAccess(req, lesson);

    if (lesson.status !== "scheduled" || lesson.creditStatus !== "reserved") {
      fail(400, "Lesson cannot be cancelled");
    }

    const now = new Date();

    if (now >= lesson.startTime && !schoolCancellation) {
      fail(400, "Lesson start time has passed");
    }

    const enrollment = await enrollmentModel
      .findById(lesson.enrollment)
      .session(session);

    if (!enrollment || enrollment.practicalCredits.reserved < 1) {
      fail(409, "Invalid lesson credit balance");
    }

    const hoursRemaining = (lesson.startTime - now) / (1000 * 60 * 60);

    const refundCredit = schoolCancellation || hoursRemaining >= 3;

    enrollment.practicalCredits.reserved -= 1;

    if (refundCredit) {
      enrollment.practicalCredits.available += 1;
      lesson.creditStatus = "refunded";
    } else {
      enrollment.practicalCredits.forfeited += 1;
      lesson.creditStatus = "forfeited";
    }

    lesson.status = "cancelled";
    lesson.cancellationReason = reason.trim();
    lesson.cancelledAt = now;
    lesson.cancelledBy = req.user.id;

    await releaseSlots(lesson._id, session);

    await lesson.save({ session });
    await enrollment.save({ session });

    return lesson;
  });

  res.status(200).json({
    success: true,
    message: "Lesson cancelled successfully",
    creditStatus: lesson.creditStatus,
    lesson,
  });
});

// ================= MARK NO SHOW =================

export const markNoShow = asyncHandler(async (req, res) => {
  const lesson = await runTransaction(async (session) => {
    const lesson = await findLesson(req.params.id, session);

    await checkLessonAccess(req, lesson);

    if (lesson.status !== "scheduled" || lesson.creditStatus !== "reserved") {
      fail(400, "Lesson cannot be marked as no-show");
    }

    if (new Date() < lesson.endTime) {
      fail(400, "Scheduled lesson time has not ended");
    }

    const enrollment = await enrollmentModel
      .findById(lesson.enrollment)
      .session(session);

    if (!enrollment || enrollment.practicalCredits.reserved < 1) {
      fail(409, "Invalid lesson credit balance");
    }

    lesson.status = "no_show";
    lesson.creditStatus = "forfeited";

    enrollment.practicalCredits.reserved -= 1;
    enrollment.practicalCredits.forfeited += 1;

    await lesson.save({ session });
    await enrollment.save({ session });

    return lesson;
  });

  res.status(200).json({
    success: true,
    message: "Learner marked as absent",
    lesson,
  });
});

// ================= ADD LESSON REMARKS =================

export const addLessonRemarks = asyncHandler(async (req, res) => {
  const { remarks } = req.body;

  if (typeof remarks !== "string" || !remarks.trim()) {
    fail(400, "Remarks are required");
  }

  const lesson = await findLesson(req.params.id);

  await checkLessonAccess(req, lesson);

  if (!["in_progress", "completed"].includes(lesson.status)) {
    fail(400, "Remarks cannot be added to this lesson");
  }

  lesson.instructorRemarks = remarks.trim();

  await lesson.save();

  res.status(200).json({
    success: true,
    message: "Remarks added successfully",
    lesson,
  });
});
