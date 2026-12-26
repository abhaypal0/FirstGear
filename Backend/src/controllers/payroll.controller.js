import { asyncHandler } from "../utils/asyncHandler.js";

import {
  getPayrollOptions,
  generatePayroll,
  generateBulkPayroll,
  recalculatePayroll,
  getPayrollById,
  getAllPayrolls,
  getInstructorPayrollHistory,
  getMyPayrolls,
  addPayrollAdjustment,
  removePayrollAdjustment,
  updatePayrollAttendance,
  updatePayrollDetails,
  approvePayroll,
  reopenPayroll,
  recordPayrollPayment,
  cancelPayroll,
  restorePayroll,
  getPayrollPayment,
  getPayrollStats,
  getMyPayrollDashboard,
} from "../services/payroll.service.js";

// ================= 1. GET PAYROLL OPTIONS =================

export const getAvailablePayrollOptions = asyncHandler(async (req, res) => {
  const options = await getPayrollOptions({
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Payroll options fetched successfully",
    options,
  });
});

// ================= 2. GENERATE MONTHLY PAYROLL =================

export const createPayroll = asyncHandler(async (req, res) => {
  const { instructorId, month, year, hourlyRatePaise, remarks } = req.body;

  const payroll = await generatePayroll({
    instructorId,
    month,
    year,
    hourlyRatePaise,
    remarks,
    user: req.user,
  });

  return res.status(201).json({
    success: true,
    message: "Monthly payroll generated successfully",
    payroll,
  });
});

// ================= 3. GENERATE BULK PAYROLL =================

export const createBulkPayroll = asyncHandler(async (req, res) => {
  const { instructorIds, month, year } = req.body;

  const result = await generateBulkPayroll({
    instructorIds,
    month,
    year,
    user: req.user,
  });

  const message =
    result.failedCount === 0
      ? "All payroll records generated successfully"
      : result.generatedCount === 0
        ? "No payroll records were generated"
        : "Payroll generation completed with some failures";

  return res.status(200).json({
    success: result.failedCount === 0,
    message,
    ...result,
  });
});

// ================= 4. RECALCULATE PAYROLL =================

export const recalculateMonthlyPayroll = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { hourlyRatePaise } = req.body;

  const payroll = await recalculatePayroll({
    payrollId: id,
    hourlyRatePaise,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Payroll recalculated successfully",
    payroll,
  });
});

// ================= 5. GET PAYROLL BY ID =================

export const getPayrollDetails = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const payroll = await getPayrollById({
    payrollId: id,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Payroll details fetched successfully",
    payroll,
  });
});

// ================= 6. GET ALL PAYROLL RECORDS =================

export const getPayrollRecords = asyncHandler(async (req, res) => {
  const { instructorId, month, year, status, page = 1, limit = 20 } = req.query;

  const result = await getAllPayrolls({
    instructorId,
    month,
    year,
    status,
    page,
    limit,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Payroll records fetched successfully",
    count: result.records.length,
    ...result,
  });
});

// ================= 7. INSTRUCTOR PAYROLL HISTORY =================

export const getInstructorSalaryHistory = asyncHandler(async (req, res) => {
  const { instructorId } = req.params;

  const { month, year, status, page = 1, limit = 20 } = req.query;

  const result = await getInstructorPayrollHistory({
    instructorId,
    month,
    year,
    status,
    page,
    limit,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Instructor salary history fetched successfully",
    count: result.records.length,
    ...result,
  });
});

// ================= 8. GET MY PAYROLL RECORDS =================

export const getMySalaryRecords = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;

  const result = await getMyPayrolls({
    page,
    limit,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Your salary records fetched successfully",
    count: result.records.length,
    ...result,
  });
});

// ================= 9. ADD SALARY ADJUSTMENT =================

export const addSalaryAdjustment = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { type, amountPaise, reason } = req.body;

  const payroll = await addPayrollAdjustment({
    payrollId: id,
    type,
    amountPaise,
    reason,
    user: req.user,
  });

  return res.status(201).json({
    success: true,
    message: "Salary adjustment added successfully",
    payroll,
  });
});

// ================= 10. REMOVE SALARY ADJUSTMENT =================

export const removeSalaryAdjustment = asyncHandler(async (req, res) => {
  const { id, adjustmentId } = req.params;

  const payroll = await removePayrollAdjustment({
    payrollId: id,
    adjustmentId,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Salary adjustment removed successfully",
    payroll,
  });
});

// ================= 11. UPDATE ATTENDANCE SUMMARY =================

export const updateAttendanceSummary = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { approvedLeaveDays, weeklyOffDays } = req.body;

  const payroll = await updatePayrollAttendance({
    payrollId: id,
    approvedLeaveDays,
    weeklyOffDays,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Payroll attendance updated successfully",
    payroll,
  });
});

// ================= 12. UPDATE PAYROLL DETAILS =================

export const updateSalaryDetails = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { hourlyRatePaise, remarks } = req.body;

  const payroll = await updatePayrollDetails({
    payrollId: id,
    hourlyRatePaise,
    remarks,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Payroll details updated successfully",
    payroll,
  });
});

// ================= 13. APPROVE PAYROLL =================

export const approveMonthlyPayroll = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const payroll = await approvePayroll({
    payrollId: id,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Monthly payroll approved successfully",
    payroll,
  });
});

// ================= 14. REOPEN PAYROLL =================

export const reopenMonthlyPayroll = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { reason } = req.body;

  const payroll = await reopenPayroll({
    payrollId: id,
    reason,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Payroll reopened successfully",
    payroll,
  });
});

// ================= 15. RECORD SALARY PAYMENT =================

export const recordSalaryPayment = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { amountPaise, paymentMethod, transactionReference, paidAt } = req.body;

  const payroll = await recordPayrollPayment({
    payrollId: id,
    amountPaise,
    paymentMethod,
    transactionReference,
    paidAt,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Salary payment recorded successfully",
    payroll,
  });
});

// ================= 16. CANCEL PAYROLL =================

export const cancelMonthlyPayroll = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { reason } = req.body;

  const payroll = await cancelPayroll({
    payrollId: id,
    reason,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Monthly payroll cancelled successfully",
    payroll,
  });
});

// ================= 17. RESTORE CANCELLED PAYROLL =================

export const restoreMonthlyPayroll = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const payroll = await restorePayroll({
    payrollId: id,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Cancelled payroll restored successfully",
    payroll,
  });
});

// ================= 18. GET PAYMENT DETAILS =================

export const getSalaryPaymentDetails = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await getPayrollPayment({
    payrollId: id,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Salary payment details fetched successfully",
    ...result,
  });
});

// ================= 19. GET PAYROLL STATISTICS =================

export const getPayrollStatistics = asyncHandler(async (req, res) => {
  const { month, year } = req.query;

  const stats = await getPayrollStats({
    month,
    year,
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Payroll statistics fetched successfully",
    stats,
  });
});

// ================= 20. INSTRUCTOR SALARY DASHBOARD =================

export const getMySalaryDashboard = asyncHandler(async (req, res) => {
  const dashboard = await getMyPayrollDashboard({
    user: req.user,
  });

  return res.status(200).json({
    success: true,
    message: "Instructor salary dashboard fetched successfully",
    dashboard,
  });
});
