
import mongoose from "mongoose";

import challanModel from "../models/challan.model.js";
import vehicleModel from "../models/vehicle.model.js";
import lessonModel from "../models/lesson.model.js";

import { fail } from "../utils/slot.utils.js";

// ================= CONSTANTS =================

const VIOLATION_TYPES = [
  "overspeeding",
  "signal_violation",
  "wrong_parking",
  "helmet_violation",
  "seatbelt_violation",
  "wrong_side_driving",
  "document_violation",
  "mobile_phone_usage",
  "other",
];

const CHALLAN_STATUSES = [
  "open",
  "under_review",
  "disputed",
  "resolved",
  "dismissed",
];

const PAYMENT_STATUSES = [
  "pending",
  "partially_paid",
  "paid",
];

const RESPONSIBILITY_TYPES = [
  "unassigned",
  "instructor",
  "learner",
  "school",
  "shared",
];

const PAYMENT_METHODS = [
  "cash",
  "upi",
  "card",
  "bank_transfer",
  "government_portal",
  "other",
];

const PAYER_TYPES = [
  "instructor",
  "learner",
  "school",
  "other",
];

// ================= VALIDATE ID =================

const validateId = (id, field = "ID") => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    fail(400, `Invalid ${field}`);
  }
};

// ================= STAFF ACCESS =================

const checkStaffAccess = (user) => {
  if (!user || !["owner", "admin"].includes(user.role)) {
    fail(403, "Only staff can manage challans");
  }

  validateId(user.id, "user ID");
};

// ================= VALIDATE TEXT =================

const validateText = (
  value,
  field,
  maxLength = 1000
) => {
  if (
    typeof value !== "string" ||
    !value.trim()
  ) {
    fail(400, `${field} is required`);
  }

  const text = value.trim();

  if (text.length > maxLength) {
    fail(
      400,
      `${field} cannot exceed ${maxLength} characters`
    );
  }

  return text;
};

// ================= VALIDATE OPTIONAL TEXT =================

const validateOptionalText = (
  value,
  field,
  maxLength = 1000
) => {
  if (typeof value !== "string") {
    fail(400, `${field} must be a string`);
  }

  const text = value.trim();

  if (text.length > maxLength) {
    fail(
      400,
      `${field} cannot exceed ${maxLength} characters`
    );
  }

  return text;
};

// ================= VALIDATE AMOUNT =================

const validateAmount = (amount) => {
  if (
    !Number.isSafeInteger(amount) ||
    amount <= 0
  ) {
    fail(
      400,
      "Amount must be a positive integer in paise"
    );
  }
};

// ================= VALIDATE DATETIME =================

const validateDateTime = (
  value,
  field = "Date time"
) => {
  if (
    typeof value !== "string" ||
    !/(Z|[+-]\d{2}:\d{2})$/.test(value)
  ) {
    fail(
      400,
      `${field} must include a timezone`
    );
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    fail(400, `Invalid ${field}`);
  }

  return date;
};

// ================= FIND CHALLAN =================

const findChallan = async (challanId) => {
  validateId(challanId, "challan ID");

  const challan = await challanModel.findById(
    challanId
  );

  if (!challan) {
    fail(404, "Challan not found");
  }

  return challan;
};

// ================= CHECK CLOSED STATUS =================

const checkChallanOpen = (challan) => {
  if (
    ["resolved", "dismissed"].includes(
      challan.status
    )
  ) {
    fail(409, "Challan is already closed");
  }
};

// ================= ADD HISTORY =================

const addHistory = (
  challan,
  action,
  note,
  userId
) => {
  challan.resolutionHistory.push({
    action,
    note,
    performedBy: userId,
    performedAt: new Date(),
  });
};

// ================= SAVE CHALLAN =================

const saveChallan = async (challan) => {
  try {
    return await challan.save();
  } catch (error) {
    if (error.code === 11000) {
      fail(409, "Challan number already exists");
    }

    if (error.name === "VersionError") {
      fail(
        409,
        "Challan was updated by another user. Please retry"
      );
    }

    throw error;
  }
};

