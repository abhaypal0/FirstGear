
import express from "express";

import {
  isAuthenticated,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

import {
  getAvailableRTOOptions,
  createRTO,
  getRTODetails,
  getEnrollmentRTO,
  getRTORecords,
  getMyRTO,
  submitDocument,
  reviewDocument,
  getDocuments,
  submitApplication,
  registerExistingLL,
  scheduleAppointment,
  cancelAppointment,
  recordTestResult,
  issueLicence,
  addGovernmentFee,
  getFeeDetails,
  rejectApplication,
  cancelApplication,
  updateRTO,
  getLicenceEligibility,
  getUpcomingAppointments,
  getExpiringLicences,
  getRTOStatusHistory,
  getRTOStatistics,
} from "../controllers/rto.controller.js";

const router = express.Router();

// ================= AUTHENTICATION =================

router.use(isAuthenticated);

// ================= ROLE MIDDLEWARE =================

const staffOnly = authorizeRoles(
  "owner",
  "admin"
);

const learnerOnly = authorizeRoles(
  "learner"
);

const rtoAccess = authorizeRoles(
  "owner",
  "admin",
  "learner"
);

// ================= STATIC ROUTES =================

// Get RTO options

router.get(
  "/options",
  rtoAccess,
  getAvailableRTOOptions
);

// Get RTO statistics

router.get(
  "/stats",
  staffOnly,
  getRTOStatistics
);

// Get learner's own RTO records

router.get(
  "/me",
  learnerOnly,
  getMyRTO
);

// Get upcoming RTO appointments

router.get(
  "/appointments/upcoming",
  rtoAccess,
  getUpcomingAppointments
);

// Get expiring learner licences

router.get(
  "/licences/expiring",
  staffOnly,
  getExpiringLicences
);

// ================= MAIN RTO ROUTES =================

// Create RTO record

router.post(
  "/",
  staffOnly,
  createRTO
);

// Get all RTO records

router.get(
  "/",
  staffOnly,
  getRTORecords
);

// Get RTO record by enrollment

router.get(
  "/enrollment/:enrollmentId",
  rtoAccess,
  getEnrollmentRTO
);

// Get single RTO record

router.get(
  "/:id",
  rtoAccess,
  getRTODetails
);

// Update RTO administrative details

router.patch(
  "/:id",
  staffOnly,
  updateRTO
);

// ================= DOCUMENT ROUTES =================

// Get documents and verification checklist

router.get(
  "/:id/documents",
  rtoAccess,
  getDocuments
);

// Submit or resubmit document

router.post(
  "/:id/documents",
  rtoAccess,
  submitDocument
);

// Verify or reject document

router.patch(
  "/:id/documents/:documentId/review",
  staffOnly,
  reviewDocument
);

// ================= LICENCE APPLICATION ROUTES =================

// Record LL or DL application

router.post(
  "/:id/application",
  staffOnly,
  submitApplication
);

// Register existing learner licence

router.post(
  "/:id/existing-ll",
  staffOnly,
  registerExistingLL
);

// Reject licence application

router.patch(
  "/:id/application/reject",
  staffOnly,
  rejectApplication
);

// Cancel licence application

router.patch(
  "/:id/application/cancel",
  staffOnly,
  cancelApplication
);

// ================= APPOINTMENT ROUTES =================

// Schedule RTO appointment

router.post(
  "/:id/appointments",
  staffOnly,
  scheduleAppointment
);

// Cancel RTO appointment

router.patch(
  "/:id/appointments/:attemptId/cancel",
  staffOnly,
  cancelAppointment
);

// Record RTO test result

router.patch(
  "/:id/appointments/:attemptId/result",
  staffOnly,
  recordTestResult
);

// ================= LICENCE ISSUANCE =================

// Record issued learner or driving licence

router.patch(
  "/:id/issue-licence",
  staffOnly,
  issueLicence
);

// ================= GOVERNMENT FEE ROUTES =================

// Record government fee payment

router.post(
  "/:id/fees",
  staffOnly,
  addGovernmentFee
);

// Get government fee details

router.get(
  "/:id/fees",
  rtoAccess,
  getFeeDetails
);

// ================= ELIGIBILITY ROUTE =================

// Get driving licence eligibility

router.get(
  "/:id/eligibility",
  rtoAccess,
  getLicenceEligibility
);

// ================= AUDIT HISTORY ROUTE =================

// Get RTO status history

router.get(
  "/:id/history",
  rtoAccess,
  getRTOStatusHistory
);

// ================= EXPORT ROUTER =================

export default router;
