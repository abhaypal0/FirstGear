import mongoose from "mongoose";

import payrollModel from "../models/payroll.model.js";
import instructorModel from "../models/instructor.model.js";
import lessonModel from "../models/lesson.model.js";

import { fail } from "../utils/slot.utils.js";

// ================= CONSTANTS =================

const STAFF_ROLES = ["owner", "admin"];

const PAYROLL_STATUSES = ["draft", "approved", "paid", "cancelled"];

const ADJUSTMENT_TYPES = ["bonus", "incentive", "deduction"];

const PAYMENT_METHODS = ["bank_transfer", "upi", "cash", "cheque"];

const IST_OFFSET = 330 * 60 * 1000;

// ================= EXISTING MODEL FIELD MAPPING =================

const FIELDS = {
  instructorUser: "user",
  instructorHourlyRate: "hourlyRatePaise",

  lessonInstructor: "instructor",
  lessonStart: "startTime",
  lessonEnd: "endTime",
  lessonStatus: "status",

  completedStatus: "completed",
  cancelledStatus: "cancelled",
};

// ================= AUTHORIZATION HELPERS =================

function requireStaff(user) {
  if (!user?.id) {
    fail(401, "Authentication required");
  }

  if (!STAFF_ROLES.includes(user.role)) {
    fail(403, "You are not authorized to manage payroll");
  }
}

function requireInstructor(user) {
  if (!user?.id) {
    fail(401, "Authentication required");
  }

  if (user.role !== "instructor") {
    fail(403, "Instructor access required");
  }
}

// ================= VALIDATION HELPERS =================

function validateId(id, name = "ID") {
  if (!mongoose.isObjectIdOrHexString(id)) {
    fail(400, `Invalid ${name}`);
  }
}

function validateMonthYear(month, year) {
  const parsedMonth = Number(month);
  const parsedYear = Number(year);

  if (!Number.isInteger(parsedMonth) || parsedMonth < 1 || parsedMonth > 12) {
    fail(400, "Month must be between 1 and 12");
  }

  if (!Number.isInteger(parsedYear) || parsedYear < 2000 || parsedYear > 9999) {
    fail(400, "Invalid payroll year");
  }

  return {
    month: parsedMonth,
    year: parsedYear,
  };
}

function validateAmount(amount, name) {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    fail(400, `${name} must be positive integer paise`);
  }
}

function validateText(value, name, maxLength = 500) {
  if (typeof value !== "string" || !value.trim()) {
    fail(400, `${name} is required`);
  }

  if (value.trim().length > maxLength) {
    fail(400, `${name} is too long`);
  }

  return value.trim();
}

function validatePagination(page = 1, limit = 20) {
  const parsedPage = Number(page);
  const parsedLimit = Number(limit);

  if (!Number.isSafeInteger(parsedPage) || parsedPage < 1) {
    fail(400, "Invalid page number");
  }

  if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
    fail(400, "Limit must be between 1 and 100");
  }

  return {
    page: parsedPage,
    limit: parsedLimit,
    skip: (parsedPage - 1) * parsedLimit,
  };
}

// ================= DATE HELPERS =================

function getCurrentISTMonth() {
  const now = new Date(Date.now() + IST_OFFSET);

  return {
    month: now.getUTCMonth() + 1,
    year: now.getUTCFullYear(),
  };
}

function getPayrollPeriod(month, year) {
  const periodStart = new Date(Date.UTC(year, month - 1, 1) - IST_OFFSET);

  const periodEnd = new Date(Date.UTC(year, month, 1) - IST_OFFSET);

  return {
    periodStart,
    periodEnd,
  };
}

function getISTDateKey(date) {
  return new Date(new Date(date).getTime() + IST_OFFSET)
    .toISOString()
    .slice(0, 10);
}

function validatePayrollPeriod(month, year) {
  const current = getCurrentISTMonth();

  if (year > current.year || (year === current.year && month > current.month)) {
    fail(400, "Future payroll cannot be generated");
  }
}

// ================= INSTRUCTOR HELPERS =================

async function findInstructor(instructorId) {
  validateId(instructorId, "instructor ID");

  const instructor = await instructorModel.findById(instructorId);

  if (!instructor) {
    fail(404, "Instructor not found");
  }

  return instructor;
}