// ================= FIND VEHICLE =================

const findVehicleByRegistration = async (
  registrationNumber
) => {
  const normalizedNumber = validateText(
    registrationNumber,
    "Registration number",
    50
  ).toUpperCase();

  const vehicle = await vehicleModel.findOne({
    registrationNumber: normalizedNumber,
  });

  if (!vehicle) {
    fail(
      404,
      "Vehicle not found in school records"
    );
  }

  return vehicle;
};

// ================= FIND MATCHING LESSONS =================

const findMatchingLessons = async ({
  vehicleId,
  violationDateTime,
}) => {
  validateId(vehicleId, "vehicle ID");

  // ================= ACTUAL LESSON MATCH =================

  const actualMatches = await lessonModel
    .find({
      vehicle: vehicleId,

      status: {
        $in: ["completed", "in_progress"],
      },

      actualStartTime: {
        $lte: violationDateTime,
      },

      $or: [
        {
          actualEndTime: {
            $gt: violationDateTime,
          },
        },
        {
          status: "in_progress",
          actualEndTime: null,
        },
      ],
    })
    .sort({ actualStartTime: 1 });

  if (actualMatches.length) {
    return {
      basis: "actual_lesson_time",
      lessons: actualMatches,
    };
  }

  // ================= SCHEDULED LESSON MATCH =================

  const scheduledMatches = await lessonModel
    .find({
      vehicle: vehicleId,

      status: {
        $in: [
          "scheduled",
          "in_progress",
          "completed",
        ],
      },

      disruptionStatus: {
        $in: ["none", null],
      },

      startTime: {
        $lte: violationDateTime,
      },

      endTime: {
        $gt: violationDateTime,
      },

      // Do not use scheduled timing if actual
      // timing proves the lesson was not running.

      $and: [
        {
          $or: [
            { actualStartTime: null },
            {
              actualStartTime: {
                $lte: violationDateTime,
              },
            },
          ],
        },
        {
          $or: [
            { actualEndTime: null },
            {
              actualEndTime: {
                $gt: violationDateTime,
              },
            },
          ],
        },
      ],
    })
    .sort({ startTime: 1 });

  if (scheduledMatches.length) {
    return {
      basis: "scheduled_lesson_time",
      lessons: scheduledMatches,
    };
  }

  return {
    basis: "none",
    lessons: [],
  };
};

// ================= BUILD IDENTIFICATION =================

const buildIdentification = (matching) => {
  const { lessons, basis } = matching;

  // No matching lesson

  if (!lessons.length) {
    return {
      lesson: null,
      instructor: null,
      learner: null,
      enrollment: null,

      identificationStatus: "unmatched",
      matchBasis: "none",

      candidateLessons: [],
    };
  }

  // Multiple matching lessons

  if (lessons.length > 1) {
    return {
      lesson: null,
      instructor: null,
      learner: null,
      enrollment: null,

      identificationStatus: "ambiguous",
      matchBasis: basis,

      candidateLessons: lessons.map(
        (lesson) => lesson._id
      ),
    };
  }

  // Single matching lesson

  const lesson = lessons[0];

  return {
    lesson: lesson._id,
    instructor: lesson.instructor,
    learner: lesson.learner,
    enrollment: lesson.enrollment,

    identificationStatus: "matched",
    matchBasis: basis,

    candidateLessons: [lesson._id],
  };
};

// ================= POPULATE CHALLAN =================

const populateChallan = async (challan) => {
  await challan.populate([
    {
      path: "vehicle",
      select:
        "registrationNumber brand model vehicleType status",
    },
    {
      path: "lesson",
      select:
        "startTime endTime actualStartTime actualEndTime status",
    },
    {
      path: "instructor",
      select: "employeeId gender user",
      populate: {
        path: "user",
        select: "name phone",
      },
    },
    {
      path: "learner",
      select: "name phone",
    },
    {
      path: "candidateLessons",
      select:
        "startTime endTime actualStartTime actualEndTime instructor learner status",
    },
    {
      path: "createdBy",
      select: "name role",
    },
    {
      path: "assignedBy",
      select: "name role",
    },
    {
      path: "resolvedBy",
      select: "name role",
    },
    {
      path: "resolutionHistory.performedBy",
      select: "name role",
    },
    {
      path: "paymentHistory.recordedBy",
      select: "name role",
    },
  ]);

  return challan;
};

