import express from "express";

import {
  authUser,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

import {
  getAvailablePayrollOptions,
  createPayroll,
  createBulkPayroll,
  recalculateMonthlyPayroll,
  getPayrollDetails,
  getPayrollRecords,
  getInstructorSalaryHistory,
  getMySalaryRecords,
  addSalaryAdjustment,
  removeSalaryAdjustment,
  updateAttendanceSummary,
  updateSalaryDetails,
  approveMonthlyPayroll,
  reopenMonthlyPayroll,
  recordSalaryPayment,
  cancelMonthlyPayroll,
  restoreMonthlyPayroll,
  getSalaryPaymentDetails,
  getPayrollStatistics,
  getMySalaryDashboard,
} from "../controllers/payroll.controller.js";

const router = express.Router();

// ================= AUTHENTICATION =================

router.use(authUser);

// ================= ROLE AUTHORIZATION =================

const staffOnly = authorizeRoles("owner", "admin");

const instructorOnly = authorizeRoles("instructor");

const payrollAccess = authorizeRoles("owner", "admin", "instructor");

// ================= PAYROLL OPTIONS =================

router.get("/options", staffOnly, getAvailablePayrollOptions);

// ================= PAYROLL STATISTICS =================

router.get("/stats", staffOnly, getPayrollStatistics);

// ================= INSTRUCTOR PERSONAL ROUTES =================

router.get("/me", instructorOnly, getMySalaryRecords);

router.get("/me/dashboard", instructorOnly, getMySalaryDashboard);

// ================= BULK PAYROLL GENERATION =================

router.post("/bulk", staffOnly, createBulkPayroll);

// ================= MONTHLY PAYROLL GENERATION =================

router.post("/", staffOnly, createPayroll);

// ================= GET ALL PAYROLL RECORDS =================

router.get("/", staffOnly, getPayrollRecords);

// ================= INSTRUCTOR SALARY HISTORY =================

router.get("/instructor/:instructorId", staffOnly, getInstructorSalaryHistory);

// ================= GET PAYROLL DETAILS =================

router.get("/:id", payrollAccess, getPayrollDetails);

// ================= UPDATE PAYROLL DETAILS =================

router.patch("/:id", staffOnly, updateSalaryDetails);

// ================= RECALCULATE PAYROLL =================

router.patch("/:id/recalculate", staffOnly, recalculateMonthlyPayroll);

// ================= ADD SALARY ADJUSTMENT =================

router.post("/:id/adjustments", staffOnly, addSalaryAdjustment);

// ================= REMOVE SALARY ADJUSTMENT =================

router.delete(
  "/:id/adjustments/:adjustmentId",
  staffOnly,
  removeSalaryAdjustment,
);

// ================= UPDATE ATTENDANCE =================

router.patch("/:id/attendance", staffOnly, updateAttendanceSummary);

// ================= APPROVE PAYROLL =================

router.patch("/:id/approve", staffOnly, approveMonthlyPayroll);

// ================= REOPEN PAYROLL =================

router.patch("/:id/reopen", staffOnly, reopenMonthlyPayroll);

// ================= RECORD SALARY PAYMENT =================

router.post("/:id/payment", staffOnly, recordSalaryPayment);

// ================= GET SALARY PAYMENT DETAILS =================

router.get("/:id/payment", payrollAccess, getSalaryPaymentDetails);

// ================= CANCEL PAYROLL =================

router.patch("/:id/cancel", staffOnly, cancelMonthlyPayroll);

// ================= RESTORE CANCELLED PAYROLL =================

router.patch("/:id/restore", staffOnly, restoreMonthlyPayroll);

// ================= EXPORT ROUTER =================

export default router;
