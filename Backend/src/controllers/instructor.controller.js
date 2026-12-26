import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import { handleResourceDisruption } from "../services/disruption.service.js";
import instructorModel from "../models/instructor.model.js";
import userModel from "../models/user.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// ================= CONSTANTS =================

const STATUSES = ["active", "inactive", "suspended"];

const GENDERS = ["male", "female", "other"];

const VEHICLE_TYPES = ["car", "scooter"];

const SHIFTS = ["morning", "evening", "custom"];

const LEAVE_TYPES = ["sick", "casual", "emergency", "other"];

// ================= HELPERS =================

const fail = (statusCode, message) => {
  const error = new Error(message);

  error.statusCode = statusCode;
  error.status = statusCode;

  throw error;
};

const validId = (id) =>
  typeof id === "string" && mongoose.isObjectIdOrHexString(id);

const isStaff = (user) => ["owner", "admin"].includes(user.role);

const checkAccess = (instructor, user) => {
  if (!isStaff(user) && instructor.user.toString() !== user.id.toString()) {
    fail(403, "Access denied");
  }
};

const getInstructor = async (id) => {
  if (!validId(id)) {
    fail(400, "Invalid instructor ID");
  }

  const instructor = await instructorModel.findById(id);

  if (!instructor) {
    fail(404, "Instructor not found");
  }

  return instructor;
};

const toPaise = (amount) => {
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount < 0) {
    fail(400, "Invalid hourly rate");
  }

  const paise = Math.round(amount * 100);

  if (
    !Number.isSafeInteger(paise) ||
    Math.abs(amount * 100 - paise) > 0.00001
  ) {
    fail(400, "Invalid hourly rate precision");
  }

  return paise;
};

const parseDateRange = (startDate, endDate) => {
  if (!startDate || !endDate) {
    fail(400, "Start and end dates are required");
  }

  const start = new Date(startDate);
  const end = new Date(endDate);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    start >= end
  ) {
    fail(400, "Invalid date range");
  }

  return { start, end };
};

const hasOverlappingLeave = (
  instructor,
  start,
  end,
  excludeId = null,
  statuses = ["pending", "approved"],
) => {
  return instructor.leaves.some(
    (leave) =>
      leave._id.toString() !== excludeId &&
      statuses.includes(leave.status) &&
      leave.startDate < end &&
      leave.endDate > start,
  );
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ================= IST TIME HELPER =================

const getISTParts = (date) => {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const parts = Object.fromEntries(
    formatter.formatToParts(date).map(({ type, value }) => [type, value]),
  );

  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    weekday: parts.weekday.toLowerCase(),
    time: `${parts.hour}:${parts.minute}`,
  };
};

// ================= CREATE INSTRUCTOR =================

export const createInstructor = asyncHandler(async (req, res) => {
  const {
    userId,
    gender,
    vehicleTypes,
    canTeachSimulator,
    experienceYears,
    languages,
    drivingLicence,
    shift,
    workingHours,
    weeklyOffs,
    hourlyRate,
    joiningDate,
  } = req.body;

  if (!validId(userId)) {
    fail(400, "Valid user ID is required");
  }

  const user = await userModel.findOne({
    _id: userId,
    role: "instructor",
    status: "active",
    verified: true,
  });

  if (!user) {
    fail(404, "Active verified instructor account not found");
  }

  const existing = await instructorModel.findOne({
    user: userId,
  });

  if (existing) {
    fail(409, "Instructor profile already exists");
  }

  const instructor = await instructorModel.create({
    user: userId,

    employeeId: `FG-INS-${randomUUID().slice(0, 8).toUpperCase()}`,

    gender,
    vehicleTypes,
    canTeachSimulator,
    experienceYears,
    languages,

    drivingLicence: {
      number: drivingLicence?.number,
      issueDate: drivingLicence?.issueDate,
      expiryDate: drivingLicence?.expiryDate,
      verified: drivingLicence?.verified === true,
    },

    shift,
    workingHours,
    weeklyOffs,

    hourlyRatePaise: toPaise(hourlyRate),

    joiningDate,

    createdBy: req.user.id,
  });

  return res.status(201).json({
    message: "Instructor created successfully",
    success: true,
    instructor,
  });
});