// ================= PREVIEW LESSON MATCH =================

export const previewChallanMatch = async ({
  registrationNumber,
  violationDateTime,
  user,
}) => {
  checkStaffAccess(user);

  const vehicle =
    await findVehicleByRegistration(
      registrationNumber
    );

  const violationTime = validateDateTime(
    violationDateTime,
    "Violation date time"
  );

  if (violationTime > new Date()) {
    fail(
      400,
      "Violation time cannot be in the future"
    );
  }

  const matching = await findMatchingLessons({
    vehicleId: vehicle._id,
    violationDateTime: violationTime,
  });

  const identification =
    buildIdentification(matching);

  const lessons = [];

  for (const lesson of matching.lessons) {
    await lesson.populate([
      {
        path: "instructor",
        select: "employeeId gender user",
        populate: {
          path: "user",
          select: "name phone",
        },
      },
      {
        path: "learner",
        select: "name phone",
      },
    ]);

    lessons.push({
      lessonId: lesson._id,
      instructor: lesson.instructor,
      learner: lesson.learner,

      startTime: lesson.startTime,
      endTime: lesson.endTime,

      actualStartTime: lesson.actualStartTime,
      actualEndTime: lesson.actualEndTime,

      status: lesson.status,
    });
  }

  return {
    vehicle: {
      _id: vehicle._id,
      registrationNumber:
        vehicle.registrationNumber,
      brand: vehicle.brand,
      model: vehicle.model,
      vehicleType: vehicle.vehicleType,
    },

    violationDateTime: violationTime,

    identificationStatus:
      identification.identificationStatus,

    matchBasis: matching.basis,

    totalMatches: lessons.length,

    lessons,
  };
};

// ================= CREATE CHALLAN =================

export const createChallan = async ({
  challanNumber,
  registrationNumber,
  violationType,
  violationDateTime,
  location,
  description = "",
  amountPaise,
  dueDate = null,
  user,
}) => {
  checkStaffAccess(user);

  // ================= VALIDATE CHALLAN NUMBER =================

  const normalizedNumber = validateText(
    challanNumber,
    "Challan number",
    100
  ).toUpperCase();

  const existing = await challanModel.exists({
    challanNumber: normalizedNumber,
  });

  if (existing) {
    fail(409, "Challan number already exists");
  }

  // ================= VALIDATE VIOLATION =================

  if (!VIOLATION_TYPES.includes(violationType)) {
    fail(400, "Invalid violation type");
  }

  const violationTime = validateDateTime(
    violationDateTime,
    "Violation date time"
  );

  if (violationTime > new Date()) {
    fail(
      400,
      "Violation time cannot be in the future"
    );
  }

  const validLocation = validateText(
    location,
    "Location",
    300
  );

  const validDescription = validateOptionalText(
    description,
    "Description"
  );

  // ================= VALIDATE AMOUNT =================

  validateAmount(amountPaise);

  // ================= VALIDATE DUE DATE =================

  let parsedDueDate = null;

  if (dueDate !== null) {
    parsedDueDate = validateDateTime(
      dueDate,
      "Due date"
    );

    if (parsedDueDate < violationTime) {
      fail(
        400,
        "Due date cannot be before violation date"
      );
    }
  }

  // ================= FIND VEHICLE =================

  const vehicle =
    await findVehicleByRegistration(
      registrationNumber
    );

  // ================= IDENTIFY LESSON =================

  const matching = await findMatchingLessons({
    vehicleId: vehicle._id,
    violationDateTime: violationTime,
  });

  const identification =
    buildIdentification(matching);

  // ================= CREATE CHALLAN =================

  const challan = new challanModel({
    challanNumber: normalizedNumber,

    vehicle: vehicle._id,

    registrationNumber:
      vehicle.registrationNumber,

    violationType,

    violationDateTime: violationTime,

    location: validLocation,

    description: validDescription,

    amountPaise,

    dueDate: parsedDueDate,

    ...identification,

    responsibility: "unassigned",

    paymentStatus: "pending",

    paidAmountPaise: 0,

    status: "open",

    createdBy: user.id,
  });

  addHistory(
    challan,
    "created",
    `Challan registered. Identification status: ${identification.identificationStatus}`,
    user.id
  );

  if (
    identification.identificationStatus ===
    "matched"
  ) {
    addHistory(
      challan,
      "lesson_linked",
      `Lesson automatically linked using ${identification.matchBasis}`,
      user.id
    );
  }

  await saveChallan(challan);

  return await populateChallan(challan);
};