async function findInstructorByUser(userId) {
  validateId(userId, "user ID");

  const instructor = await instructorModel.findOne({
    [FIELDS.instructorUser]: userId,
  });

  if (!instructor) {
    fail(404, "Instructor profile not found");
  }

  return instructor;
}

function resolveHourlyRate(instructor, hourlyRatePaise) {
  const rate = hourlyRatePaise ?? instructor.get(FIELDS.instructorHourlyRate);

  validateAmount(rate, "Hourly rate");

  return rate;
}

// ================= PAYROLL HELPERS =================

async function findPayroll(payrollId) {
  validateId(payrollId, "payroll ID");

  const payroll = await payrollModel.findById(payrollId);

  if (!payroll) {
    fail(404, "Payroll record not found");
  }

  return payroll;
}

async function verifyPayrollAccess(payroll, user) {
  if (!user?.id) {
    fail(401, "Authentication required");
  }

  if (STAFF_ROLES.includes(user.role)) {
    return;
  }

  if (user.role !== "instructor") {
    fail(403, "Payroll access denied");
  }

  const instructor = await findInstructorByUser(user.id);

  if (payroll.instructor.toString() !== instructor._id.toString()) {
    fail(403, "You cannot access another instructor's payroll");
  }

  if (!["approved", "paid"].includes(payroll.status)) {
    fail(404, "Payroll record not available");
  }
}

function requireDraft(payroll) {
  if (payroll.status !== "draft") {
    fail(409, "Only draft payroll can be modified");
  }
}

async function savePayroll(payroll) {
  try {
    return await payroll.save();
  } catch (error) {
    if (error.code === 11000) {
      fail(409, "Payroll already exists for this month");
    }

    if (error.name === "VersionError") {
      fail(409, "Payroll was updated by another request. Please retry");
    }

    throw error;
  }
}

// ================= CALCULATE MONTHLY LESSONS =================

async function calculateLessonSummary({
  instructorId,
  periodStart,
  periodEnd,
}) {
  const lessons = await lessonModel
    .find({
      [FIELDS.lessonInstructor]: instructorId,

      [FIELDS.lessonStart]: {
        $gte: periodStart,
        $lt: periodEnd,
      },
    })
    .select(
      [FIELDS.lessonStart, FIELDS.lessonEnd, FIELDS.lessonStatus].join(" "),
    )
    .lean();

  const completedLessons = [];
  const workingDates = new Set();

  let completedCount = 0;
  let cancelledCount = 0;
  let totalWorkingMinutes = 0;

  for (const lesson of lessons) {
    const status = lesson[FIELDS.lessonStatus];

    if (status === FIELDS.cancelledStatus) {
      cancelledCount++;
    }

    if (status !== FIELDS.completedStatus) {
      continue;
    }

    const start = new Date(lesson[FIELDS.lessonStart]);

    const end = new Date(lesson[FIELDS.lessonEnd]);

    if (
      !lesson[FIELDS.lessonStart] ||
      !lesson[FIELDS.lessonEnd] ||
      !Number.isFinite(start.getTime()) ||
      !Number.isFinite(end.getTime()) ||
      end <= start
    ) {
      fail(409, `Invalid duration for lesson ${lesson._id}`);
    }

    const durationMinutes = Math.round(
      (end.getTime() - start.getTime()) / 60000,
    );

    totalWorkingMinutes += durationMinutes;

    completedCount++;

    completedLessons.push(lesson._id);

    workingDates.add(getISTDateKey(start));
  }

  return {
    lessonSummary: {
      totalLessons: lessons.length,
      completedLessons: completedCount,
      cancelledLessons: cancelledCount,
      totalWorkingMinutes,
    },

    completedLessons,

    workingDays: workingDates.size,
  };
}

// ================= 1. GET PAYROLL OPTIONS =================

export async function getPayrollOptions({ user }) {
  requireStaff(user);

  return {
    statuses: PAYROLL_STATUSES,
    adjustmentTypes: ADJUSTMENT_TYPES,
    paymentMethods: PAYMENT_METHODS,
    currentPeriod: getCurrentISTMonth(),
    currency: "INR",
    amountUnit: "paise",
    timezone: "Asia/Kolkata",
  };
}

// ================= 2. GENERATE MONTHLY PAYROLL =================

