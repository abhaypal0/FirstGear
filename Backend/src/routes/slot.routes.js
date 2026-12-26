import express from "express";

import {
  getDailySlots,
  checkSlotAvailability,
  getLessonSlots,
  getTrainingSessionSlots,
} from "../controllers/slot.controller.js";

import { authUser, authorizeRoles } from "../middlewares/auth.middleware.js";

const router = express.Router();

// ================= AUTHORIZATION =================

router.use(authUser, authorizeRoles("owner", "admin"));

// ================= DAILY RESOURCE SLOTS =================

router.get("/daily", getDailySlots);

// ================= CHECK SLOT AVAILABILITY =================

router.post("/check", checkSlotAvailability);

// ================= PRACTICAL LESSON LOCKS =================

router.get("/lesson/:lessonId", getLessonSlots);

// ================= TRAINING SESSION LOCKS =================

router.get("/training/:trainingSessionId", getTrainingSessionSlots);

export default router;
