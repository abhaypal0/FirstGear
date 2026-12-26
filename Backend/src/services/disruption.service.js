
import mongoose from "mongoose";

import disruptionModel from "../models/disruption.model.js";
import lessonModel from "../models/lesson.model.js";
import enrollmentModel from "../models/enrollment.model.js";
import userModel from "../models/user.model.js";

import {
  fail,
  SLOT_MS,
  validateSlot,
  replaceSlotLocks,
  releaseSlots,
} from "../utils/slot.utils.js";

import {
  getEligibleInstructors,
  getEligibleVehicles,
  getFreeResources,
  rankResources,
} from "./scheduling.service.js";

import {
  notifyDisruptionEvent,
} from "./notification.service.js";

// ================= TRANSACTION =================

const runTransaction = async (callback) => {
  const session = await mongoose.startSession();

  try {
    return await session.withTransaction(() =>
      callback(session)
    );
  } catch (error) {
    if (error.code === 11000) {
      fail(409, "Resource conflict. Please retry");
    }

    throw error;
  } finally {
    await session.endSession();
  }
};

// ================= ROLE CHECK =================

const isStaff = (user) =>
  ["owner", "admin"].includes(user.role);

// ================= DISRUPTION ACCESS =================

const getAccessibleDisruption = async (
  disruptionId,
  user,
  session = null
) => {
  if (!mongoose.isObjectIdOrHexString(disruptionId)) {
    fail(400, "Invalid disruption ID");
  }

  const disruption = await disruptionModel
    .findById(disruptionId)
    .session(session);

  if (!disruption) {
    fail(404, "Disruption not found");
  }

  if (
    !isStaff(user) &&
    (
      user.role !== "learner" ||
      disruption.learner.toString() !== user.id.toString()
    )
  ) {
    fail(403, "Access denied");
  }

  return disruption;
};

// ================= GET AFFECTED LESSON =================

const getAffectedLesson = async (
  disruption,
  session = null,
  forCancellation = false
) => {
  if (!disruption.isOpen) {
    fail(400, "Disruption is already closed");
  }

  const lesson = await lessonModel
    .findById(disruption.lesson)
    .session(session);

  if (!lesson) {
    fail(404, "Lesson not found");
  }

  if (
    lesson.status !== "scheduled" ||
    lesson.creditStatus !== "reserved"
  ) {
    fail(400, "Lesson cannot be recovered");
  }

  if (
    lesson.currentDisruption?.toString() !==
    disruption._id.toString()
  ) {
    fail(409, "Disruption reference mismatch");
  }

  const enrollment = await enrollmentModel
    .findById(lesson.enrollment)
    .session(session);

  if (!enrollment) {
    fail(404, "Enrollment not found");
  }

  if (enrollment.practicalCredits.reserved < 1) {
    fail(400, "No reserved lesson credit found");
  }

  // Cancellation should not depend on active enrollment

  if (!forCancellation) {
    if (enrollment.status !== "active") {
      fail(400, "Enrollment is not active");
    }

    const learner = await userModel
      .findOne({
        _id: lesson.learner,
        role: "learner",
        status: "active",
        verified: true,
      })
      .session(session);

    if (!learner) {
      fail(400, "Learner account is unavailable");
    }
  }

  return lesson;
};

// ================= FIND FREE RESOURCES =================

const findFreeResources = async ({
  lesson,
  startTime,
  endTime,
  instructorGender,
  session = null,
}) => {
  const instructors = await getEligibleInstructors({
    vehicleType: lesson.vehicleType,
    startTime,
    endTime,
    instructorGender,
    session,
  });

  const vehicles = await getEligibleVehicles({
    vehicleType: lesson.vehicleType,
    endTime,
    session,
  });

  return await getFreeResources({
    learnerId: lesson.learner,
    instructors,
    vehicles,
    startTime,
    endTime,
    excludeLessonId: lesson._id,
    session,
  });
};

// ================= FIND REPLACEMENT =================