export async function generatePayroll({
  instructorId,
  month,
  year,
  hourlyRatePaise,
  remarks = "",
  user,
}) {
  requireStaff(user);

  const period = validateMonthYear(month, year);

  validatePayrollPeriod(period.month, period.year);

  const instructor = await findInstructor(instructorId);

  const existingPayroll = await payrollModel.exists({
    instructor: instructorId,
    month: period.month,
    year: period.year,
  });

  if (existingPayroll) {
    fail(409, "Monthly payroll already exists");
  }

  const rate = resolveHourlyRate(instructor, hourlyRatePaise);

  const { periodStart, periodEnd } = getPayrollPeriod(
    period.month,
    period.year,
  );

  const summary = await calculateLessonSummary({
    instructorId,
    periodStart,
    periodEnd,
  });

  const payroll = new payrollModel({
    instructor: instructor._id,

    month: period.month,
    year: period.year,

    periodStart,
    periodEnd,

    lessonSummary: summary.lessonSummary,

    completedLessons: summary.completedLessons,

    attendanceSummary: {
      workingDays: summary.workingDays,
      approvedLeaveDays: 0,
      weeklyOffDays: 0,
    },

    hourlyRatePaise: rate,

    status: "draft",

    generatedBy: user.id,

    remarks,
  });

  return savePayroll(payroll);
}

// ================= 3. BULK PAYROLL GENERATION =================

export async function generateBulkPayroll({
  instructorIds,
  month,
  year,
  user,
}) {
  requireStaff(user);

  const period = validateMonthYear(month, year);

  validatePayrollPeriod(period.month, period.year);

  if (!Array.isArray(instructorIds) || instructorIds.length === 0) {
    fail(400, "Instructor IDs are required");
  }

  const uniqueIds = [...new Set(instructorIds.map(String))];

  if (uniqueIds.length > 100) {
    fail(400, "Maximum 100 instructors per request");
  }

  for (const instructorId of uniqueIds) {
    validateId(instructorId, "instructor ID");
  }

  const generated = [];
  const failed = [];

  for (const instructorId of uniqueIds) {
    try {
      const payroll = await generatePayroll({
        instructorId,
        month: period.month,
        year: period.year,
        user,
      });

      generated.push({
        instructorId,
        payrollId: payroll._id,
        netSalaryPaise: payroll.netSalaryPaise,
      });
    } catch (error) {
      failed.push({
        instructorId,
        reason: error.message,
      });
    }
  }

  return {
    totalRequested: uniqueIds.length,
    generatedCount: generated.length,
    failedCount: failed.length,
    generated,
    failed,
  };
}

// ================= 4. RECALCULATE DRAFT PAYROLL =================

export async function recalculatePayroll({ payrollId, hourlyRatePaise, user }) {
  requireStaff(user);

  const payroll = await findPayroll(payrollId);

  requireDraft(payroll);

  const summary = await calculateLessonSummary({
    instructorId: payroll.instructor,
    periodStart: payroll.periodStart,
    periodEnd: payroll.periodEnd,
  });

  payroll.lessonSummary = summary.lessonSummary;

  payroll.completedLessons = summary.completedLessons;

  payroll.attendanceSummary.workingDays = summary.workingDays;

  if (hourlyRatePaise !== undefined) {
    validateAmount(hourlyRatePaise, "Hourly rate");

    payroll.hourlyRatePaise = hourlyRatePaise;
  }

  return savePayroll(payroll);
}

// ================= 5. GET PAYROLL BY ID =================

export async function getPayrollById({ payrollId, user }) {
  const payroll = await findPayroll(payrollId);

  await verifyPayrollAccess(payroll, user);

  await payroll.populate("instructor");

  return payroll;
}

// ================= 6. GET ALL PAYROLL RECORDS =================