// ================= GET ALL CHALLANS =================

export const getAllChallans = async ({
  status,
  paymentStatus,
  responsibility,
  vehicleId,
  instructorId,
  learnerId,
  identificationStatus,
  overdueOnly = false,
  page = 1,
  limit = 20,
  user,
}) => {
  checkStaffAccess(user);

  const filter = {};

  // ================= PAGINATION =================

  const currentPage = Number(page);
  const pageLimit = Number(limit);

  if (
    !Number.isSafeInteger(currentPage) ||
    currentPage < 1
  ) {
    fail(400, "Invalid page number");
  }

  if (
    !Number.isSafeInteger(pageLimit) ||
    pageLimit < 1 ||
    pageLimit > 100
  ) {
    fail(400, "Limit must be between 1 and 100");
  }

  const skip = (currentPage - 1) * pageLimit;

  if (!Number.isSafeInteger(skip)) {
    fail(400, "Page number is too large");
  }

  // ================= STATUS FILTER =================

  if (status !== undefined) {
    if (!CHALLAN_STATUSES.includes(status)) {
      fail(400, "Invalid challan status");
    }

    filter.status = status;
  }

  // ================= PAYMENT FILTER =================

  if (paymentStatus !== undefined) {
    if (
      !PAYMENT_STATUSES.includes(paymentStatus)
    ) {
      fail(400, "Invalid payment status");
    }

    filter.paymentStatus = paymentStatus;
  }

  // ================= RESPONSIBILITY FILTER =================

  if (responsibility !== undefined) {
    if (
      !RESPONSIBILITY_TYPES.includes(
        responsibility
      )
    ) {
      fail(400, "Invalid responsibility");
    }

    filter.responsibility = responsibility;
  }

  // ================= RESOURCE FILTERS =================

  if (vehicleId !== undefined) {
    validateId(vehicleId, "vehicle ID");
    filter.vehicle = vehicleId;
  }

  if (instructorId !== undefined) {
    validateId(instructorId, "instructor ID");
    filter.instructor = instructorId;
  }

  if (learnerId !== undefined) {
    validateId(learnerId, "learner ID");
    filter.learner = learnerId;
  }

  // ================= IDENTIFICATION FILTER =================

  if (identificationStatus !== undefined) {
    if (
      ![
        "unmatched",
        "matched",
        "ambiguous",
        "manually_linked",
      ].includes(identificationStatus)
    ) {
      fail(400, "Invalid identification status");
    }

    filter.identificationStatus =
      identificationStatus;
  }

  // ================= OVERDUE FILTER =================

  if (typeof overdueOnly !== "boolean") {
    fail(400, "Overdue only must be a boolean");
  }

  if (overdueOnly) {
    filter.$and = [
      {
        dueDate: {
          $ne: null,
          $lt: new Date(),
        },
      },
      {
        paymentStatus: {
          $ne: "paid",
        },
      },
      {
        status: {
          $nin: ["resolved", "dismissed"],
        },
      },
    ];
  }

  // ================= FETCH CHALLANS =================

  const [challans, total] = await Promise.all([
    challanModel
      .find(filter)
      .select(
        "-paymentHistory -resolutionHistory"
      )
      .populate(
        "vehicle",
        "registrationNumber brand model"
      )
      .populate({
        path: "instructor",
        select: "employeeId user",
        populate: {
          path: "user",
          select: "name",
        },
      })
      .populate("learner", "name phone")
      .sort({
        violationDateTime: -1,
        _id: -1,
      })
      .skip(skip)
      .limit(pageLimit),

    challanModel.countDocuments(filter),
  ]);

  return {
    challans,

    pagination: {
      page: currentPage,
      limit: pageLimit,
      total,
      totalPages: Math.ceil(total / pageLimit),
    },
  };
};