const findReplacement = async ({
  lesson,
  startTime,
  instructorGender,
  session = null,
}) => {
  const start = new Date(startTime);

  const end = new Date(
    start.getTime() +
    lesson.durationMins * 60 * 1000
  );

  validateSlot(start, end);

  const free = await findFreeResources({
    lesson,
    startTime: start,
    endTime: end,
    instructorGender,
    session,
  });

  if (
    free.learnerBusy ||
    !free.instructors.length ||
    !free.vehicles.length
  ) {
    return null;
  }

  // ================= RANK INSTRUCTORS =================

  const rankedInstructors = await rankResources(
    free.instructors,
    "instructor",
    start,
    session,
    lesson._id
  );

  // ================= RANK VEHICLES =================

  const rankedVehicles = await rankResources(
    free.vehicles,
    "vehicle",
    start,
    session,
    lesson._id
  );

  // Retain original instructor if available

  const instructor =
    rankedInstructors.find(
      (item) =>
        item._id.toString() ===
        lesson.instructor.toString()
    ) || rankedInstructors[0];

  // Retain original vehicle if available

  const vehicle =
    rankedVehicles.find(
      (item) =>
        item._id.toString() ===
        lesson.vehicle.toString()
    ) || rankedVehicles[0];

  return {
    instructor,
    vehicle,
    startTime: start,
    endTime: end,
  };
};

// ================= RESOLVE DISRUPTION =================

const resolveDisruption = async ({
  disruption,
  lesson,
  selected,
  tier,
  resolvedBy,
  session,
}) => {
  const timingChanged =
    lesson.startTime.getTime() !==
    selected.startTime.getTime();

  const resourceChanged =
    lesson.instructor.toString() !==
      selected.instructor._id.toString() ||
    lesson.vehicle.toString() !==
      selected.vehicle._id.toString();

  // ================= MAINTAIN HISTORY =================

  if (timingChanged || resourceChanged) {
    lesson.rescheduleHistory.push({
      previousStartTime: lesson.startTime,
      previousEndTime: lesson.endTime,

      previousInstructor: lesson.instructor,
      previousVehicle: lesson.vehicle,

      reason: disruption.reason,

      rescheduledBy: resolvedBy,
      rescheduledAt: new Date(),
    });
  }

  // ================= UPDATE COUNTERS =================

  if (timingChanged) {
    lesson.rescheduleCount += 1;
    lesson.lastRescheduledAt = new Date();
  }

  if (resourceChanged) {
    lesson.reassignmentCount += 1;
  }

  // ================= UPDATE LESSON =================

  lesson.instructor = selected.instructor._id;
  lesson.vehicle = selected.vehicle._id;

  lesson.startTime = selected.startTime;
  lesson.endTime = selected.endTime;

  lesson.disruptionStatus = "none";
  lesson.currentDisruption = null;

  // ================= REPLACE SLOT LOCKS =================

  await replaceSlotLocks(
    lesson,
    session
  );

  await lesson.save({ session });

  // ================= RESOLVE DISRUPTION =================

  disruption.recoveryTier = tier;

  disruption.proposedInstructor =
    selected.instructor._id;

  disruption.proposedVehicle =
    selected.vehicle._id;

  disruption.status = "resolved";
  disruption.isOpen = false;
  disruption.resolvedAt = new Date();

  disruption.resolutionNote =
    tier === 3
      ? "Lesson rescheduled without credit loss"
      : "Replacement assigned successfully";

  await disruption.save({ session });

  // ================= RECOVERY NOTIFICATION =================

  await notifyDisruptionEvent({
    disruption,
    lesson,
    session,
  });

  return {
    disruption,
    lesson,
  };
};

// ================= MOVE TO TIER 3 =================

const moveToPriorityRescheduling = async (
  disruption,
  lesson,
  session
) => {
  disruption.recoveryTier = 3;

  disruption.status = "awaiting_reschedule";

  disruption.proposedInstructor = null;
  disruption.proposedVehicle = null;

  disruption.resolutionNote =
    "Alternative lesson timing required";

  if (disruption.learnerConsent === "pending") {
    disruption.learnerConsent = "not_required";
  }

  lesson.disruptionStatus = "awaiting_reschedule";

  // Original booking is no longer usable.
  // Release resources but preserve reserved credit.

  await releaseSlots(
    lesson._id,
    session
  );

  // ================= SAVE CHANGES =================

  await disruption.save({ session });
  await lesson.save({ session });

  // ================= PRIORITY RESCHEDULING NOTIFICATION =================

  await notifyDisruptionEvent({
    disruption,
    lesson,
    session,
  });

  return {
    disruption,
    lesson,
  };
};