export async function getAllPayrolls({
  instructorId,
  month,
  year,
  status,
  page = 1,
  limit = 20,
  user,
}) {
  requireStaff(user);

  const pagination = validatePagination(page, limit);

  const filter = {};

  if (instructorId) {
    validateId(instructorId, "instructor ID");

    filter.instructor = instructorId;
  }

  if (month !== undefined) {
    const value = Number(month);

    if (!Number.isInteger(value) || value < 1 || value > 12) {
      fail(400, "Invalid month");
    }

    filter.month = value;
  }

  if (year !== undefined) {
    const value = Number(year);

    if (!Number.isInteger(value) || value < 2000 || value > 9999) {
      fail(400, "Invalid year");
    }

    filter.year = value;
  }

  if (status !== undefined) {
    if (!PAYROLL_STATUSES.includes(status)) {
      fail(400, "Invalid payroll status");
    }

    filter.status = status;
  }

  const [records, total] = await Promise.all([
    payrollModel
      .find(filter)
      .populate("instructor")
      .sort({
        year: -1,
        month: -1,
        _id: -1,
      })
      .skip(pagination.skip)
      .limit(pagination.limit),

    payrollModel.countDocuments(filter),
  ]);

  return {
    records,

    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total,
      totalPages: Math.ceil(total / pagination.limit),
    },
  };
}

// ================= 7. GET INSTRUCTOR PAYROLL HISTORY =================

export async function getInstructorPayrollHistory({
  instructorId,
  month,
  year,
  status,
  page = 1,
  limit = 20,
  user,
}) {
  requireStaff(user);

  await findInstructor(instructorId);

  return getAllPayrolls({
    instructorId,
    month,
    year,
    status,
    page,
    limit,
    user,
  });
}

// ================= 8. GET MY PAYROLL =================

export async function getMyPayrolls({ page = 1, limit = 20, user }) {
  requireInstructor(user);

  const instructor = await findInstructorByUser(user.id);

  const pagination = validatePagination(page, limit);

  const filter = {
    instructor: instructor._id,

    status: {
      $in: ["approved", "paid"],
    },
  };

  const [records, total] = await Promise.all([
    payrollModel
      .find(filter)
      .sort({
        year: -1,
        month: -1,
        _id: -1,
      })
      .skip(pagination.skip)
      .limit(pagination.limit),

    payrollModel.countDocuments(filter),
  ]);

  return {
    records,

    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total,
      totalPages: Math.ceil(total / pagination.limit),
    },
  };
}

// ================= 9. ADD SALARY ADJUSTMENT =================

export async function addPayrollAdjustment({
  payrollId,
  type,
  amountPaise,
  reason,
  user,
}) {
  requireStaff(user);

  if (!ADJUSTMENT_TYPES.includes(type)) {
    fail(400, "Invalid adjustment type");
  }

  validateAmount(amountPaise, "Adjustment amount");

  const adjustmentReason = validateText(reason, "Adjustment reason");

  const payroll = await findPayroll(payrollId);

  requireDraft(payroll);

  if (type === "deduction" && amountPaise > payroll.netSalaryPaise) {
    fail(400, "Deduction exceeds available salary");
  }

  payroll.adjustments.push({
    type,
    amountPaise,
    reason: adjustmentReason,
    addedBy: user.id,
    addedAt: new Date(),
  });

  return savePayroll(payroll);
}

// ================= 10. REMOVE SALARY ADJUSTMENT =================

export async function removePayrollAdjustment({
  payrollId,
  adjustmentId,
  user,
}) {
  requireStaff(user);

  validateId(adjustmentId, "adjustment ID");

  const payroll = await findPayroll(payrollId);

  requireDraft(payroll);

  const adjustment = payroll.adjustments.id(adjustmentId);

  if (!adjustment) {
    fail(404, "Salary adjustment not found");
  }

  if (
    ["bonus", "incentive"].includes(adjustment.type) &&
    adjustment.amountPaise > payroll.netSalaryPaise
  ) {
    fail(409, "Removing adjustment would make salary negative");
  }

  payroll.adjustments.pull(adjustmentId);

  return savePayroll(payroll);
}

// ================= 11. UPDATE ATTENDANCE SUMMARY =================

