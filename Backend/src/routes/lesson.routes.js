import express from "express";

import {
  createLesson,
  getAllLessons,
  getLessonById,
  getMyLessons,
  getInstructorLessons,
  startLesson,
  completeLesson,
  cancelLesson,
  markNoShow,
  addLessonRemarks,
} from "../controllers/lesson.controller.js";

import {
  authUser,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

const router = express.Router();

router.use(authUser);

const staffOnly = authorizeRoles("owner", "admin");

const teachingAccess = authorizeRoles("owner", "admin", "instructor");

const lessonAccess = authorizeRoles("owner", "admin", "instructor", "learner");

// ================= GENERAL ROUTES =================

router.post("/", staffOnly, createLesson);

router.get("/", staffOnly, getAllLessons);

router.get("/me", authorizeRoles("learner"), getMyLessons);

router.get(
  "/instructor/me",
  authorizeRoles("instructor"),
  getInstructorLessons,
);

// ================= LESSON SPECIFIC ROUTES =================

router.get("/:id", lessonAccess, getLessonById);

router.patch("/:id/start", teachingAccess, startLesson);

router.patch("/:id/complete", teachingAccess, completeLesson);

router.patch(
  "/:id/cancel",
  authorizeRoles("owner", "admin", "learner"),
  cancelLesson,
);

router.patch("/:id/no-show", teachingAccess, markNoShow);

router.patch("/:id/remarks", teachingAccess, addLessonRemarks);

export default router;
