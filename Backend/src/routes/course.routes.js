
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
  isAuthenticated,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

const router = express.Router();

// Public routes

router.get("/", getAllCourses);

// Protected admin routes

router.get(
  "/admin/all",
  isAuthenticated,
  authorizeRoles("owner", "admin"),
  getAdminCourses
);

router.post(
  "/",
  isAuthenticated,
  authorizeRoles("owner", "admin"),
  createCourse
);

router.patch(
  "/:id/status",
  isAuthenticated,
  authorizeRoles("owner", "admin"),
  updateCourseStatus
);

router.patch(
  "/:id",
  isAuthenticated,
  authorizeRoles("owner", "admin"),
  updateCourse
);

// Public single course

router.get("/:id", getCourseById);

export default router;