// ================= THREE-TIER RECOVERY =================

const executeRecovery = async (
  disruption,
  resolvedBy,
  session
) => {
  const lesson = await getAffectedLesson(
    disruption,
    session
  );

  // Original lesson timing has passed

  if (lesson.startTime.getTime() <= Date.now()) {
    return await moveToPriorityRescheduling(
      disruption,
      lesson,
      session
    );
  }

  // ================= TIER 1 =================

  // Find replacement matching learner preferences

  const exactMatch = await findReplacement({
    lesson,
    startTime: lesson.startTime,

    instructorGender:
      lesson.preferences.instructorGender,

    session,
  });

  if (exactMatch) {
    disruption.learnerConsent = "not_required";
    disruption.preferenceConflict = "";
    disruption.consentAt = null;

    return await resolveDisruption({
      disruption,
      lesson,
      selected: exactMatch,
      tier: 1,
      resolvedBy,
      session,
    });
  }

  // Do not overwrite an existing consent proposal.

  if (disruption.status === "awaiting_consent") {
    return {
      disruption,
      lesson,
    };
  }

  // ================= TIER 2 =================

  // Find alternative instructor requiring learner consent

  if (
    lesson.preferences.instructorGender !== "any" &&
    disruption.learnerConsent !== "rejected"
  ) {
    const alternative = await findReplacement({
      lesson,
      startTime: lesson.startTime,
      instructorGender: "any",
      session,
    });

    if (alternative) {
      disruption.recoveryTier = 2;

      disruption.proposedInstructor =
        alternative.instructor._id;

      disruption.proposedVehicle =
        alternative.vehicle._id;

      disruption.preferenceConflict =
        `Requested ${lesson.preferences.instructorGender} instructor, ` +
        `available ${alternative.instructor.gender} instructor`;

      disruption.learnerConsent = "pending";
      disruption.consentAt = null;

      disruption.status = "awaiting_consent";

      lesson.disruptionStatus = "awaiting_consent";

      // ================= SAVE PROPOSAL =================

      await disruption.save({ session });
      await lesson.save({ session });

      // ================= LEARNER CONSENT NOTIFICATION =================

      await notifyDisruptionEvent({
        disruption,
        lesson,
        session,
      });

      return {
        disruption,
        lesson,
      };
    }
  }

  // ================= TIER 3 =================

  // No suitable replacement available

  return await moveToPriorityRescheduling(
    disruption,
    lesson,
    session
  );
};

// ================= STAFF RECOVERY / RETRY =================

export const recoverDisruption = async ({
  disruptionId,
  user,
}) => {
  if (!isStaff(user)) {
    fail(403, "Only staff can initiate recovery");
  }

  return await runTransaction(async (session) => {
    const disruption = await getAccessibleDisruption(
      disruptionId,
      user,
      session
    );

    return await executeRecovery(
      disruption,
      user.id,
      session
    );
  });
};

// ================= CREATE DISRUPTION =================

const createDisruption = async ({
  lessonId,
  type,
  resourceId,
  reason,
  reportedBy,
  startDate,
  endDate,
}) => {
  return await runTransaction(async (session) => {
    const lesson = await lessonModel
      .findById(lessonId)
      .session(session);

    if (
      !lesson ||
      lesson.status !== "scheduled" ||
      lesson.creditStatus !== "reserved"
    ) {
      return null;
    }

    // ================= RECHECK AFFECTED RESOURCE =================

    const affectedResource =
      type === "vehicle_breakdown"
        ? lesson.vehicle
        : lesson.instructor;

    if (
      affectedResource.toString() !==
      resourceId.toString()
    ) {
      return null;
    }

    // ================= RECHECK DISRUPTION PERIOD =================

    if (
      lesson.endTime <= startDate ||
      (endDate && lesson.startTime >= endDate)
    ) {
      return null;
    }

    // ================= PREVENT DUPLICATE DISRUPTIONS =================

    const existing = await disruptionModel
      .findOne({
        lesson: lesson._id,
        isOpen: true,
      })
      .session(session);

    if (existing) {
      return existing;
    }

    // ================= CREATE DISRUPTION RECORD =================

    const [disruption] = await disruptionModel.create(
      [
        {
          type,

          lesson: lesson._id,
          learner: lesson.learner,

          originalInstructor: lesson.instructor,
          originalVehicle: lesson.vehicle,

          originalStartTime: lesson.startTime,
          originalEndTime: lesson.endTime,

          reason,
          reportedBy,
        },
      ],
      { session }
    );

    // ================= UPDATE LESSON =================

    lesson.disruptionStatus = "pending";

    lesson.currentDisruption = disruption._id;

    await lesson.save({ session });

    return disruption;
  });
};