// ================= GET ALL INSTRUCTORS =================

export const getAllInstructors = asyncHandler(async (req, res) => {
  const { status, gender, vehicleType, shift, search } = req.query;

  const filter = {};

  if (status) {
    if (!STATUSES.includes(status)) {
      fail(400, "Invalid status");
    }

    filter.status = status;
  }

  if (gender) {
    if (!GENDERS.includes(gender)) {
      fail(400, "Invalid gender");
    }

    filter.gender = gender;
  }

  if (vehicleType) {
    if (!VEHICLE_TYPES.includes(vehicleType)) {
      fail(400, "Invalid vehicle type");
    }

    filter.vehicleTypes = vehicleType;
  }

  if (shift) {
    if (!SHIFTS.includes(shift)) {
      fail(400, "Invalid shift");
    }

    filter.shift = shift;
  }

  if (typeof search === "string" && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim().slice(0, 100)), "i");

    const users = await userModel
      .find({
        role: "instructor",

        $or: [{ name: regex }, { email: regex }, { phone: regex }],
      })
      .select("_id");

    filter.$or = [
      { employeeId: regex },
      {
        user: {
          $in: users.map((user) => user._id),
        },
      },
    ];
  }

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);

  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));

  const [instructors, total] = await Promise.all([
    instructorModel
      .find(filter)
      .populate("user", "name email phone avatar status")
      .select("-leaves -drivingLicence.number")
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),

    instructorModel.countDocuments(filter),
  ]);

  return res.status(200).json({
    message: "Instructors fetched successfully",
    success: true,
    instructors,

    pagination: {
      total,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      limit,
    },
  });
});

// ================= GET SINGLE INSTRUCTOR =================

export const getInstructorById = asyncHandler(async (req, res) => {
  const instructor = await getInstructor(req.params.id);

  checkAccess(instructor, req.user);

  await instructor.populate("user", "name email phone avatar status");

  return res.status(200).json({
    message: "Instructor fetched successfully",
    success: true,
    instructor,
  });
});

// ================= MY PROFILE =================

export const getMyProfile = asyncHandler(async (req, res) => {
  const instructor = await instructorModel
    .findOne({ user: req.user.id })
    .populate("user", "name email phone avatar");

  if (!instructor) {
    fail(404, "Instructor profile not found");
  }

  return res.status(200).json({
    message: "Profile fetched successfully",
    success: true,
    instructor,
  });
});

// ================= UPDATE PROFILE =================

export const updateInstructor = asyncHandler(async (req, res) => {
  const instructor = await getInstructor(req.params.id);

  const allowedFields = [
    "gender",
    "vehicleTypes",
    "canTeachSimulator",
    "experienceYears",
    "languages",
  ];

  for (const field of allowedFields) {
    if (Object.hasOwn(req.body, field)) {
      instructor[field] = req.body[field];
    }
  }

  if (Object.hasOwn(req.body, "hourlyRate")) {
    instructor.hourlyRatePaise = toPaise(req.body.hourlyRate);
  }

  if (req.body.drivingLicence) {
    const licence = req.body.drivingLicence;

    for (const field of ["number", "issueDate", "expiryDate"]) {
      if (Object.hasOwn(licence, field)) {
        instructor.drivingLicence[field] = licence[field];

        instructor.drivingLicence.verified = false;
      }
    }

    if (Object.hasOwn(licence, "verified")) {
      instructor.drivingLicence.verified = licence.verified === true;
    }
  }

  await instructor.save();

  return res.status(200).json({
    message: "Instructor updated successfully",
    success: true,
    instructor,
  });
});

// ================= UPDATE SHIFT =================

export const updateInstructorShift = asyncHandler(async (req, res) => {
  const instructor = await getInstructor(req.params.id);

  const { shift, workingHours, weeklyOffs } = req.body;

  if (shift !== undefined) {
    instructor.shift = shift;
  }

  if (workingHours !== undefined) {
    instructor.workingHours = workingHours;
  }

  if (weeklyOffs !== undefined) {
    instructor.weeklyOffs = weeklyOffs;
  }

  await instructor.save();

  return res.status(200).json({
    message: "Instructor shift updated successfully",
    success: true,
    instructor,
  });
});