// ================= GET CHALLAN BY ID =================

export const getChallanById = async ({
  challanId,
  user,
}) => {
  checkStaffAccess(user);

  const challan = await findChallan(challanId);

  return await populateChallan(challan);
};

// ================= RETRY LESSON IDENTIFICATION =================

export const retryChallanIdentification = async ({
  challanId,
  user,
}) => {
  checkStaffAccess(user);

  const challan = await findChallan(challanId);

  checkChallanOpen(challan);

  if (
    challan.identificationStatus ===
    "manually_linked"
  ) {
    fail(
      409,
      "Manually verified lesson cannot be automatically replaced"
    );
  }

  if (
    challan.responsibility !== "unassigned" ||
    challan.paidAmountPaise > 0
  ) {
    fail(
      409,
      "Cannot automatically change identification after responsibility or payment has been recorded"
    );
  }

  const matching = await findMatchingLessons({
    vehicleId: challan.vehicle,
    violationDateTime:
      challan.violationDateTime,
  });

  const identification =
    buildIdentification(matching);

  challan.set(identification);

  addHistory(
    challan,
    identification.lesson
      ? "lesson_linked"
      : "details_updated",
    `Identification retried. Result: ${identification.identificationStatus}`,
    user.id
  );

  await saveChallan(challan);

  return await populateChallan(challan);
};

// ================= MANUALLY LINK LESSON =================

export const manuallyLinkLesson = async ({
  challanId,
  lessonId,
  note,
  user,
}) => {
  checkStaffAccess(user);

  validateId(lessonId, "lesson ID");

  const validNote = validateText(
    note,
    "Verification note"
  );

  const challan = await findChallan(challanId);

  checkChallanOpen(challan);

  if (
    challan.responsibility !== "unassigned" ||
    challan.paidAmountPaise > 0
  ) {
    fail(
      409,
      "Cannot change lesson after responsibility or payment has been recorded"
    );
  }

  const lesson = await lessonModel.findById(
    lessonId
  );

  if (!lesson) {
    fail(404, "Lesson not found");
  }

  if (
    lesson.vehicle.toString() !==
    challan.vehicle.toString()
  ) {
    fail(
      400,
      "Lesson belongs to a different vehicle"
    );
  }

  if (
    ["cancelled", "no_show"].includes(
      lesson.status
    )
  ) {
    fail(
      400,
      "Cancelled or no-show lesson cannot be linked"
    );
  }

  const start =
    lesson.actualStartTime ||
    lesson.startTime;

  const end =
    lesson.actualEndTime ||
    (
      lesson.status === "in_progress"
        ? new Date()
        : lesson.endTime
    );

  if (
    challan.violationDateTime < start ||
    challan.violationDateTime >= end
  ) {
    fail(
      400,
      "Violation time does not fall within the lesson timing"
    );
  }

  // ================= LINK LESSON =================

  challan.lesson = lesson._id;
  challan.instructor = lesson.instructor;
  challan.learner = lesson.learner;
  challan.enrollment = lesson.enrollment;

  challan.identificationStatus =
    "manually_linked";

  challan.matchBasis = "manual";

  if (
    !challan.candidateLessons.some(
      (id) => id.toString() === lessonId.toString()
    )
  ) {
    challan.candidateLessons.push(
      lesson._id
    );
  }

  if (challan.status === "open") {
    challan.status = "under_review";
  }

  addHistory(
    challan,
    "lesson_linked",
    `Manually verified lesson ${lesson._id}: ${validNote}`,
    user.id
  );

  await saveChallan(challan);

  return await populateChallan(challan);
};