// ================= HANDLE RESOURCE DISRUPTION =================

export const handleResourceDisruption = async ({
  type,
  resourceId,
  reason,
  reportedBy,
  startDate = new Date(),
  endDate = null,
}) => {
  // ================= VALIDATE DISRUPTION TYPE =================

  if (
    !["vehicle_breakdown", "instructor_sickness"]
      .includes(type)
  ) {
    fail(400, "Invalid disruption type");
  }

  // ================= VALIDATE IDS =================

  if (!mongoose.isObjectIdOrHexString(resourceId)) {
    fail(400, "Invalid resource ID");
  }

  if (!mongoose.isObjectIdOrHexString(reportedBy)) {
    fail(400, "Invalid reporter ID");
  }

  // ================= VALIDATE REASON =================

  if (
    typeof reason !== "string" ||
    !reason.trim()
  ) {
    fail(400, "Disruption reason is required");
  }

  // ================= VALIDATE PERIOD =================

  const from = new Date(startDate);

  const until = endDate
    ? new Date(endDate)
    : null;

  if (
    Number.isNaN(from.getTime()) ||
    (
      until &&
      (
        Number.isNaN(until.getTime()) ||
        until <= from
      )
    )
  ) {
    fail(400, "Invalid disruption period");
  }

  // ================= FIND AFFECTED LESSONS =================

  const field =
    type === "vehicle_breakdown"
      ? "vehicle"
      : "instructor";

  const filter = {
    [field]: resourceId,

    status: "scheduled",
    creditStatus: "reserved",

    endTime: {
      $gt: from,
    },
  };

  if (until) {
    filter.startTime = {
      $lt: until,
    };
  }

  const affectedLessons = await lessonModel
    .find(filter)
    .sort({ startTime: 1 });

  const results = [];

  // ================= RECOVER EACH LESSON =================

  for (const lesson of affectedLessons) {
    let disruption = null;

    try {
      disruption = await createDisruption({
        lessonId: lesson._id,

        type,
        resourceId,

        reason: reason.trim(),
        reportedBy,

        startDate: from,
        endDate: until,
      });

      if (!disruption) {
        results.push({
          lessonId: lesson._id,
          status: "skipped",
        });

        continue;
      }

      // ================= INTERNAL RECOVERY =================

      const result = await runTransaction(
        async (session) => {
          const current = await disruptionModel
            .findById(disruption._id)
            .session(session);

          if (!current) {
            fail(404, "Disruption not found");
          }

          if (!current.isOpen) {
            return {
              disruption: current,
            };
          }

          return await executeRecovery(
            current,
            reportedBy,
            session
          );
        }
      );

      // ================= STORE RECOVERY RESULT =================

      results.push({
        lessonId: lesson._id,

        disruptionId: disruption._id,

        recoveryTier:
          result.disruption.recoveryTier,

        status: result.disruption.status,
      });

    } catch (error) {
      results.push({
        lessonId: lesson._id,

        disruptionId: disruption?._id || null,

        status: "failed",

        message: error.message,
      });
    }
  }

  // ================= RETURN RECOVERY SUMMARY =================

  return {
    totalAffected: affectedLessons.length,

    resolved: results.filter(
      (item) => item.status === "resolved"
    ).length,

    awaitingConsent: results.filter(
      (item) => item.status === "awaiting_consent"
    ).length,

    awaitingReschedule: results.filter(
      (item) => item.status === "awaiting_reschedule"
    ).length,

    failed: results.filter(
      (item) => item.status === "failed"
    ).length,

    skipped: results.filter(
      (item) => item.status === "skipped"
    ).length,

    results,
  };
};