export async function updatePayrollAttendance({
  payrollId,
  approvedLeaveDays,
  weeklyOffDays,
  user,
}) {
  requireStaff(user);

  const payroll = await findPayroll(payrollId);

  requireDraft(payroll);

  const daysInMonth = new Date(
    Date.UTC(payroll.year, payroll.month, 0),
  ).getUTCDate();

  const leaves =
    approvedLeaveDays ?? payroll.attendanceSummary.approvedLeaveDays;

  const weeklyOffs = weeklyOffDays ?? payroll.attendanceSummary.weeklyOffDays;

  if (!Number.isInteger(leaves) || leaves < 0 || leaves > daysInMonth) {
    fail(400, "Invalid approved leave days");
  }

  if (
    !Number.isInteger(weeklyOffs) ||
    weeklyOffs < 0 ||
    weeklyOffs > daysInMonth
  ) {
    fail(400, "Invalid weekly off days");
  }

  const totalDays = payroll.attendanceSummary.workingDays + leaves + weeklyOffs;

  if (totalDays > daysInMonth) {
    fail(400, "Attendance days exceed days in month");
  }

  payroll.attendanceSummary.approvedLeaveDays = leaves;

  payroll.attendanceSummary.weeklyOffDays = weeklyOffs;

  return savePayroll(payroll);
}

// ================= 12. UPDATE PAYROLL DETAILS =================

export async function updatePayrollDetails({
  payrollId,
  hourlyRatePaise,
  remarks,
  user,
}) {
  requireStaff(user);

  const payroll = await findPayroll(payrollId);

  requireDraft(payroll);

  if (hourlyRatePaise !== undefined) {
    validateAmount(hourlyRatePaise, "Hourly rate");

    payroll.hourlyRatePaise = hourlyRatePaise;
  }

  if (remarks !== undefined) {
    if (typeof remarks !== "string" || remarks.length > 1000) {
      fail(400, "Invalid payroll remarks");
    }

    payroll.remarks = remarks.trim();
  }

  return savePayroll(payroll);
}

// ================= 13. APPROVE PAYROLL =================

export async function approvePayroll({ payrollId, user }) {
  requireStaff(user);

  const payroll = await findPayroll(payrollId);

  requireDraft(payroll);

  if (new Date() < payroll.periodEnd) {
    fail(409, "Payroll can only be approved after the month ends");
  }

  // Refresh lesson summary before final approval

  const summary = await calculateLessonSummary({
    instructorId: payroll.instructor,
    periodStart: payroll.periodStart,
    periodEnd: payroll.periodEnd,
  });

  payroll.lessonSummary = summary.lessonSummary;

  payroll.completedLessons = summary.completedLessons;

  payroll.attendanceSummary.workingDays = summary.workingDays;

  const daysInMonth = new Date(
    Date.UTC(payroll.year, payroll.month, 0),
  ).getUTCDate();

  const totalDays =
    payroll.attendanceSummary.workingDays +
    payroll.attendanceSummary.approvedLeaveDays +
    payroll.attendanceSummary.weeklyOffDays;

  if (totalDays > daysInMonth) {
    fail(409, "Please correct payroll attendance before approval");
  }

  payroll.status = "approved";

  payroll.approvedBy = user.id;

  payroll.approvedAt = new Date();

  return savePayroll(payroll);
}

// ================= 14. REOPEN APPROVED PAYROLL =================

export async function reopenPayroll({ payrollId, reason, user }) {
  requireStaff(user);

  const reopenReason = validateText(reason, "Reopen reason");

  const payroll = await findPayroll(payrollId);

  if (payroll.status !== "approved") {
    fail(409, "Only approved unpaid payroll can be reopened");
  }

  payroll.status = "draft";

  payroll.approvedBy = null;

  payroll.approvedAt = null;

  const remarks = [payroll.remarks, `Reopened: ${reopenReason}`]
    .filter(Boolean)
    .join("\n");

  if (remarks.length > 1000) {
    fail(400, "Payroll remarks limit exceeded");
  }

  payroll.remarks = remarks;

  return savePayroll(payroll);
}

// ================= 15. RECORD SALARY PAYMENT =================