// ================= ASSIGN RESPONSIBILITY =================

export const assignChallanResponsibility = async ({
  challanId,
  responsibility,
  note,
  user,
}) => {
  checkStaffAccess(user);

  if (
    !RESPONSIBILITY_TYPES.includes(
      responsibility
    )
  ) {
    fail(400, "Invalid responsibility type");
  }

  const validNote = validateText(
    note,
    "Responsibility note"
  );

  const challan = await findChallan(challanId);

  checkChallanOpen(challan);

  // ================= VALIDATE RESPONSIBLE PERSON =================

  if (
    responsibility === "instructor" &&
    !challan.instructor
  ) {
    fail(
      400,
      "Instructor must be identified first"
    );
  }

  if (
    responsibility === "learner" &&
    !challan.learner
  ) {
    fail(
      400,
      "Learner must be identified first"
    );
  }

  if (
    responsibility === "shared" &&
    (
      !challan.instructor ||
      !challan.learner
    )
  ) {
    fail(
      400,
      "Both instructor and learner must be identified"
    );
  }

  const previousResponsibility =
    challan.responsibility;

  challan.responsibility = responsibility;

  challan.responsibilityNote = validNote;

  challan.assignedBy =
    responsibility === "unassigned"
      ? null
      : user.id;

  challan.assignedAt =
    responsibility === "unassigned"
      ? null
      : new Date();

  if (challan.status === "open") {
    challan.status = "under_review";
  }

  addHistory(
    challan,
    "responsibility_assigned",
    `Responsibility changed from ${previousResponsibility} to ${responsibility}. ${validNote}`,
    user.id
  );

  await saveChallan(challan);

  return await populateChallan(challan);
};

// ================= UPDATE CHALLAN DETAILS =================

export const updateChallanDetails = async ({
  challanId,
  location,
  description,
  violationType,
  amountPaise,
  dueDate,
  note,
  user,
}) => {
  checkStaffAccess(user);

  const validNote = validateText(
    note,
    "Update reason"
  );

  const challan = await findChallan(challanId);

  checkChallanOpen(challan);

  const changes = [];

  if (location !== undefined) {
    challan.location = validateText(
      location,
      "Location",
      300
    );

    changes.push("location");
  }

  if (description !== undefined) {
    challan.description = validateOptionalText(
      description,
      "Description"
    );

    changes.push("description");
  }

  if (violationType !== undefined) {
    if (
      !VIOLATION_TYPES.includes(violationType)
    ) {
      fail(400, "Invalid violation type");
    }

    challan.violationType = violationType;

    changes.push("violationType");
  }

  if (amountPaise !== undefined) {
    validateAmount(amountPaise);

    if (
      amountPaise < challan.paidAmountPaise
    ) {
      fail(
        400,
        "Challan amount cannot be less than already paid amount"
      );
    }

    challan.amountPaise = amountPaise;

    changes.push("amountPaise");
  }

  if (dueDate !== undefined) {
    if (dueDate === null) {
      challan.dueDate = null;
    } else {
      const parsedDueDate = validateDateTime(
        dueDate,
        "Due date"
      );

      if (
        parsedDueDate <
        challan.violationDateTime
      ) {
        fail(
          400,
          "Due date cannot be before violation date"
        );
      }

      challan.dueDate = parsedDueDate;
    }

    changes.push("dueDate");
  }

  if (!changes.length) {
    fail(400, "No details provided for update");
  }

  addHistory(
    challan,
    "details_updated",
    `Updated ${changes.join(", ")}. Reason: ${validNote}`,
    user.id
  );

  await saveChallan(challan);

  return await populateChallan(challan);
};

// ================= RECORD CHALLAN PAYMENT =================