// ================= UPDATE STATUS =================

export const updateInstructorStatus = asyncHandler(async (req, res) => {
  const instructor = await getInstructor(req.params.id);

  const { status } = req.body;

  if (!STATUSES.includes(status)) {
    fail(400, "Invalid instructor status");
  }

  instructor.status = status;

  await instructor.save();

  return res.status(200).json({
    message: "Instructor status updated successfully",
    success: true,
    instructor,
  });
});

// ================= APPLY LEAVE =================

export const applyLeave = asyncHandler(async (req, res) => {
  const instructor = await getInstructor(req.params.id);

  checkAccess(instructor, req.user);

  if (instructor.status !== "active") {
    fail(400, "Instructor is not active");
  }

  const { type, startDate, endDate, reason } = req.body;

  if (!LEAVE_TYPES.includes(type)) {
    fail(400, "Invalid leave type");
  }

  const { start, end } = parseDateRange(startDate, endDate);

  if (start < new Date()) {
    fail(400, "Leave cannot start in the past");
  }

  if (hasOverlappingLeave(instructor, start, end)) {
    fail(409, "Overlapping leave already exists");
  }

  instructor.leaves.push({
    type,
    startDate: start,
    endDate: end,
    reason,
    status: "pending",
  });

  await instructor.save();

  return res.status(201).json({
    message: "Leave application submitted",
    success: true,
    leave: instructor.leaves.at(-1),
  });
});

// ================= UPDATE LEAVE STATUS =================

export const updateLeaveStatus = asyncHandler(async (req, res) => {
  const { id, leaveId } = req.params;

  const { status } = req.body;

  if (!validId(leaveId)) {
    fail(400, "Invalid leave ID");
  }

  if (!["approved", "rejected", "cancelled"].includes(status)) {
    fail(400, "Invalid leave status");
  }

  const instructor = await getInstructor(id);

  const leave = instructor.leaves.id(leaveId);

  if (!leave) {
    fail(404, "Leave application not found");
  }

  const transitions = {
    pending: ["approved", "rejected", "cancelled"],
    approved: ["cancelled"],
    rejected: [],
    cancelled: [],
  };

  if (!transitions[leave.status].includes(status)) {
    fail(400, "Invalid leave status transition");
  }

  if (status === "approved") {
    if (leave.endDate <= new Date()) {
      fail(400, "Cannot approve an expired leave");
    }

    if (
      hasOverlappingLeave(instructor, leave.startDate, leave.endDate, leaveId, [
        "approved",
      ])
    ) {
      fail(409, "Another approved leave overlaps");
    }

    leave.approvedBy = req.user.id;
  }

  leave.status = status;

  await instructor.save();

  return res.status(200).json({
    message: `Leave ${status} successfully`,
    success: true,
    leave,
  });
});

// ================= REPORT SICK =================



export const reportSick = asyncHandler(async (req, res) => {
  const { startDate, endDate, reason } = req.body;

  if (typeof reason !== "string" || !reason.trim()) {
    fail(400, "Sickness reason is required");
  }

  if (!startDate || !endDate) {
    fail(400, "Start date and end date are required");
  }

  const start = new Date(startDate);
  const end = new Date(endDate);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end <= start ||
    end <= new Date()
  ) {
    fail(400, "Invalid sickness period");
  }

  const instructor = await instructorModel.findOne({
    user: req.user.id,
  });

  if (!instructor) {
    fail(404, "Instructor profile not found");
  }

  if (instructor.status !== "active") {
    fail(400, "Instructor is not active");
  }

  const overlappingLeave = instructor.leaves.some(
    (leave) =>
      leave.status === "approved" &&
      leave.startDate < end &&
      leave.endDate > start
  );

  if (overlappingLeave) {
    fail(409, "An approved leave already exists for this period");
  }

  // Create approved sick leave

  instructor.leaves.push({
    type: "sick",
    startDate: start,
    endDate: end,
    reason: reason.trim(),
    status: "approved",
  });

  await instructor.save();

  // Recover affected lessons

  const recovery = await handleResourceDisruption({
    type: "instructor_sickness",
    resourceId: instructor._id,
    reason: "Instructor unavailable due to sickness",
    reportedBy: req.user.id,
    startDate: start,
    endDate: end,
  });

  res.status(200).json({
    success: true,
    message: "Sick leave reported successfully",
    leave: instructor.leaves[instructor.leaves.length - 1],
    recovery,
  });
});



