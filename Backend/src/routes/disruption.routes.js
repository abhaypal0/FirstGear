
import express from "express";

import {
  isAuthenticated,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

import {
  getAllDisruptions,
  getMyDisruptions,
  getDisruptionById,
  updateDisruptionConsent,
  getAvailablePrioritySlots,
  rescheduleDisruptedLesson,
  retryDisruptionRecovery,
} from "../controllers/disruption.controller.js";

const router = express.Router();

router.use(isAuthenticated);

const staffOnly = authorizeRoles("owner", "admin");

const learnerOnly = authorizeRoles("learner");

const disruptionAccess = authorizeRoles(
  "owner",
  "admin",
  "learner"
);

// Admin APIs

router.get(
  "/",
  staffOnly,
  getAllDisruptions
);

// Learner APIs

router.get(
  "/me",
  learnerOnly,
  getMyDisruptions
);

// Common APIs

router.get(
  "/:id",
  disruptionAccess,
  getDisruptionById
);

router.patch(
  "/:id/consent",
  learnerOnly,
  updateDisruptionConsent
);

router.get(
  "/:id/available-slots",
  disruptionAccess,
  getAvailablePrioritySlots
);

router.patch(
  "/:id/reschedule",
  disruptionAccess,
  rescheduleDisruptedLesson
);

router.patch(
  "/:id/retry",
  staffOnly,
  retryDisruptionRecovery
);

export default router;
