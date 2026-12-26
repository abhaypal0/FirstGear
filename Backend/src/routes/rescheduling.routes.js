
import express from "express";

import {
  isAuthenticated,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

import {
  getAvailableReschedulingSlots,
  updateLessonSchedule,
  getLessonRescheduleHistory,
} from "../controllers/rescheduling.controller.js";

const router = express.Router();

router.use(isAuthenticated);

router.use(
  authorizeRoles("owner", "admin", "learner")
);

router.get(
  "/:lessonId/available-slots",
  getAvailableReschedulingSlots
);

router.patch(
  "/:lessonId",
  updateLessonSchedule
);

router.get(
  "/:lessonId/history",
  getLessonRescheduleHistory
);

export default router;
