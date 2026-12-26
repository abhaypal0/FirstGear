import express from "express";

import {
  createInstructor,
  getAllInstructors,
  getInstructorById,
  getMyProfile,
  updateInstructor,
  updateInstructorShift,
  updateInstructorStatus,
  applyLeave,
  updateLeaveStatus,
  reportSick,
  getAvailableInstructors,
  getInstructorStats,
} from "../controllers/instructor.controller.js";

import {
  authUser,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

const router = express.Router();

router.use(authUser);

const staffOnly = authorizeRoles("owner", "admin");

const instructorAccess = authorizeRoles("owner", "admin", "instructor");

// ================= STATIC ROUTES =================

router.post("/", staffOnly, createInstructor);

router.get("/", staffOnly, getAllInstructors);

router.get("/stats", staffOnly, getInstructorStats);

router.get(
  "/available",
  authorizeRoles("owner", "admin", "learner"),
  getAvailableInstructors,
);

router.get("/me", authorizeRoles("instructor"), getMyProfile);

router.post("/me/sick", authorizeRoles("instructor"), reportSick);

// ================= DYNAMIC ROUTES =================

router.get("/:id", instructorAccess, getInstructorById);

router.patch("/:id", staffOnly, updateInstructor);

router.patch("/:id/shift", staffOnly, updateInstructorShift);

router.patch("/:id/status", staffOnly, updateInstructorStatus);

// ================= LEAVE ROUTES =================

router.post("/:id/leaves", instructorAccess, applyLeave);

router.patch("/:id/leaves/:leaveId", staffOnly, updateLeaveStatus);

export default router;
