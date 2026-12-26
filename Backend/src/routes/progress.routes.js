
import express from "express";

import {
  isAuthenticated,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

import {
  getAvailableSkills,
  createAssessment,
  updateAssessment,
  getAssessmentDetails,
  getLessonAssessment,
  getAssessments,
  getEnrollmentSummary,
  getMyProgressSummary,
  getSkillImprovementHistory,
  getPendingLessonAssessments,
  getAssessmentRevisionHistory,
  getProgressStatistics,
} from "../controllers/progress.controller.js";

const router = express.Router();

// ================= AUTHENTICATION =================

router.use(isAuthenticated);

// ================= ROLE AUTHORIZATION =================

const staffOnly = authorizeRoles(
  "owner",
  "admin"
);

const teachingAccess = authorizeRoles(
  "owner",
  "admin",
  "instructor"
);

const progressAccess = authorizeRoles(
  "owner",
  "admin",
  "instructor",
  "learner"
);

const enrollmentAccess = authorizeRoles(
  "owner",
  "admin",
  "learner"
);

const learnerOnly = authorizeRoles(
  "learner"
);

// ================= GET AVAILABLE DRIVING SKILLS =================

router.get(
  "/skills",
  progressAccess,
  getAvailableSkills
);

// ================= GET PROGRESS STATISTICS =================

router.get(
  "/stats",
  staffOnly,
  getProgressStatistics
);

// ================= GET PENDING ASSESSMENTS =================

router.get(
  "/pending",
  teachingAccess,
  getPendingLessonAssessments
);

// ================= CREATE LESSON ASSESSMENT =================

router.post(
  "/",
  teachingAccess,
  createAssessment
);

// ================= GET ALL ASSESSMENTS =================

router.get(
  "/",
  progressAccess,
  getAssessments
);

// ================= GET LEARNER'S OWN PROGRESS =================

router.get(
  "/me/:enrollmentId",
  learnerOnly,
  getMyProgressSummary
);

// ================= GET ASSESSMENT BY LESSON =================

router.get(
  "/lesson/:lessonId",
  progressAccess,
  getLessonAssessment
);

// ================= GET SKILL IMPROVEMENT HISTORY =================

router.get(
  "/enrollment/:enrollmentId/skills/:skill",
  enrollmentAccess,
  getSkillImprovementHistory
);

// ================= GET ENROLLMENT PROGRESS SUMMARY =================

router.get(
  "/enrollment/:enrollmentId",
  enrollmentAccess,
  getEnrollmentSummary
);

// ================= GET ASSESSMENT REVISION HISTORY =================

router.get(
  "/:id/history",
  progressAccess,
  getAssessmentRevisionHistory
);

// ================= GET SINGLE ASSESSMENT =================

router.get(
  "/:id",
  progressAccess,
  getAssessmentDetails
);

// ================= UPDATE ASSESSMENT =================

router.patch(
  "/:id",
  teachingAccess,
  updateAssessment
);

// ================= EXPORT ROUTER =================

export default router;