export const recordChallanPayment = async ({
  challanId,
  amountPaise,
  paymentMethod,
  transactionReference = "",
  paidBy,
  paidAt,
  user,
}) => {
  checkStaffAccess(user);

  validateAmount(amountPaise);

  // ================= VALIDATE PAYMENT METHOD =================

  if (
    !PAYMENT_METHODS.includes(paymentMethod)
  ) {
    fail(400, "Invalid payment method");
  }

  if (!PAYER_TYPES.includes(paidBy)) {
    fail(400, "Invalid payer type");
  }

  const reference = validateOptionalText(
    transactionReference,
    "Transaction reference",
    200
  );

  if (
    [
      "upi",
      "card",
      "bank_transfer",
      "government_portal",
    ].includes(paymentMethod) &&
    !reference
  ) {
    fail(
      400,
      "Transaction reference is required"
    );
  }

  // ================= FIND CHALLAN =================

  const challan = await findChallan(challanId);

  checkChallanOpen(challan);

  // ================= VALIDATE PAYMENT DATE =================

  const paymentDate =
    paidAt === undefined
      ? new Date()
      : validateDateTime(
          paidAt,
          "Payment date"
        );

  if (paymentDate > new Date()) {
    fail(
      400,
      "Payment date cannot be in the future"
    );
  }

  if (
    paymentDate < challan.violationDateTime
  ) {
    fail(
      400,
      "Payment date cannot be before violation date"
    );
  }

  // ================= PREVENT DUPLICATE PAYMENT =================

  if (
    reference &&
    challan.paymentHistory.some(
      (payment) =>
        payment.transactionReference === reference
    )
  ) {
    fail(
      409,
      "Transaction reference already recorded"
    );
  }

  // ================= CHECK OUTSTANDING AMOUNT =================

  const outstandingAmount =
    challan.amountPaise -
    challan.paidAmountPaise;

  if (outstandingAmount <= 0) {
    fail(409, "Challan is already fully paid");
  }

  if (amountPaise > outstandingAmount) {
    fail(
      400,
      "Payment exceeds outstanding challan amount"
    );
  }

  // ================= ADD PAYMENT HISTORY =================

  challan.paymentHistory.push({
    amountPaise,

    paymentMethod,

    transactionReference: reference,

    paidBy,

    paidAt: paymentDate,

    recordedBy: user.id,
  });

  // ================= UPDATE PAID AMOUNT =================

  challan.paidAmountPaise += amountPaise;

  // Payment status will also be validated
  // automatically by the model.

  challan.paymentStatus =
    challan.paidAmountPaise ===
    challan.amountPaise
      ? "paid"
      : "partially_paid";

  addHistory(
    challan,
    "payment_recorded",
    `Payment of ${amountPaise} paise recorded using ${paymentMethod}`,
    user.id
  );

  await saveChallan(challan);

  return await populateChallan(challan);
};

// ================= DISPUTE CHALLAN =================

export const disputeChallan = async ({
  challanId,
  reason,
  user,
}) => {
  checkStaffAccess(user);

  const validReason = validateText(
    reason,
    "Dispute reason"
  );

  const challan = await findChallan(challanId);

  checkChallanOpen(challan);

  if (challan.status === "disputed") {
    fail(409, "Challan is already disputed");
  }

  challan.status = "disputed";

  addHistory(
    challan,
    "disputed",
    validReason,
    user.id
  );

  await saveChallan(challan);

  return await populateChallan(challan);
};

// ================= RESOLVE CHALLAN =================

export const resolveChallan = async ({
  challanId,
  note,
  user,
}) => {
  checkStaffAccess(user);

  const validNote = validateText(
    note,
    "Resolution note"
  );

  const challan = await findChallan(challanId);

  checkChallanOpen(challan);

  if (challan.paymentStatus !== "paid") {
    fail(
      400,
      "Challan must be fully paid before resolution"
    );
  }

  if (
    challan.responsibility === "unassigned"
  ) {
    fail(
      400,
      "Responsibility must be reviewed before resolution"
    );
  }

  challan.status = "resolved";

  challan.resolutionNote = validNote;

  challan.resolvedBy = user.id;

  challan.resolvedAt = new Date();

  addHistory(
    challan,
    "resolved",
    validNote,
    user.id
  );

  await saveChallan(challan);

  return await populateChallan(challan);
};

// ================= DISMISS CHALLAN =================