export async function recordPayrollPayment({
  payrollId,
  amountPaise,
  paymentMethod,
  transactionReference = "",
  paidAt = new Date(),
  user,
}) {
  requireStaff(user);

  const payroll = await findPayroll(payrollId);

  if (payroll.status !== "approved") {
    fail(409, "Only approved payroll can be paid");
  }

  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    fail(400, "Invalid payment method");
  }

  if (!Number.isSafeInteger(amountPaise) || amountPaise < 0) {
    fail(400, "Invalid payment amount");
  }

  if (amountPaise !== payroll.netSalaryPaise) {
    fail(400, "Payment amount must match net salary");
  }

  if (typeof transactionReference !== "string") {
    fail(400, "Invalid transaction reference");
  }

  if (paymentMethod !== "cash" && !transactionReference.trim()) {
    fail(400, "Transaction reference is required");
  }

  const paymentDate = new Date(paidAt);

  if (!paidAt || !Number.isFinite(paymentDate.getTime())) {
    fail(400, "Invalid payment date");
  }

  if (paymentDate > new Date()) {
    fail(400, "Payment date cannot be in the future");
  }

  if (paymentDate < payroll.approvedAt) {
    fail(400, "Payment cannot precede payroll approval");
  }

  payroll.payment = {
    amountPaise,
    paymentMethod,

    transactionReference: transactionReference.trim(),

    paidAt: paymentDate,

    paidBy: user.id,
  };

  payroll.status = "paid";

  return savePayroll(payroll);
}

// ================= 16. CANCEL PAYROLL =================

export async function cancelPayroll({ payrollId, reason, user }) {
  requireStaff(user);

  const cancellationReason = validateText(reason, "Cancellation reason");

  const payroll = await findPayroll(payrollId);

  if (!["draft", "approved"].includes(payroll.status)) {
    fail(409, "Only draft or approved payroll can be cancelled");
  }

  payroll.status = "cancelled";

  payroll.cancellation = {
    reason: cancellationReason,
    cancelledBy: user.id,
    cancelledAt: new Date(),
  };

  return savePayroll(payroll);
}

// ================= 17. RESTORE CANCELLED PAYROLL =================

export async function restorePayroll({ payrollId, user }) {
  requireStaff(user);

  const payroll = await findPayroll(payrollId);

  if (payroll.status !== "cancelled") {
    fail(409, "Only cancelled payroll can be restored");
  }

  const summary = await calculateLessonSummary({
    instructorId: payroll.instructor,
    periodStart: payroll.periodStart,
    periodEnd: payroll.periodEnd,
  });

  payroll.lessonSummary = summary.lessonSummary;

  payroll.completedLessons = summary.completedLessons;

  payroll.attendanceSummary.workingDays = summary.workingDays;

  const remarks = [
    payroll.remarks,
    `Restored after cancellation: ${payroll.cancellation.reason}`,
  ]
    .filter(Boolean)
    .join("\n");

  if (remarks.length > 1000) {
    fail(400, "Payroll remarks limit exceeded");
  }

  payroll.remarks = remarks;

  payroll.status = "draft";

  payroll.approvedBy = null;

  payroll.approvedAt = null;

  payroll.cancellation = {
    reason: "",
    cancelledBy: null,
    cancelledAt: null,
  };

  return savePayroll(payroll);
}

// ================= 18. GET PAYROLL PAYMENT DETAILS =================

export async function getPayrollPayment({ payrollId, user }) {
  const payroll = await findPayroll(payrollId);

  await verifyPayrollAccess(payroll, user);

  return {
    payrollId: payroll._id,

    month: payroll.month,

    year: payroll.year,

    status: payroll.status,

    netSalaryPaise: payroll.netSalaryPaise,

    payment: payroll.payment,

    outstandingPaise:
      payroll.status === "approved" ? payroll.netSalaryPaise : 0,
  };
}

// ================= 19. GET MONTHLY PAYROLL STATISTICS =================

