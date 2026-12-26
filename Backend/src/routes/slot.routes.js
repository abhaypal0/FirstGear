import express from "express";

import {
  getDailySlots,
  checkSlotAvailability,
  getLessonSlots,
} from "../controllers/slot.controller.js";

import {
  authUser,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

const router = express.Router();

router.use(authUser, authorizeRoles("owner", "admin"));

router.get("/daily", getDailySlots);

router.post("/check", checkSlotAvailability);

router.get("/lesson/:lessonId", getLessonSlots);

export default router;