// ================= AVAILABLE INSTRUCTORS =================

export const getAvailableInstructors = asyncHandler(async (req, res) => {
  const { startDate, endDate, vehicleType, gender } = req.query;

  const { start, end } = parseDateRange(startDate, endDate);

  if (start < new Date()) {
    fail(400, "Lesson must be in the future");
  }

  if (!VEHICLE_TYPES.includes(vehicleType)) {
    fail(400, "Valid vehicle type is required");
  }

  // All scheduling slots use 15-minute boundaries

  const slotMs = 15 * 60 * 1000;

  if (start.getTime() % slotMs !== 0 || end.getTime() % slotMs !== 0) {
    fail(400, "Slot must align to 15-minute intervals");
  }

  const startIST = getISTParts(start);
  const endIST = getISTParts(end);

  if (
    startIST.date !== endIST.date ||
    startIST.time < "06:00" ||
    endIST.time > "20:00"
  ) {
    fail(400, "Slot is outside school operating hours");
  }

  const filter = {
    status: "active",

    vehicleTypes: vehicleType,

    "drivingLicence.verified": true,

    "drivingLicence.issueDate": {
      $lte: start,
    },

    "drivingLicence.expiryDate": {
      $gt: end,
    },

    "workingHours.startTime": {
      $lte: startIST.time,
    },

    "workingHours.endTime": {
      $gte: endIST.time,
    },

    weeklyOffs: {
      $ne: startIST.weekday,
    },

    leaves: {
      $not: {
        $elemMatch: {
          status: "approved",

          startDate: {
            $lt: end,
          },

          endDate: {
            $gt: start,
          },
        },
      },
    },
  };

  if (gender) {
    if (!GENDERS.includes(gender)) {
      fail(400, "Invalid gender preference");
    }

    filter.gender = gender;
  }

  const instructors = await instructorModel
    .find(filter)
    .populate({
      path: "user",

      select: "name avatar",

      match: {
        role: "instructor",
        status: "active",
        verified: true,
      },
    })
    .select(
      "user employeeId gender vehicleTypes " +
        "experienceYears workingHours shift languages",
    )
    .lean();

  const eligible = instructors.filter((instructor) => instructor.user !== null);

  return res.status(200).json({
    message: "Eligible instructors fetched successfully",
    success: true,
    total: eligible.length,
    instructors: eligible,

    bookingConflictChecked: false,
  });
});

// ================= INSTRUCTOR STATISTICS =================

export const getInstructorStats = asyncHandler(async (req, res) => {
  const now = new Date();

  const [
    total,
    active,
    inactive,
    suspended,
    female,
    carInstructors,
    scooterInstructors,
    onLeave,
    expiredLicences,
  ] = await Promise.all([
    instructorModel.countDocuments(),

    instructorModel.countDocuments({
      status: "active",
    }),

    instructorModel.countDocuments({
      status: "inactive",
    }),

    instructorModel.countDocuments({
      status: "suspended",
    }),

    instructorModel.countDocuments({
      gender: "female",
      status: "active",
    }),

    instructorModel.countDocuments({
      vehicleTypes: "car",
      status: "active",
    }),

    instructorModel.countDocuments({
      vehicleTypes: "scooter",
      status: "active",
    }),

    instructorModel.countDocuments({
      status: "active",

      leaves: {
        $elemMatch: {
          status: "approved",
          startDate: { $lte: now },
          endDate: { $gt: now },
        },
      },
    }),

    instructorModel.countDocuments({
      "drivingLicence.expiryDate": {
        $lte: now,
      },
    }),
  ]);

  return res.status(200).json({
    message: "Instructor statistics fetched successfully",
    success: true,

    stats: {
      total,
      active,
      inactive,
      suspended,
      female,
      carInstructors,
      scooterInstructors,
      onLeave,
      expiredLicences,
    },
  });
});
