
import express from "express";

import {
  createEnrollment,
  convertLead,
  getAllEnrollments,
  getMyEnrollments,
  getEnrollmentById,
  recordPayment,
  getPaymentHistory,
  purchaseExtraLessons,
  updateEnrollmentStatus,
} from "../controllers/enrollment.controller.js";

import {
  isAuthenticated,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

const router = express.Router();

router.use(isAuthenticated);

const staffOnly = authorizeRoles("owner", "admin");

const enrollmentAccess = authorizeRoles(
  "owner",
  "admin",
  "learner"
);

// ================= STAFF ROUTES =================

router.post(
  "/",
  staffOnly,
  createEnrollment
);

router.post(
  "/convert/:leadId",
  staffOnly,
  convertLead
);

router.get(
  "/",
  staffOnly,
  getAllEnrollments
);

// ================= LEARNER ROUTES =================

router.get(
  "/me",
  authorizeRoles("learner"),
  getMyEnrollments
);

// ================= PAYMENT ROUTES =================

router.post(
  "/:id/payments",
  staffOnly,
  recordPayment
);

router.get(
  "/:id/payments",
  enrollmentAccess,
  getPaymentHistory
);

router.post(
  "/:id/extra-lessons",
  staffOnly,
  purchaseExtraLessons
);

// ================= STATUS ROUTE =================

router.patch(
  "/:id/status",
  staffOnly,
  updateEnrollmentStatus
);

// ================= SINGLE ENROLLMENT =================

router.get(
  "/:id",
  enrollmentAccess,
  getEnrollmentById
);

export default router;
