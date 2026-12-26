import mongoose from "mongoose";

import instructorModel from "../models/instructor.model.js";
import vehicleModel from "../models/vehicle.model.js";
import slotLockModel from "../models/slotLock.model.js";
import lessonModel from "../models/lesson.model.js";
import trainingSessionModel from "../models/trainingSession.model.js";
import enrollmentModel from "../models/enrollment.model.js";
import userModel from "../models/user.model.js";

import { bookLesson } from "./booking.service.js";

import {
  fail,
  SLOT_MS,
  getISTParts,
  validateSlot,
} from "../utils/slot.utils.js";

// ================= VALIDATE ENROLLMENT =================

export const getBookingEnrollment = async (enrollmentId, user) => {
  if (!mongoose.isObjectIdOrHexString(enrollmentId)) {
    fail(400, "Invalid enrollment ID");
  }

  const enrollment = await enrollmentModel.findById(enrollmentId);

  if (!enrollment) {
    fail(404, "Enrollment not found");
  }

  const isStaff = ["owner", "admin"].includes(user.role);

  if (
    !isStaff &&
    (user.role !== "learner" ||
      enrollment.learner.toString() !== user.id.toString())
  ) {
    fail(403, "You cannot access this enrollment");
  }

  if (enrollment.status !== "active") {
    fail(400, "Enrollment is not active");
  }

  if (enrollment.practicalCredits.available < 1) {
    fail(400, "No available lesson credits");
  }

  const learner = await userModel.findOne({
    _id: enrollment.learner,
    role: "learner",
    status: "active",
    verified: true,
  });

  if (!learner) {
    fail(400, "Learner account is unavailable");
  }

  return enrollment;
};

// ================= VALIDATE PREFERENCES =================

const validatePreferences = (preferences, enrollment) => {
  if (
    !preferences ||
    typeof preferences !== "object" ||
    Array.isArray(preferences)
  ) {
    fail(400, "Invalid preferences");
  }

  const {
    instructorGender = "any",
    homePickup = false,
    pickupAddress = enrollment.pickupAddress || "",
  } = preferences;

  if (!["any", "male", "female", "other"].includes(instructorGender)) {
    fail(400, "Invalid instructor gender preference");
  }

  if (typeof homePickup !== "boolean") {
    fail(400, "Invalid home pickup preference");
  }

  if (homePickup && !enrollment.courseSnapshot.includesHomePickup) {
    fail(400, "Home pickup is not included in this course");
  }

  if (
    homePickup &&
    (typeof pickupAddress !== "string" || !pickupAddress.trim())
  ) {
    fail(400, "Pickup address is required");
  }

  return {
    instructorGender,
    homePickup,
    pickupAddress: homePickup ? pickupAddress.trim() : "",
  };
};

// ================= ELIGIBLE INSTRUCTORS =================

export const getEligibleInstructors = async ({
  vehicleType,
  startTime,
  endTime,
  instructorGender = "any",
  session = null,
}) => {
  const filter = {
    status: "active",
    vehicleTypes: vehicleType,
    "drivingLicence.verified": true,
    "drivingLicence.issueDate": { $lte: startTime },
    "drivingLicence.expiryDate": { $gt: endTime },
  };

  if (instructorGender !== "any") {
    filter.gender = instructorGender;
  }

  const instructors = await instructorModel.find(filter).session(session);

  const activeUsers = await userModel
    .find({
      _id: {
        $in: instructors.map((instructor) => instructor.user),
      },
      role: "instructor",
      status: "active",
      verified: true,
    })
    .select("_id")
    .session(session);

  const activeUserIds = new Set(activeUsers.map((user) => user._id.toString()));

  const start = getISTParts(startTime);
  const end = getISTParts(endTime);

  const startClock = `${start.hour}:${start.minute}`;
  const endClock = `${end.hour}:${end.minute}`;

  return instructors.filter((instructor) => {
    if (!activeUserIds.has(instructor.user.toString())) {
      return false;
    }

    const withinShift =
      startClock >= instructor.workingHours.startTime &&
      endClock <= instructor.workingHours.endTime;

    const weeklyOff = instructor.weeklyOffs.includes(
      start.weekday.toLowerCase(),
    );

    const onLeave = instructor.leaves.some(
      (leave) =>
        leave.status === "approved" &&
        leave.startDate < endTime &&
        leave.endDate > startTime,
    );

    return withinShift && !weeklyOff && !onLeave;
  });
};

// ================= ELIGIBLE VEHICLES =================

