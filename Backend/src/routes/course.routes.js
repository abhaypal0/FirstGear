import express from "express";

import {
  createCourse,
  getAllCourses,
  getAdminCourses,
  getCourseById,
  updateCourse,
  updateCourseStatus,
} from "../controllers/course.controller.js";

import {
  authUser,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

const router = express.Router();

// Public routes

router.get("/", getAllCourses);

// Protected admin routes

router.get(
  "/admin/all",
  authUser,
  authorizeRoles("owner", "admin"),
  getAdminCourses
);

router.post(
  "/",
  authUser,
  authorizeRoles("owner", "admin"),
  createCourse
);

router.patch(
  "/:id/status",
  authUser,
  authorizeRoles("owner", "admin"),
  updateCourseStatus
);

router.patch(
  "/:id",
  authUser,
  authorizeRoles("owner", "admin"),
  updateCourse
);

// Public single course

router.get("/:id", getCourseById);

export default router;