export const dismissChallan = async ({
  challanId,
  reason,
  user,
}) => {
  checkStaffAccess(user);

  const validReason = validateText(
    reason,
    "Dismissal reason"
  );

  const challan = await findChallan(challanId);

  checkChallanOpen(challan);

  if (challan.paidAmountPaise > 0) {
    fail(
      409,
      "Paid challan cannot be dismissed without payment reconciliation"
    );
  }

  challan.status = "dismissed";

  challan.resolutionNote = validReason;

  challan.resolvedBy = user.id;

  challan.resolvedAt = new Date();

  addHistory(
    challan,
    "dismissed",
    validReason,
    user.id
  );

  await saveChallan(challan);

  return await populateChallan(challan);
};

// ================= CHALLAN STATISTICS =================

export const getChallanStats = async ({
  user,
}) => {
  checkStaffAccess(user);

  const now = new Date();

  const [result] = await challanModel.aggregate([
    {
      $facet: {
        // ================= GENERAL SUMMARY =================

        summary: [
          {
            $group: {
              _id: null,

              totalChallans: {
                $sum: 1,
              },

              totalAmountPaise: {
                $sum: "$amountPaise",
              },

              totalPaidAmountPaise: {
                $sum: "$paidAmountPaise",
              },

              outstandingAmountPaise: {
                $sum: {
                  $cond: [
                    {
                      $eq: [
                        "$status",
                        "dismissed",
                      ],
                    },
                    0,
                    {
                      $subtract: [
                        "$amountPaise",
                        "$paidAmountPaise",
                      ],
                    },
                  ],
                },
              },

              dismissedAmountPaise: {
                $sum: {
                  $cond: [
                    {
                      $eq: [
                        "$status",
                        "dismissed",
                      ],
                    },
                    "$amountPaise",
                    0,
                  ],
                },
              },
            },
          },
          {
            $project: {
              _id: 0,
            },
          },
        ],

        // ================= STATUS BREAKDOWN =================

        byStatus: [
          {
            $group: {
              _id: "$status",
              count: {
                $sum: 1,
              },
            },
          },
        ],

        // ================= PAYMENT BREAKDOWN =================

        byPaymentStatus: [
          {
            $match: {
              status: {
                $ne: "dismissed",
              },
            },
          },
          {
            $group: {
              _id: "$paymentStatus",
              count: {
                $sum: 1,
              },
            },
          },
        ],

        // ================= RESPONSIBILITY BREAKDOWN =================

        byResponsibility: [
          {
            $group: {
              _id: "$responsibility",
              count: {
                $sum: 1,
              },
            },
          },
        ],

        // ================= IDENTIFICATION BREAKDOWN =================

        byIdentificationStatus: [
          {
            $group: {
              _id: "$identificationStatus",
              count: {
                $sum: 1,
              },
            },
          },
        ],

        // ================= VIOLATION BREAKDOWN =================

        byViolationType: [
          {
            $group: {
              _id: "$violationType",
              count: {
                $sum: 1,
              },
            },
          },
          {
            $sort: {
              count: -1,
            },
          },
        ],

        // ================= OVERDUE CHALLANS =================

        overdue: [
          {
            $match: {
              dueDate: {
                $ne: null,
                $lt: now,
              },

              paymentStatus: {
                $ne: "paid",
              },

              status: {
                $nin: [
                  "resolved",
                  "dismissed",
                ],
              },
            },
          },
          {
            $count: "count",
          },
        ],
      },
    },
  ]);

  return {
    summary: result?.summary?.[0] || {
      totalChallans: 0,
      totalAmountPaise: 0,
      totalPaidAmountPaise: 0,
      outstandingAmountPaise: 0,
      dismissedAmountPaise: 0,
    },

    overdueChallans:
      result?.overdue?.[0]?.count || 0,

    byStatus:
      result?.byStatus || [],

    byPaymentStatus:
      result?.byPaymentStatus || [],

    byResponsibility:
      result?.byResponsibility || [],

    byIdentificationStatus:
      result?.byIdentificationStatus || [],

    byViolationType:
      result?.byViolationType || [],
  };
};