export const getEligibleVehicles = async ({
  vehicleType,
  endTime,
  session = null,
}) => {
  const filter = {
    status: "active",
    vehicleType,
    "insurance.expiryDate": { $gt: endTime },
  };

  if (vehicleType === "car") {
    filter.hasDualControls = true;
  }

  const vehicles = await vehicleModel.find(filter).session(session);

  return vehicles.filter((vehicle) => {
    const validPUC =
      vehicle.fuelType === "electric" ||
      (vehicle.puc?.expiryDate && vehicle.puc.expiryDate > endTime);

    const validFitness =
      !vehicle.fitnessCertificate?.expiryDate ||
      vehicle.fitnessCertificate.expiryDate > endTime;

    return validPUC && validFitness;
  });
};

// ================= FREE RESOURCES =================

export const getFreeResources = async ({
  learnerId,
  instructors,
  vehicles,
  startTime,
  endTime,
  excludeLessonId = null,
  session = null,
}) => {
  const filter = {
    slotStart: {
      $gte: startTime,
      $lt: endTime,
    },

    $or: [
      {
        resourceType: "learner",
        resourceId: learnerId,
      },
      {
        resourceType: "instructor",
        resourceId: {
          $in: instructors.map((i) => i._id),
        },
      },
      {
        resourceType: "vehicle",
        resourceId: {
          $in: vehicles.map((v) => v._id),
        },
      },
    ],
  };

  // Both practical lessons and training sessions use this collection.
  // Ignore only the current practical lesson; training locks still count.

  if (excludeLessonId) {
    filter.lesson = {
      $ne: excludeLessonId,
    };
  }

  const locks = await slotLockModel.find(filter).session(session).lean();

  const learnerBusy = locks.some((lock) => lock.resourceType === "learner");

  const busyInstructors = new Set(
    locks
      .filter((lock) => lock.resourceType === "instructor")
      .map((lock) => lock.resourceId.toString()),
  );

  const busyVehicles = new Set(
    locks
      .filter((lock) => lock.resourceType === "vehicle")
      .map((lock) => lock.resourceId.toString()),
  );

  return {
    learnerBusy,

    instructors: instructors.filter(
      (i) => !busyInstructors.has(i._id.toString()),
    ),

    vehicles: vehicles.filter((v) => !busyVehicles.has(v._id.toString())),
  };
};

// ================= WORKLOAD BALANCING =================

export const rankResources = async (
  resources,
  field,
  startTime,
  session = null,
  excludeLessonId = null,
) => {
  if (!resources.length) {
    return [];
  }

  const parts = getISTParts(startTime);

  const date = `${parts.year}-${parts.month}-${parts.day}`;

  const dayStart = new Date(`${date}T00:00:00+05:30`);

  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

  const filter = {
    [field]: {
      $in: resources.map((resource) => resource._id),
    },

    startTime: {
      $gte: dayStart,
      $lt: dayEnd,
    },

    status: {
      $in: ["scheduled", "in_progress", "completed"],
    },
  };

  // Do not count the lesson being rescheduled

  if (excludeLessonId) {
    filter._id = {
      $ne: new mongoose.Types.ObjectId(excludeLessonId),
    };
  }

  const workload = await lessonModel
    .aggregate([
      {
        $match: filter,
      },
      {
        $group: {
          _id: `$${field}`,
          totalMinutes: {
            $sum: "$durationMins",
          },
        },
      },
    ])
    .session(session);

  const workloadMap = new Map(
    workload.map((item) => [item._id.toString(), item.totalMinutes]),
  );

  // Include simulator/theory teaching in instructor workload balancing.
  // Vehicle workloads remain practical-only.
  if (field === "instructor") {
    const trainingWorkload = await trainingSessionModel
      .aggregate([
        {
          $match: {
            instructor: { $in: resources.map((resource) => resource._id) },
            startTime: { $gte: dayStart, $lt: dayEnd },
            status: { $in: ["scheduled", "in_progress", "completed"] },
          },
        },
        {
          $group: {
            _id: "$instructor",
            totalMinutes: { $sum: "$durationMinutes" },
          },
        },
      ])
      .session(session);

    for (const item of trainingWorkload) {
      const id = item._id.toString();
      workloadMap.set(id, (workloadMap.get(id) || 0) + item.totalMinutes);
    }
  }

  return [...resources].sort((a, b) => {
    const aLoad = workloadMap.get(a._id.toString()) || 0;

    const bLoad = workloadMap.get(b._id.toString()) || 0;

    return aLoad - bLoad || a._id.toString().localeCompare(b._id.toString());
  });
};

// ================= SELECT BEST RESOURCES =================