export async function getPayrollStats({ month, year, user }) {
  requireStaff(user);

  const current = getCurrentISTMonth();

  const period = validateMonthYear(
    month ?? current.month,
    year ?? current.year,
  );

  const [result] = await payrollModel.aggregate([
    {
      $match: {
        month: period.month,
        year: period.year,
      },
    },

    {
      $group: {
        _id: null,

        totalPayrolls: {
          $sum: 1,
        },

        draftCount: {
          $sum: {
            $cond: [{ $eq: ["$status", "draft"] }, 1, 0],
          },
        },

        approvedCount: {
          $sum: {
            $cond: [{ $eq: ["$status", "approved"] }, 1, 0],
          },
        },

        paidCount: {
          $sum: {
            $cond: [{ $eq: ["$status", "paid"] }, 1, 0],
          },
        },

        cancelledCount: {
          $sum: {
            $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0],
          },
        },

        totalNetSalaryPaise: {
          $sum: {
            $cond: [{ $ne: ["$status", "cancelled"] }, "$netSalaryPaise", 0],
          },
        },

        totalPaidPaise: {
          $sum: {
            $cond: [{ $eq: ["$status", "paid"] }, "$payment.amountPaise", 0],
          },
        },

        totalOutstandingPaise: {
          $sum: {
            $cond: [{ $eq: ["$status", "approved"] }, "$netSalaryPaise", 0],
          },
        },

        totalDraftSalaryPaise: {
          $sum: {
            $cond: [{ $eq: ["$status", "draft"] }, "$netSalaryPaise", 0],
          },
        },

        totalWorkingMinutes: {
          $sum: {
            $cond: [
              { $ne: ["$status", "cancelled"] },
              "$lessonSummary.totalWorkingMinutes",
              0,
            ],
          },
        },

        totalCompletedLessons: {
          $sum: {
            $cond: [
              { $ne: ["$status", "cancelled"] },
              "$lessonSummary.completedLessons",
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
  ]);

  const stats = result || {
    totalPayrolls: 0,
    draftCount: 0,
    approvedCount: 0,
    paidCount: 0,
    cancelledCount: 0,
    totalNetSalaryPaise: 0,
    totalPaidPaise: 0,
    totalOutstandingPaise: 0,
    totalDraftSalaryPaise: 0,
    totalWorkingMinutes: 0,
    totalCompletedLessons: 0,
  };

  return {
    month: period.month,
    year: period.year,

    ...stats,

    totalWorkingHours: Number((stats.totalWorkingMinutes / 60).toFixed(2)),
  };
}

// ================= 20. INSTRUCTOR SALARY DASHBOARD =================

export async function getMyPayrollDashboard({ user }) {
  requireInstructor(user);

  const instructor = await findInstructorByUser(user.id);

  const current = getCurrentISTMonth();

  const { periodStart, periodEnd } = getPayrollPeriod(
    current.month,
    current.year,
  );

  const [currentSummary, latestPayroll, stats] = await Promise.all([
    calculateLessonSummary({
      instructorId: instructor._id,
      periodStart,
      periodEnd,
    }),

    payrollModel
      .findOne({
        instructor: instructor._id,

        status: {
          $in: ["approved", "paid"],
        },
      })
      .sort({
        year: -1,
        month: -1,
      }),

    payrollModel.aggregate([
      {
        $match: {
          instructor: instructor._id,

          status: {
            $in: ["approved", "paid"],
          },
        },
      },

      {
        $group: {
          _id: null,

          totalEarnedPaise: {
            $sum: "$netSalaryPaise",
          },

          totalReceivedPaise: {
            $sum: {
              $cond: [{ $eq: ["$status", "paid"] }, "$payment.amountPaise", 0],
            },
          },

          totalPendingPaise: {
            $sum: {
              $cond: [{ $eq: ["$status", "approved"] }, "$netSalaryPaise", 0],
            },
          },

          totalPaidMonths: {
            $sum: {
              $cond: [{ $eq: ["$status", "paid"] }, 1, 0],
            },
          },
        },
      },

      {
        $project: {
          _id: 0,
        },
      },
    ]),
  ]);

  const hourlyRatePaise = instructor.get(FIELDS.instructorHourlyRate);

  const hasValidRate =
    Number.isSafeInteger(hourlyRatePaise) && hourlyRatePaise > 0;

  const estimatedSalaryPaise = hasValidRate
    ? Math.round(
        (currentSummary.lessonSummary.totalWorkingMinutes * hourlyRatePaise) /
          60,
      )
    : null;

  return {
    instructorId: instructor._id,

    currentMonth: {
      month: current.month,
      year: current.year,

      ...currentSummary.lessonSummary,

      workingDays: currentSummary.workingDays,

      totalWorkingHours: Number(
        (currentSummary.lessonSummary.totalWorkingMinutes / 60).toFixed(2),
      ),

      hourlyRatePaise: hasValidRate ? hourlyRatePaise : null,

      estimatedSalaryPaise,
    },

    latestPayroll,

    lifetimeSummary: stats[0] || {
      totalEarnedPaise: 0,
      totalReceivedPaise: 0,
      totalPendingPaise: 0,
      totalPaidMonths: 0,
    },
  };
}
