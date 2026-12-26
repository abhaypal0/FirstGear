
import { asyncHandler } from "../utils/asyncHandler.js";
import { fail } from "../utils/slot.utils.js";

import {
  getSkillOptions,
  createProgressAssessment,
  updateProgressAssessment,
  getProgressById,
  getProgressByLesson,
  getAllProgress,
  getEnrollmentProgressSummary,
  getMyProgress,
  getSkillHistory,
  getPendingAssessments,
  getAssessmentHistory,
  getProgressStats,
} from "../services/progress.service.js";

// ================= GET SKILL OPTIONS =================

export const getAvailableSkills = asyncHandler(
  async (req, res) => {
    const {
      vehicleType,
      transmission = "manual",
    } = req.query;

    const result = await getSkillOptions({
      vehicleType,
      transmission,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Driving skills fetched successfully",
      ...result,
    });
  }
);

// ================= CREATE PROGRESS ASSESSMENT =================

export const createAssessment = asyncHandler(
  async (req, res) => {
    const {
      lessonId,
      skills,
      feedback,
      strengths,
      improvementAreas,
      nextLessonFocus,
      readinessRecommendation,
      safetyConcern,
      safetyConcernDetails,
    } = req.body;

    const assessment =
      await createProgressAssessment({
        lessonId,
        skills,
        feedback,
        strengths,
        improvementAreas,
        nextLessonFocus,
        readinessRecommendation,
        safetyConcern,
        safetyConcernDetails,
        user: req.user,
      });

    return res.status(201).json({
      success: true,
      message: "Lesson assessment created successfully",
      assessment,
    });
  }
);

// ================= UPDATE PROGRESS ASSESSMENT =================

export const updateAssessment = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const {
      skills,
      feedback,
      strengths,
      improvementAreas,
      nextLessonFocus,
      readinessRecommendation,
      safetyConcern,
      safetyConcernDetails,
      reason,
    } = req.body;

    const assessment =
      await updateProgressAssessment({
        progressId: id,
        skills,
        feedback,
        strengths,
        improvementAreas,
        nextLessonFocus,
        readinessRecommendation,
        safetyConcern,
        safetyConcernDetails,
        reason,
        user: req.user,
      });

    return res.status(200).json({
      success: true,
      message: "Assessment updated successfully",
      assessment,
    });
  }
);

// ================= GET SINGLE ASSESSMENT =================

export const getAssessmentDetails = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const assessment = await getProgressById({
      progressId: id,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Assessment fetched successfully",
      assessment,
    });
  }
);

// ================= GET ASSESSMENT BY LESSON =================

export const getLessonAssessment = asyncHandler(
  async (req, res) => {
    const { lessonId } = req.params;

    const assessment = await getProgressByLesson({
      lessonId,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Lesson assessment fetched successfully",
      assessment,
    });
  }
);

// ================= GET ALL ASSESSMENTS =================

export const getAssessments = asyncHandler(
  async (req, res) => {
    const {
      learnerId,
      instructorId,
      enrollmentId,
      vehicleType,
      performanceLevel,
      readinessRecommendation,
      safetyConcern,
      page = 1,
      limit = 20,
    } = req.query;

    // Convert query string into boolean.

    let parsedSafetyConcern;

    if (safetyConcern !== undefined) {
      if (
        safetyConcern !== "true" &&
        safetyConcern !== "false"
      ) {
        fail(
          400,
          "Safety concern must be true or false"
        );
      }

      parsedSafetyConcern =
        safetyConcern === "true";
    }

    const result = await getAllProgress({
      learnerId,
      instructorId,
      enrollmentId,
      vehicleType,
      performanceLevel,
      readinessRecommendation,

      safetyConcern: parsedSafetyConcern,

      page,
      limit,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Assessments fetched successfully",
      count: result.assessments.length,
      ...result,
    });
  }
);

// ================= GET ENROLLMENT PROGRESS SUMMARY =================

export const getEnrollmentSummary = asyncHandler(
  async (req, res) => {
    const { enrollmentId } = req.params;

    const summary =
      await getEnrollmentProgressSummary({
        enrollmentId,
        user: req.user,
      });

    return res.status(200).json({
      success: true,
      message: "Enrollment progress fetched successfully",
      summary,
    });
  }
);

// ================= GET LEARNER'S OWN PROGRESS =================

export const getMyProgressSummary = asyncHandler(
  async (req, res) => {
    const { enrollmentId } = req.params;

    const summary = await getMyProgress({
      enrollmentId,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Your progress fetched successfully",
      summary,
    });
  }
);

// ================= GET SKILL IMPROVEMENT HISTORY =================

export const getSkillImprovementHistory =
  asyncHandler(async (req, res) => {
    const {
      enrollmentId,
      skill,
    } = req.params;

    const result = await getSkillHistory({
      enrollmentId,
      skill,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Skill improvement history fetched successfully",
      ...result,
    });
  });

// ================= GET PENDING ASSESSMENTS =================

export const getPendingLessonAssessments =
  asyncHandler(async (req, res) => {
    const {
      instructorId,
      learnerId,
      enrollmentId,
      page = 1,
      limit = 20,
    } = req.query;

    const result = await getPendingAssessments({
      instructorId,
      learnerId,
      enrollmentId,
      page,
      limit,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Pending assessments fetched successfully",
      count: result.lessons.length,
      ...result,
    });
  });

// ================= GET ASSESSMENT REVISION HISTORY =================

export const getAssessmentRevisionHistory =
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const result = await getAssessmentHistory({
      progressId: id,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Assessment revision history fetched successfully",
      ...result,
    });
  });

// ================= GET PROGRESS STATISTICS =================

export const getProgressStatistics = asyncHandler(
  async (req, res) => {
    const stats = await getProgressStats({
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Progress statistics fetched successfully",
      stats,
    });
  }
);