// ================= LEARNER CONSENT =================

export const respondToDisruption = async ({
  disruptionId,
  accepted,
  user,
}) => {
  // ================= VALIDATE LEARNER =================

  if (user.role !== "learner") {
    fail(403, "Only learner can provide consent");
  }

  if (typeof accepted !== "boolean") {
    fail(400, "Accepted must be a boolean");
  }

  return await runTransaction(async (session) => {
    const disruption = await getAccessibleDisruption(
      disruptionId,
      user,
      session
    );

    if (disruption.status !== "awaiting_consent") {
      fail(400, "Disruption is not awaiting consent");
    }

    const lesson = await getAffectedLesson(
      disruption,
      session
    );

    disruption.consentAt = new Date();

    // ================= LEARNER REJECTS REPLACEMENT =================

    if (!accepted) {
      disruption.learnerConsent = "rejected";

      return await moveToPriorityRescheduling(
        disruption,
        lesson,
        session
      );
    }

    // ================= LEARNER ACCEPTS REPLACEMENT =================

    disruption.learnerConsent = "accepted";

    // Original lesson timing has passed

    if (lesson.startTime.getTime() <= Date.now()) {
      return await moveToPriorityRescheduling(
        disruption,
        lesson,
        session
      );
    }

    // ================= REVALIDATE PROPOSED RESOURCES =================

    const free = await findFreeResources({
      lesson,

      startTime: lesson.startTime,
      endTime: lesson.endTime,

      instructorGender: "any",

      session,
    });

    const instructor = free.instructors.find(
      (item) =>
        item._id.toString() ===
        disruption.proposedInstructor?.toString()
    );

    const vehicle = free.vehicles.find(
      (item) =>
        item._id.toString() ===
        disruption.proposedVehicle?.toString()
    );

    // ================= CHECK AVAILABILITY =================

    if (
      free.learnerBusy ||
      !instructor ||
      !vehicle
    ) {
      return await moveToPriorityRescheduling(
        disruption,
        lesson,
        session
      );
    }

    // ================= ASSIGN ACCEPTED REPLACEMENT =================

    return await resolveDisruption({
      disruption,
      lesson,

      selected: {
        instructor,
        vehicle,

        startTime: lesson.startTime,
        endTime: lesson.endTime,
      },

      tier: 2,

      resolvedBy: user.id,

      session,
    });
  });
};

// ================= PRIORITY AVAILABLE SLOTS =================

export const getPrioritySlots = async ({
  disruptionId,
  date,
  user,
}) => {
  // ================= VALIDATE DATE =================

  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {
    fail(400, "Date must be in YYYY-MM-DD format");
  }

  const parsedDate = new Date(
    `${date}T00:00:00Z`
  );

  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== date
  ) {
    fail(400, "Invalid date");
  }

  // ================= CHECK DISRUPTION =================

  const disruption = await getAccessibleDisruption(
    disruptionId,
    user
  );

  if (disruption.status !== "awaiting_reschedule") {
    fail(400, "Priority rescheduling is not required");
  }

  const lesson = await getAffectedLesson(disruption);

  // ================= SCHOOL WORKING HOURS =================

  const dayStart = new Date(
    `${date}T06:00:00+05:30`
  );

  const dayEnd = new Date(
    `${date}T20:00:00+05:30`
  );

  const durationMs =
    lesson.durationMins * 60 * 1000;

  const slots = [];

  // ================= GENERATE AVAILABLE SLOTS =================

  for (
    let time = dayStart.getTime();
    time + durationMs <= dayEnd.getTime();
    time += SLOT_MS
  ) {
    if (time <= Date.now()) {
      continue;
    }

    const startTime = new Date(time);

    const endTime = new Date(
      time + durationMs
    );

    // ================= CHECK AVAILABLE RESOURCES =================

    const free = await findFreeResources({
      lesson,

      startTime,
      endTime,

      instructorGender:
        lesson.preferences.instructorGender,
    });

    if (
      !free.learnerBusy &&
      free.instructors.length &&
      free.vehicles.length
    ) {
      slots.push({
        startTime,
        endTime,

        durationMins: lesson.durationMins,

        availableInstructors:
          free.instructors.length,

        availableVehicles:
          free.vehicles.length,
      });
    }
  }

  return slots;
};

