import express from "express";

import { authUser, authorizeRoles } from "../middlewares/auth.middleware.js";

import {
  getAvailableLessonSlots,
  bookAutomaticLesson,
} from "../controllers/scheduling.controller.js";

const router = express.Router();

// Authentication

router.use(authUser);

// Authorization

router.use(authorizeRoles("owner", "admin", "learner"));

// Available lesson timings

router.get("/available-slots", getAvailableLessonSlots);

// Automatic lesson booking

router.post("/book", bookAutomaticLesson);

export default router;