export const selectBestResources = async ({
  learnerId,
  vehicleType,
  durationMins,
  startTime,
  instructorGender = "any",
  excludeLessonId = null,
  session = null,
}) => {
  if (![30, 45, 60].includes(durationMins)) {
    fail(400, "Invalid lesson duration");
  }

  const start = new Date(startTime);

  const end = new Date(start.getTime() + durationMins * 60 * 1000);

  validateSlot(start, end);

  // Find eligible instructors

  const instructors = await getEligibleInstructors({
    vehicleType,
    startTime: start,
    endTime: end,
    instructorGender,
    session,
  });

  // Find eligible vehicles

  const vehicles = await getEligibleVehicles({
    vehicleType,
    endTime: end,
    session,
  });

  // Remove already booked resources

  const free = await getFreeResources({
    learnerId,
    instructors,
    vehicles,
    startTime: start,
    endTime: end,
    excludeLessonId,
    session,
  });

  if (free.learnerBusy || !free.instructors.length || !free.vehicles.length) {
    return null;
  }

  // Rank instructors by daily workload

  const rankedInstructors = await rankResources(
    free.instructors,
    "instructor",
    start,
    session,
    excludeLessonId,
  );

  // Rank vehicles by daily usage

  const rankedVehicles = await rankResources(
    free.vehicles,
    "vehicle",
    start,
    session,
    excludeLessonId,
  );

  return {
    instructor: rankedInstructors[0],
    vehicle: rankedVehicles[0],
    startTime: start,
    endTime: end,
  };
};

// ================= AVAILABLE SLOTS =================

export const getAvailableSlots = async ({
  enrollmentId,
  date,
  preferences = {},
  user,
}) => {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    fail(400, "Date must be in YYYY-MM-DD format");
  }

  const validDate = new Date(`${date}T00:00:00Z`);

  if (
    Number.isNaN(validDate.getTime()) ||
    validDate.toISOString().slice(0, 10) !== date
  ) {
    fail(400, "Invalid date");
  }

  const enrollment = await getBookingEnrollment(enrollmentId, user);

  const selectedPreferences = validatePreferences(preferences, enrollment);

  const { vehicleType, durationMins } = enrollment.courseSnapshot;

  if (![30, 45, 60].includes(durationMins)) {
    fail(400, "Invalid lesson duration");
  }

  const dayStart = new Date(`${date}T06:00:00+05:30`);

  const dayEnd = new Date(`${date}T20:00:00+05:30`);

  const durationMs = durationMins * 60 * 1000;

  const availableSlots = [];

  for (
    let time = dayStart.getTime();
    time + durationMs <= dayEnd.getTime();
    time += SLOT_MS
  ) {
    // Ignore past timings

    if (time <= Date.now()) {
      continue;
    }

    const startTime = new Date(time);

    const endTime = new Date(time + durationMs);

    const instructors = await getEligibleInstructors({
      vehicleType,
      startTime,
      endTime,
      instructorGender: selectedPreferences.instructorGender,
    });

    const vehicles = await getEligibleVehicles({
      vehicleType,
      endTime,
    });

    const free = await getFreeResources({
      learnerId: enrollment.learner,
      instructors,
      vehicles,
      startTime,
      endTime,
    });

    if (!free.learnerBusy && free.instructors.length && free.vehicles.length) {
      availableSlots.push({
        startTime,
        endTime,
        durationMins,
        availableInstructors: free.instructors.length,
        availableVehicles: free.vehicles.length,
      });
    }
  }

  return availableSlots;
};

// ================= AUTOMATIC BOOKING =================

export const autoBookLesson = async ({
  enrollmentId,
  startTime,
  preferences = {},
  user,
}) => {
  if (
    typeof startTime !== "string" ||
    !/(Z|[+-]\d{2}:\d{2})$/.test(startTime)
  ) {
    fail(400, "Start time must include a timezone");
  }

  const enrollment = await getBookingEnrollment(enrollmentId, user);

  const selectedPreferences = validatePreferences(preferences, enrollment);

  const { vehicleType, durationMins } = enrollment.courseSnapshot;

  // Maximum three attempts in case of slot conflicts

  for (let attempt = 0; attempt < 3; attempt++) {
    const selected = await selectBestResources({
      learnerId: enrollment.learner,
      vehicleType,
      durationMins,
      startTime,
      instructorGender: selectedPreferences.instructorGender,
    });

    if (!selected) {
      fail(409, "No suitable resources available");
    }

    try {
      return await bookLesson({
        enrollmentId,
        instructorId: selected.instructor._id,
        vehicleId: selected.vehicle._id,
        startTime: selected.startTime,
        preferences: selectedPreferences,
        bookedBy: user.id,
      });
    } catch (error) {
      if (error.code !== 11000) {
        throw error;
      }
    }
  }

  fail(409, "Slot is no longer available. Please try again");
};