// ================= PRIORITY RESCHEDULING =================

export const priorityReschedule = async ({
  disruptionId,
  startTime,
  user,
}) => {
  // ================= VALIDATE TIMEZONE =================

  if (
    typeof startTime !== "string" ||
    !/(Z|[+-]\d{2}:\d{2})$/.test(startTime)
  ) {
    fail(400, "Start time must include a timezone");
  }

  return await runTransaction(async (session) => {
    // ================= CHECK DISRUPTION =================

    const disruption = await getAccessibleDisruption(
      disruptionId,
      user,
      session
    );

    if (disruption.status !== "awaiting_reschedule") {
      fail(400, "Disruption is not awaiting rescheduling");
    }

    // ================= CHECK LESSON =================

    const lesson = await getAffectedLesson(
      disruption,
      session
    );

    // ================= FIND SUITABLE RESOURCES =================

    const selected = await findReplacement({
      lesson,

      startTime,

      instructorGender:
        lesson.preferences.instructorGender,

      session,
    });

    if (!selected) {
      fail(409, "No suitable resources available");
    }

    // ================= RESOLVE TIER 3 =================

    return await resolveDisruption({
      disruption,
      lesson,

      selected,

      tier: 3,

      resolvedBy: user.id,

      session,
    });
  });
};

// ================= FREE CANCELLATION =================

export const cancelDisruptedLesson = async ({
  disruptionId,
  reason,
  user,
}) => {
  // ================= VALIDATE REASON =================

  if (
    typeof reason !== "string" ||
    !reason.trim()
  ) {
    fail(400, "Cancellation reason is required");
  }

  return await runTransaction(async (session) => {
    // ================= CHECK DISRUPTION =================

    const disruption = await getAccessibleDisruption(
      disruptionId,
      user,
      session
    );

    // ================= CHECK AFFECTED LESSON =================

    const lesson = await getAffectedLesson(
      disruption,
      session,
      true
    );

    // ================= CHECK ENROLLMENT =================

    const enrollment = await enrollmentModel
      .findById(lesson.enrollment)
      .session(session);

    if (!enrollment) {
      fail(404, "Enrollment not found");
    }

    if (enrollment.practicalCredits.reserved < 1) {
      fail(400, "No reserved lesson credit found");
    }

    // ================= REFUND RESERVED CREDIT =================

    enrollment.practicalCredits.reserved -= 1;

    enrollment.practicalCredits.available += 1;

    // ================= CANCEL LESSON =================

    lesson.status = "cancelled";

    lesson.creditStatus = "refunded";

    lesson.cancellationReason = reason.trim();

    lesson.cancelledBy = user.id;

    lesson.cancelledAt = new Date();

    lesson.disruptionStatus = "none";

    lesson.currentDisruption = null;

    // ================= RELEASE SLOT LOCKS =================

    await releaseSlots(
      lesson._id,
      session
    );

    // ================= CLOSE DISRUPTION =================

    disruption.status = "cancelled";

    disruption.isOpen = false;

    disruption.resolvedAt = new Date();

    disruption.resolutionNote =
      "Lesson cancelled due to school disruption. Credit refunded.";

    if (disruption.learnerConsent === "pending") {
      disruption.learnerConsent = "not_required";
    }

    // ================= SAVE ALL CHANGES =================

    await enrollment.save({ session });

    await lesson.save({ session });

    await disruption.save({ session });

    // ================= CREDIT REFUND NOTIFICATION =================

    await notifyDisruptionEvent({
      disruption,
      lesson,
      session,
    });

    // ================= RETURN RESULT =================

    return {
      disruption,
      lesson,

      refundedCredits: 1,

      practicalCredits:
        enrollment.practicalCredits,
    };
  });
};
