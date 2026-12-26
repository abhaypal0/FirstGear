
import mongoose from "mongoose";

import progressModel, {
  CAR_SKILLS,
  SCOOTER_SKILLS,
} from "../models/progress.model.js";

import lessonModel from "../models/lesson.model.js";
import enrollmentModel from "../models/enrollment.model.js";
import instructorModel from "../models/instructor.model.js";
import vehicleModel from "../models/vehicle.model.js";

import { fail } from "../utils/slot.utils.js";

// ================= CONSTANTS =================

const READINESS_TYPES = [
  "not_ready",
  "needs_practice",
  "ready_for_mock_test",
  "ready_for_driving_test",
];

const PERFORMANCE_LEVELS = [
  "beginner",
  "needs_improvement",
  "developing",
  "good",
  "excellent",
];

// ================= VALIDATE ID =================

const validateId = (id, field = "ID") => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    fail(400, `Invalid ${field}`);
  }
};

// ================= ROLE CHECK =================

const isStaff = (user) => {
  return ["owner", "admin"].includes(user?.role);
};

// ================= VALIDATE USER =================

const validateUser = (user) => {
  if (!user) {
    fail(401, "Authentication required");
  }

  validateId(user.id, "user ID");
};

// ================= VALIDATE TEXT =================

const validateText = (
  value,
  field,
  maxLength,
  required = false
) => {
  if (typeof value !== "string") {
    fail(400, `${field} must be a string`);
  }

  const text = value.trim();

  if (required && !text) {
    fail(400, `${field} is required`);
  }

  if (text.length > maxLength) {
    fail(
      400,
      `${field} cannot exceed ${maxLength} characters`
    );
  }

  return text;
};

// ================= VALIDATE TEXT ARRAY =================

const validateTextArray = (values, field) => {
  if (!Array.isArray(values)) {
    fail(400, `${field} must be an array`);
  }

  if (values.length > 20) {
    fail(400, `${field} cannot exceed 20 entries`);
  }

  const normalized = values.map((value) =>
    validateText(value, field, 300, true)
  );

  return [...new Set(normalized)];
};

// ================= ROUND NUMBER =================

const roundNumber = (value, digits = 2) => {
  return Number(value.toFixed(digits));
};

// ================= GET INSTRUCTOR PROFILE =================

const getInstructorProfile = async (
  user,
  requireActive = false
) => {
  validateUser(user);

  const instructor = await instructorModel.findOne({
    user: user.id,
  });

  if (!instructor) {
    fail(404, "Instructor profile not found");
  }

  if (
    requireActive &&
    instructor.status !== "active"
  ) {
    fail(403, "Instructor profile is not active");
  }

  return instructor;
};

// ================= FIND LESSON =================

const findLesson = async (lessonId) => {
  validateId(lessonId, "lesson ID");

  const lesson = await lessonModel.findById(
    lessonId
  );

  if (!lesson) {
    fail(404, "Lesson not found");
  }

  return lesson;
};

// ================= FIND PROGRESS =================

const findProgress = async (progressId) => {
  validateId(progressId, "progress ID");

  const progress = await progressModel.findById(
    progressId
  );

  if (!progress) {
    fail(404, "Progress assessment not found");
  }

  return progress;
};

// ================= CHECK ASSESSMENT ACCESS =================

const checkAssessmentAccess = async (
  record,
  user,
  writeAccess = false
) => {
  validateUser(user);

  // Owner and admin can access all assessments.

  if (isStaff(user)) {
    return;
  }

  // Learner can only read their own assessments.

  if (user.role === "learner") {
    if (
      !writeAccess &&
      record.learner.toString() ===
        user.id.toString()
    ) {
      return;
    }

    fail(403, "Access denied");
  }

  // Instructor can access their assigned lessons.

  if (user.role === "instructor") {
    const instructor =
      await getInstructorProfile(
        user,
        writeAccess
      );

    if (
      record.instructor.toString() !==
      instructor._id.toString()
    ) {
      fail(
        403,
        "You are not assigned to this lesson"
      );
    }

    return;
  }

  fail(403, "Access denied");
};

// ================= CHECK COMPLETED LESSON =================

const validateCompletedLesson = (lesson) => {
  if (lesson.status !== "completed") {
    fail(
      400,
      "Only completed lessons can be assessed"
    );
  }

  if (lesson.creditStatus !== "consumed") {
    fail(409, "Lesson credit has not been consumed");
  }

  if (
    lesson.currentDisruption ||
    (
      lesson.disruptionStatus &&
      lesson.disruptionStatus !== "none"
    )
  ) {
    fail(409, "Lesson has an unresolved disruption");
  }
};

// ================= GET APPLICABLE SKILLS =================

const getApplicableSkills = (
  vehicleType,
  transmission
) => {
  if (vehicleType === "scooter") {
    return [...SCOOTER_SKILLS];
  }

  if (vehicleType !== "car") {
    fail(400, "Invalid vehicle type");
  }

  if (transmission === "automatic") {
    return CAR_SKILLS.filter(
      (skill) =>
        ![
          "clutch_control",
          "gear_shifting",
        ].includes(skill)
    );
  }

  return [...CAR_SKILLS];
};

// ================= VALIDATE SKILL ASSESSMENTS =================

const validateSkills = ({
  skills,
  vehicleType,
  transmission,
}) => {
  if (
    !Array.isArray(skills) ||
    !skills.length
  ) {
    fail(
      400,
      "At least one skill assessment is required"
    );
  }

  const allowedSkills = getApplicableSkills(
    vehicleType,
    transmission
  );

  if (skills.length > allowedSkills.length) {
    fail(400, "Too many skill assessments");
  }

  const seen = new Set();

  return skills.map((assessment) => {
    if (
      !assessment ||
      typeof assessment !== "object" ||
      Array.isArray(assessment)
    ) {
      fail(400, "Invalid skill assessment");
    }

    const {
      skill,
      rating,
      remarks = "",
    } = assessment;

    if (!allowedSkills.includes(skill)) {
      fail(
        400,
        `${skill} is not applicable to this vehicle`
      );
    }

    if (seen.has(skill)) {
      fail(
        400,
        `Duplicate assessment for ${skill}`
      );
    }

    seen.add(skill);

    if (
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      fail(
        400,
        "Skill rating must be an integer between 1 and 5"
      );
    }

    return {
      skill,
      rating,

      remarks: validateText(
        remarks,
        "Skill remarks",
        500
      ),
    };
  });
};

// ================= VALIDATE ASSESSMENT DATA =================

const validateAssessmentData = ({
  skills,
  feedback,
  strengths = [],
  improvementAreas = [],
  nextLessonFocus = "",
  readinessRecommendation = "needs_practice",
  safetyConcern = false,
  safetyConcernDetails = "",
  vehicleType,
  transmission,
}) => {
  const validSkills = validateSkills({
    skills,
    vehicleType,
    transmission,
  });

  const validFeedback = validateText(
    feedback,
    "Instructor feedback",
    1500,
    true
  );

  const validStrengths = validateTextArray(
    strengths,
    "Strengths"
  );

  const validImprovementAreas = validateTextArray(
    improvementAreas,
    "Improvement areas"
  );

  const validNextLessonFocus = validateText(
    nextLessonFocus,
    "Next lesson focus",
    1000
  );

  // ================= READINESS VALIDATION =================

  if (
    !READINESS_TYPES.includes(
      readinessRecommendation
    )
  ) {
    fail(400, "Invalid readiness recommendation");
  }

  // ================= SAFETY VALIDATION =================

  if (typeof safetyConcern !== "boolean") {
    fail(400, "Safety concern must be a boolean");
  }

  const validSafetyDetails = validateText(
    safetyConcernDetails,
    "Safety concern details",
    1000,
    safetyConcern
  );

  if (
    safetyConcern &&
    [
      "ready_for_mock_test",
      "ready_for_driving_test",
    ].includes(readinessRecommendation)
  ) {
    fail(
      400,
      "Learner cannot be marked ready while safety concerns exist"
    );
  }

  return {
    skills: validSkills,

    feedback: validFeedback,

    strengths: validStrengths,

    improvementAreas: validImprovementAreas,

    nextLessonFocus: validNextLessonFocus,

    readinessRecommendation,

    safetyConcern,

    safetyConcernDetails: safetyConcern
      ? validSafetyDetails
      : "",
  };
};

// ================= SAVE PROGRESS =================

const saveProgress = async (progress) => {
  try {
    return await progress.save();
  } catch (error) {
    if (error.code === 11000) {
      fail(
        409,
        "An assessment already exists for this lesson"
      );
    }

    if (error.name === "VersionError") {
      fail(
        409,
        "Assessment was updated by another user. Please retry"
      );
    }

    throw error;
  }
};

// ================= POPULATE PROGRESS =================

const populateProgress = async (progress) => {
  await progress.populate([
    {
      path: "lesson",
      select:
        "startTime endTime actualStartTime actualEndTime status",
    },
    {
      path: "learner",
      select: "name",
    },
    {
      path: "instructor",
      select: "employeeId user",
      populate: {
        path: "user",
        select: "name",
      },
    },
    {
      path: "vehicle",
      select:
        "registrationNumber brand model vehicleType transmission",
    },
    {
      path: "assessedBy",
      select: "name role",
    },
    {
      path: "lastUpdatedBy",
      select: "name role",
    },
    {
      path: "assessmentHistory.updatedBy",
      select: "name role",
    },
  ]);

  return progress;
};

// ================= GET SKILL OPTIONS =================

export const getSkillOptions = async ({
  vehicleType,
  transmission = "manual",
  user,
}) => {
  validateUser(user);

  if (
    ![
      "owner",
      "admin",
      "instructor",
      "learner",
    ].includes(user.role)
  ) {
    fail(403, "Access denied");
  }

  if (
    !["car", "scooter"].includes(vehicleType)
  ) {
    fail(400, "Invalid vehicle type");
  }

  if (
    !["manual", "automatic"].includes(transmission)
  ) {
    fail(400, "Invalid transmission type");
  }

  return {
    vehicleType,
    transmission,

    skills: getApplicableSkills(
      vehicleType,
      transmission
    ),

    ratingScale: {
      1: "Beginner",
      2: "Needs improvement",
      3: "Developing",
      4: "Good",
      5: "Excellent",
    },

    readinessOptions: READINESS_TYPES,
  };
};

// ================= CREATE LESSON ASSESSMENT =================

export const createProgressAssessment = async ({
  lessonId,
  skills,
  feedback,
  strengths = [],
  improvementAreas = [],
  nextLessonFocus = "",
  readinessRecommendation = "needs_practice",
  safetyConcern = false,
  safetyConcernDetails = "",
  user,
}) => {
  validateUser(user);

  if (
    !isStaff(user) &&
    user.role !== "instructor"
  ) {
    fail(
      403,
      "Only instructors and staff can create assessments"
    );
  }

  // ================= FIND COMPLETED LESSON =================

  const lesson = await findLesson(lessonId);

  await checkAssessmentAccess(
    lesson,
    user,
    true
  );

  validateCompletedLesson(lesson);

  // ================= PREVENT DUPLICATE ASSESSMENT =================

  const existing = await progressModel.exists({
    lesson: lesson._id,
  });

  if (existing) {
    fail(
      409,
      "An assessment already exists for this lesson"
    );
  }

  // ================= CHECK ENROLLMENT =================

  const enrollment =
    await enrollmentModel.findById(
      lesson.enrollment
    );

  if (!enrollment) {
    fail(404, "Enrollment not found");
  }

  if (
    enrollment.learner.toString() !==
    lesson.learner.toString()
  ) {
    fail(409, "Lesson enrollment mismatch");
  }

  // ================= FIND VEHICLE =================

  const vehicle = await vehicleModel.findById(
    lesson.vehicle
  );

  if (!vehicle) {
    fail(404, "Vehicle not found");
  }

  if (
    vehicle.vehicleType !== lesson.vehicleType
  ) {
    fail(409, "Lesson vehicle type mismatch");
  }

  if (
    !["manual", "automatic"].includes(
      vehicle.transmission
    )
  ) {
    fail(409, "Vehicle transmission is unavailable");
  }

  // ================= VALIDATE ASSESSMENT =================

  const assessmentData = validateAssessmentData({
    skills,
    feedback,
    strengths,
    improvementAreas,
    nextLessonFocus,
    readinessRecommendation,
    safetyConcern,
    safetyConcernDetails,

    vehicleType: lesson.vehicleType,

    transmission: vehicle.transmission,
  });

  // ================= CREATE PROGRESS RECORD =================

  const progress = new progressModel({
    lesson: lesson._id,

    enrollment: lesson.enrollment,

    learner: lesson.learner,

    instructor: lesson.instructor,

    vehicle: lesson.vehicle,

    vehicleType: lesson.vehicleType,

    transmission: vehicle.transmission,

    lessonDate:
      lesson.actualStartTime ||
      lesson.startTime,

    durationMins: lesson.durationMins,

    ...assessmentData,

    assessedBy: user.id,

    assessedAt: new Date(),

    revisionCount: 0,
  });

  // Model automatically calculates score
  // and performance level.

  await saveProgress(progress);

  return await populateProgress(progress);
};

// ================= UPDATE LESSON ASSESSMENT =================

export const updateProgressAssessment = async ({
  progressId,
  skills,
  feedback,
  strengths,
  improvementAreas,
  nextLessonFocus,
  readinessRecommendation,
  safetyConcern,
  safetyConcernDetails,
  reason,
  user,
}) => {
  validateUser(user);

  if (
    !isStaff(user) &&
    user.role !== "instructor"
  ) {
    fail(403, "Access denied");
  }

  const progress = await findProgress(
    progressId
  );

  await checkAssessmentAccess(
    progress,
    user,
    true
  );

  const lesson = await findLesson(
    progress.lesson
  );

  validateCompletedLesson(lesson);

  await checkAssessmentAccess(
    lesson,
    user,
    true
  );

  const validReason = validateText(
    reason,
    "Update reason",
    500,
    true
  );

  // ================= CHECK UPDATE FIELDS =================

  const updateFields = {
    skills,
    feedback,
    strengths,
    improvementAreas,
    nextLessonFocus,
    readinessRecommendation,
    safetyConcern,
    safetyConcernDetails,
  };

  const hasUpdate = Object.values(
    updateFields
  ).some((value) => value !== undefined);

  if (!hasUpdate) {
    fail(400, "No assessment changes provided");
  }

  // ================= MERGE EXISTING DATA =================

  const existingSkills = progress.skills.map(
    (assessment) => ({
      skill: assessment.skill,
      rating: assessment.rating,
      remarks: assessment.remarks,
    })
  );

  const assessmentData = validateAssessmentData({
    skills:
      skills === undefined
        ? existingSkills
        : skills,

    feedback:
      feedback === undefined
        ? progress.feedback
        : feedback,

    strengths:
      strengths === undefined
        ? [...progress.strengths]
        : strengths,

    improvementAreas:
      improvementAreas === undefined
        ? [...progress.improvementAreas]
        : improvementAreas,

    nextLessonFocus:
      nextLessonFocus === undefined
        ? progress.nextLessonFocus
        : nextLessonFocus,

    readinessRecommendation:
      readinessRecommendation === undefined
        ? progress.readinessRecommendation
        : readinessRecommendation,

    safetyConcern:
      safetyConcern === undefined
        ? progress.safetyConcern
        : safetyConcern,

    safetyConcernDetails:
      safetyConcernDetails === undefined
        ? progress.safetyConcernDetails
        : safetyConcernDetails,

    vehicleType: progress.vehicleType,

    transmission: progress.transmission,
  });

  // ================= PRESERVE PREVIOUS ASSESSMENT =================

  progress.assessmentHistory.push({
    previousSkills: existingSkills,

    previousOverallScore:
      progress.overallScore,

    previousFeedback:
      progress.feedback,

    previousStrengths:
      [...progress.strengths],

    previousImprovementAreas:
      [...progress.improvementAreas],

    previousNextLessonFocus:
      progress.nextLessonFocus,

    previousReadinessRecommendation:
      progress.readinessRecommendation,

    previousSafetyConcern:
      progress.safetyConcern,

    previousSafetyConcernDetails:
      progress.safetyConcernDetails,

    reason: validReason,

    updatedBy: user.id,

    updatedAt: new Date(),
  });

  // ================= UPDATE ASSESSMENT =================

  progress.set(assessmentData);

  progress.revisionCount += 1;

  progress.lastUpdatedBy = user.id;

  progress.lastUpdatedAt = new Date();

  await saveProgress(progress);

  return await populateProgress(progress);
};

// ================= GET ASSESSMENT BY ID =================

export const getProgressById = async ({
  progressId,
  user,
}) => {
  const progress = await findProgress(
    progressId
  );

  await checkAssessmentAccess(
    progress,
    user
  );

  return await populateProgress(progress);
};

// ================= GET ASSESSMENT BY LESSON =================

export const getProgressByLesson = async ({
  lessonId,
  user,
}) => {
  const lesson = await findLesson(
    lessonId
  );

  await checkAssessmentAccess(
    lesson,
    user
  );

  const progress = await progressModel.findOne({
    lesson: lesson._id,
  });

  if (!progress) {
    fail(
      404,
      "No assessment found for this lesson"
    );
  }

  await checkAssessmentAccess(
    progress,
    user
  );

  return await populateProgress(progress);
};

// ================= BUILD ACCESS FILTER =================

const buildAccessFilter = async (user) => {
  validateUser(user);

  if (isStaff(user)) {
    return {};
  }

  if (user.role === "learner") {
    return {
      learner: user.id,
    };
  }

  if (user.role === "instructor") {
    const instructor =
      await getInstructorProfile(user);

    return {
      instructor: instructor._id,
    };
  }

  fail(403, "Access denied");
};

// ================= ADD RESOURCE FILTER =================

const addResourceFilter = (
  filter,
  field,
  value
) => {
  if (value === undefined) {
    return;
  }

  validateId(value, `${field} ID`);

  if (
    filter[field] &&
    filter[field].toString() !==
      value.toString()
  ) {
    fail(403, "Access denied");
  }

  filter[field] = value;
};

// ================= GET ALL ASSESSMENTS =================

export const getAllProgress = async ({
  learnerId,
  instructorId,
  enrollmentId,
  vehicleType,
  performanceLevel,
  readinessRecommendation,
  safetyConcern,
  page = 1,
  limit = 20,
  user,
}) => {
  const filter = await buildAccessFilter(user);

  // ================= PAGINATION =================

  const currentPage = Number(page);

  const pageLimit = Number(limit);

  if (
    !Number.isSafeInteger(currentPage) ||
    currentPage < 1
  ) {
    fail(400, "Invalid page number");
  }

  if (
    !Number.isSafeInteger(pageLimit) ||
    pageLimit < 1 ||
    pageLimit > 100
  ) {
    fail(400, "Limit must be between 1 and 100");
  }

  const skip = (currentPage - 1) * pageLimit;

  if (!Number.isSafeInteger(skip)) {
    fail(400, "Page number is too large");
  }

  // ================= RESOURCE FILTERS =================

  addResourceFilter(
    filter,
    "learner",
    learnerId
  );

  addResourceFilter(
    filter,
    "instructor",
    instructorId
  );

  addResourceFilter(
    filter,
    "enrollment",
    enrollmentId
  );

  // ================= VEHICLE FILTER =================

  if (vehicleType !== undefined) {
    if (
      !["car", "scooter"].includes(vehicleType)
    ) {
      fail(400, "Invalid vehicle type");
    }

    filter.vehicleType = vehicleType;
  }

  // ================= PERFORMANCE FILTER =================

  if (performanceLevel !== undefined) {
    if (
      !PERFORMANCE_LEVELS.includes(
        performanceLevel
      )
    ) {
      fail(400, "Invalid performance level");
    }

    filter.performanceLevel =
      performanceLevel;
  }

  // ================= READINESS FILTER =================

  if (readinessRecommendation !== undefined) {
    if (
      !READINESS_TYPES.includes(
        readinessRecommendation
      )
    ) {
      fail(400, "Invalid readiness recommendation");
    }

    filter.readinessRecommendation =
      readinessRecommendation;
  }

  // ================= SAFETY FILTER =================

  if (safetyConcern !== undefined) {
    if (typeof safetyConcern !== "boolean") {
      fail(400, "Safety concern must be a boolean");
    }

    filter.safetyConcern = safetyConcern;
  }

  // ================= FETCH ASSESSMENTS =================

  const [assessments, total] =
    await Promise.all([
      progressModel
        .find(filter)
        .select("-assessmentHistory")
        .populate("learner", "name")
        .populate({
          path: "instructor",
          select: "employeeId user",
          populate: {
            path: "user",
            select: "name",
          },
        })
        .populate(
          "lesson",
          "startTime endTime status"
        )
        .populate(
          "vehicle",
          "registrationNumber brand model"
        )
        .sort({
          lessonDate: -1,
          _id: -1,
        })
        .skip(skip)
        .limit(pageLimit),

      progressModel.countDocuments(filter),
    ]);

  return {
    assessments,

    pagination: {
      page: currentPage,
      limit: pageLimit,
      total,
      totalPages: Math.ceil(
        total / pageLimit
      ),
    },
  };
};

// ================= CHECK ENROLLMENT ACCESS =================

const getAccessibleEnrollment = async (
  enrollmentId,
  user
) => {
  validateUser(user);

  validateId(enrollmentId, "enrollment ID");

  const enrollment =
    await enrollmentModel.findById(
      enrollmentId
    );

  if (!enrollment) {
    fail(404, "Enrollment not found");
  }

  if (isStaff(user)) {
    return enrollment;
  }

  if (
    user.role === "learner" &&
    enrollment.learner.toString() ===
      user.id.toString()
  ) {
    return enrollment;
  }

  // Full enrollment summary is restricted
  // to staff and the enrollment owner.

  fail(403, "Access denied");
};

// ================= BUILD SKILL SUMMARY =================

const buildSkillSummary = (assessments) => {
  const skillMap = new Map();

  // Assessments must be sorted chronologically.

  for (const assessment of assessments) {
    for (const skill of assessment.skills) {
      if (!skillMap.has(skill.skill)) {
        skillMap.set(skill.skill, {
          skill: skill.skill,

          firstRating: skill.rating,

          latestRating: skill.rating,

          highestRating: skill.rating,

          totalRating: 0,

          assessmentCount: 0,

          lastAssessedAt:
            assessment.lessonDate,
        });
      }

      const entry = skillMap.get(
        skill.skill
      );

      entry.latestRating = skill.rating;

      entry.highestRating = Math.max(
        entry.highestRating,
        skill.rating
      );

      entry.totalRating += skill.rating;

      entry.assessmentCount += 1;

      entry.lastAssessedAt =
        assessment.lessonDate;
    }
  }

  return Array.from(skillMap.values())
    .map((entry) => ({
      skill: entry.skill,

      firstRating: entry.firstRating,

      latestRating: entry.latestRating,

      highestRating: entry.highestRating,

      averageRating: roundNumber(
        entry.totalRating /
          entry.assessmentCount
      ),

      improvement:
        entry.latestRating -
        entry.firstRating,

      assessmentCount:
        entry.assessmentCount,

      lastAssessedAt:
        entry.lastAssessedAt,

      status:
        entry.latestRating <= 2
          ? "needs_improvement"
          : entry.latestRating >= 4
            ? "strong"
            : "developing",
    }))
    .sort((a, b) =>
      a.skill.localeCompare(b.skill)
    );
};

// ================= BUILD SCORE TREND =================

const buildScoreTrend = (assessments) => {
  return assessments.map(
    (assessment, index) => ({
      assessmentNumber: index + 1,

      progressId: assessment._id,

      lessonId: assessment.lesson,

      lessonDate: assessment.lessonDate,

      overallScore:
        assessment.overallScore,

      performanceLevel:
        assessment.performanceLevel,

      totalAssessedSkills:
        assessment.skills.length,

      assessedSkills: assessment.skills
        .map((item) => item.skill)
        .sort(),

      safetyConcern:
        assessment.safetyConcern,
    })
  );
};

// ================= GET ENROLLMENT PROGRESS SUMMARY =================

export const getEnrollmentProgressSummary = async ({
  enrollmentId,
  user,
}) => {
  const enrollment =
    await getAccessibleEnrollment(
      enrollmentId,
      user
    );

  // ================= FETCH LESSONS AND ASSESSMENTS =================

  const [
    assessments,
    completedLessons,
    scheduledLessons,
    inProgressLessons,
    cancelledLessons,
    noShowLessons,
  ] = await Promise.all([
    progressModel
      .find({
        enrollment: enrollment._id,
      })
      .select("-assessmentHistory")
      .sort({
        lessonDate: 1,
        _id: 1,
      }),

    lessonModel.countDocuments({
      enrollment: enrollment._id,
      status: "completed",
    }),

    lessonModel.countDocuments({
      enrollment: enrollment._id,
      status: "scheduled",
    }),

    lessonModel.countDocuments({
      enrollment: enrollment._id,
      status: "in_progress",
    }),

    lessonModel.countDocuments({
      enrollment: enrollment._id,
      status: "cancelled",
    }),

    lessonModel.countDocuments({
      enrollment: enrollment._id,
      status: "no_show",
    }),
  ]);

  // ================= CREDIT SUMMARY =================

  const credits = {
    available:
      enrollment.practicalCredits?.available || 0,

    reserved:
      enrollment.practicalCredits?.reserved || 0,

    completed:
      enrollment.practicalCredits?.completed || 0,

    forfeited:
      enrollment.practicalCredits?.forfeited || 0,
  };

  const totalCredits =
    credits.available +
    credits.reserved +
    credits.completed +
    credits.forfeited;

  const completionPercentage =
    totalCredits > 0
      ? roundNumber(
          (credits.completed / totalCredits) *
            100
        )
      : 0;

  // ================= PERFORMANCE SUMMARY =================

  const totalAssessments =
    assessments.length;

  const firstAssessment =
    assessments[0] || null;

  const latestAssessment =
    assessments[totalAssessments - 1] || null;

  const averageScore =
    totalAssessments > 0
      ? roundNumber(
          assessments.reduce(
            (sum, assessment) =>
              sum + assessment.overallScore,
            0
          ) / totalAssessments
        )
      : null;

  const highestScore =
    totalAssessments > 0
      ? Math.max(
          ...assessments.map(
            (assessment) =>
              assessment.overallScore
          )
        )
      : null;

  // Compare overall scores only when
  // the assessed skill sets are identical.

  const getSkillSetKey = (assessment) =>
    assessment.skills
      .map((item) => item.skill)
      .sort()
      .join(",");

  const scoresComparable = Boolean(
    totalAssessments >= 2 &&
    getSkillSetKey(firstAssessment) ===
      getSkillSetKey(latestAssessment)
  );

  const improvementPoints =
    scoresComparable
      ? latestAssessment.overallScore -
        firstAssessment.overallScore
      : null;

  // ================= SKILL SUMMARY =================

  const skillSummary =
    buildSkillSummary(assessments);

  const weakSkills = skillSummary.filter(
    (skill) => skill.latestRating <= 2
  );

  const strongSkills = skillSummary.filter(
    (skill) => skill.latestRating >= 4
  );

  // ================= SKILL COVERAGE =================

  const vehicleType =
    enrollment.courseSnapshot?.vehicleType;

  const transmissions = [
    ...new Set(
      assessments.map(
        (assessment) =>
          assessment.transmission
      )
    ),
  ];

  const requiredSkills =
    vehicleType === "scooter"
      ? [...SCOOTER_SKILLS]
      : vehicleType === "car"
        ? getApplicableSkills(
            "car",
            transmissions.length === 1 &&
              transmissions[0] === "automatic"
              ? "automatic"
              : "manual"
          )
        : [];

  const assessedSkillNames = new Set(
    skillSummary.map((item) => item.skill)
  );

  const unassessedSkills =
    requiredSkills.filter(
      (skill) => !assessedSkillNames.has(skill)
    );

  const assessedRequiredSkills =
    requiredSkills.length -
    unassessedSkills.length;

  const skillCoveragePercentage =
    requiredSkills.length > 0
      ? roundNumber(
          (assessedRequiredSkills /
            requiredSkills.length) *
            100
        )
      : 0;

  // ================= READINESS SUMMARY =================

  const readinessRecommendation =
    latestAssessment?.readinessRecommendation ||
    "not_assessed";

  const latestSafetyConcern =
    latestAssessment?.safetyConcern || false;

  const hasHistoricalSafetyConcerns =
    assessments.some(
      (assessment) =>
        assessment.safetyConcern
    );

  // This is an internal training indicator.
  // It is not official RTO eligibility.

  const meetsInternalReadinessCriteria =
    Boolean(
      latestAssessment &&
      readinessRecommendation ===
        "ready_for_driving_test" &&
      !latestSafetyConcern &&
      requiredSkills.length > 0 &&
      unassessedSkills.length === 0 &&
      skillSummary.length > 0 &&
      skillSummary.every(
        (skill) => skill.latestRating >= 4
      ) &&
      completedLessons > 0 &&
      totalAssessments === completedLessons
    );

  // ================= RETURN SUMMARY =================

  return {
    enrollmentId: enrollment._id,

    learnerId: enrollment.learner,

    enrollmentStatus: enrollment.status,

    course: enrollment.courseSnapshot,

    // ================= LESSON STATISTICS =================

    lessons: {
      completed: completedLessons,

      scheduled: scheduledLessons,

      inProgress: inProgressLessons,

      cancelled: cancelledLessons,

      noShow: noShowLessons,

      assessed: totalAssessments,

      pendingAssessments: Math.max(
        0,
        completedLessons - totalAssessments
      ),
    },

    // ================= CREDIT STATISTICS =================

    credits: {
      ...credits,
      totalCredits,
      completionPercentage,
    },

    // ================= PERFORMANCE =================

    performance: {
      totalAssessments,

      firstScore:
        firstAssessment?.overallScore ?? null,

      latestScore:
        latestAssessment?.overallScore ?? null,

      averageScore,

      highestScore,

      improvementPoints,

      scoresComparable,

      latestPerformanceLevel:
        latestAssessment?.performanceLevel ||
        "not_assessed",
    },

    // ================= SKILLS =================

    skillSummary,

    weakSkills,

    strongSkills,

    skillCoverage: {
      requiredSkills,

      totalRequiredSkills:
        requiredSkills.length,

      assessedRequiredSkills,

      unassessedSkills,

      coveragePercentage:
        skillCoveragePercentage,
    },

    // ================= READINESS =================

    readiness: {
      recommendation:
        readinessRecommendation,

      meetsInternalReadinessCriteria,

      safetyConcern:
        latestSafetyConcern,

      hasHistoricalSafetyConcerns,

      safetyConcernDetails:
        latestAssessment?.safetyConcernDetails ||
        "",

      latestAssessmentDate:
        latestAssessment?.lessonDate ||
        null,
    },

    // ================= LATEST FEEDBACK =================

    latestFeedback: latestAssessment
      ? {
          feedback:
            latestAssessment.feedback,

          strengths:
            latestAssessment.strengths,

          improvementAreas:
            latestAssessment.improvementAreas,

          nextLessonFocus:
            latestAssessment.nextLessonFocus,
        }
      : null,

    // ================= PERFORMANCE CHART =================

    scoreTrend:
      buildScoreTrend(assessments),
  };
};

// ================= GET MY ENROLLMENT PROGRESS =================

export const getMyProgress = async ({
  enrollmentId,
  user,
}) => {
  validateUser(user);

  if (user.role !== "learner") {
    fail(403, "Only learners can access this endpoint");
  }

  return await getEnrollmentProgressSummary({
    enrollmentId,
    user,
  });
};

// ================= GET SKILL IMPROVEMENT HISTORY =================

export const getSkillHistory = async ({
  enrollmentId,
  skill,
  user,
}) => {
  const enrollment =
    await getAccessibleEnrollment(
      enrollmentId,
      user
    );

  const vehicleType =
    enrollment.courseSnapshot?.vehicleType;

  if (
    !["car", "scooter"].includes(vehicleType)
  ) {
    fail(409, "Enrollment vehicle type is unavailable");
  }

  const allowedSkills =
    vehicleType === "car"
      ? CAR_SKILLS
      : SCOOTER_SKILLS;

  if (!allowedSkills.includes(skill)) {
    fail(400, "Invalid driving skill");
  }

  const assessments = await progressModel
    .find({
      enrollment: enrollment._id,
      "skills.skill": skill,
    })
    .select(
      "lesson lessonDate skills instructor"
    )
    .populate({
      path: "instructor",
      select: "employeeId user",
      populate: {
        path: "user",
        select: "name",
      },
    })
    .sort({
      lessonDate: 1,
      _id: 1,
    });

  const history = assessments.map(
    (assessment) => {
      const skillAssessment =
        assessment.skills.find(
          (item) => item.skill === skill
        );

      return {
        lessonId: assessment.lesson,

        lessonDate: assessment.lessonDate,

        instructor: assessment.instructor,

        rating: skillAssessment.rating,

        remarks: skillAssessment.remarks,
      };
    }
  );

  const firstRating =
    history[0]?.rating ?? null;

  const latestRating =
    history[history.length - 1]?.rating ??
    null;

  const averageRating =
    history.length > 0
      ? roundNumber(
          history.reduce(
            (sum, item) => sum + item.rating,
            0
          ) / history.length
        )
      : null;

  return {
    enrollmentId: enrollment._id,

    skill,

    totalAssessments: history.length,

    firstRating,

    latestRating,

    averageRating,

    improvement:
      history.length >= 2
        ? latestRating - firstRating
        : null,

    history,
  };
};

// ================= GET PENDING ASSESSMENTS =================

export const getPendingAssessments = async ({
  instructorId,
  learnerId,
  enrollmentId,
  page = 1,
  limit = 20,
  user,
}) => {
  validateUser(user);

  if (
    !isStaff(user) &&
    user.role !== "instructor"
  ) {
    fail(403, "Access denied");
  }

  const filter = await buildAccessFilter(user);

  addResourceFilter(
    filter,
    "instructor",
    instructorId
  );

  addResourceFilter(
    filter,
    "learner",
    learnerId
  );

  addResourceFilter(
    filter,
    "enrollment",
    enrollmentId
  );

  filter.status = "completed";
  filter.creditStatus = "consumed";

  const currentPage = Number(page);
  const pageLimit = Number(limit);

  if (
    !Number.isSafeInteger(currentPage) ||
    currentPage < 1
  ) {
    fail(400, "Invalid page number");
  }

  if (
    !Number.isSafeInteger(pageLimit) ||
    pageLimit < 1 ||
    pageLimit > 100
  ) {
    fail(400, "Limit must be between 1 and 100");
  }

  const skip = (currentPage - 1) * pageLimit;

  if (!Number.isSafeInteger(skip)) {
    fail(400, "Page number is too large");
  }

  // Aggregation does not automatically cast
  // string IDs into MongoDB ObjectIds.

  for (const field of [
    "instructor",
    "learner",
    "enrollment",
  ]) {
    if (filter[field]) {
      filter[field] =
        new mongoose.Types.ObjectId(
          filter[field]
        );
    }
  }

  // ================= FIND UNASSESSED LESSONS =================

  const [result] = await lessonModel.aggregate([
    {
      $match: filter,
    },
    {
      $lookup: {
        from: progressModel.collection.name,

        localField: "_id",

        foreignField: "lesson",

        as: "assessment",
      },
    },
    {
      $match: {
        "assessment.0": {
          $exists: false,
        },
      },
    },
    {
      $facet: {
        lessons: [
          {
            $sort: {
              startTime: -1,
              _id: -1,
            },
          },
          {
            $skip: skip,
          },
          {
            $limit: pageLimit,
          },
          {
            $project: {
              _id: 1,
              learner: 1,
              instructor: 1,
              enrollment: 1,
              vehicle: 1,
              vehicleType: 1,
              startTime: 1,
              endTime: 1,
              actualStartTime: 1,
              actualEndTime: 1,
              durationMins: 1,
              status: 1,
            },
          },
        ],

        total: [
          {
            $count: "count",
          },
        ],
      },
    },
  ]);

  const lessons = result?.lessons || [];

  await lessonModel.populate(lessons, [
    {
      path: "learner",
      select: "name",
    },
    {
      path: "instructor",
      select: "employeeId user",
      populate: {
        path: "user",
        select: "name",
      },
    },
    {
      path: "vehicle",
      select:
        "registrationNumber brand model transmission",
    },
  ]);

  const total =
    result?.total?.[0]?.count || 0;

  return {
    lessons,

    pagination: {
      page: currentPage,
      limit: pageLimit,
      total,
      totalPages: Math.ceil(
        total / pageLimit
      ),
    },
  };
};

// ================= GET ASSESSMENT REVISION HISTORY =================

export const getAssessmentHistory = async ({
  progressId,
  user,
}) => {
  const progress = await findProgress(
    progressId
  );

  await checkAssessmentAccess(
    progress,
    user
  );

  await progress.populate([
    {
      path: "assessmentHistory.updatedBy",
      select: "name role",
    },
    {
      path: "lastUpdatedBy",
      select: "name role",
    },
  ]);

  return {
    progressId: progress._id,

    lessonId: progress.lesson,

    revisionCount:
      progress.revisionCount,

    lastUpdatedBy:
      progress.lastUpdatedBy,

    lastUpdatedAt:
      progress.lastUpdatedAt,

    history:
      progress.assessmentHistory,
  };
};

// ================= GET PROGRESS STATISTICS =================

export const getProgressStats = async ({
  user,
}) => {
  validateUser(user);

  if (!isStaff(user)) {
    fail(
      403,
      "Only staff can access progress statistics"
    );
  }

  const [result] =
    await progressModel.aggregate([
      {
        $facet: {
          // ================= ASSESSMENT SUMMARY =================

          summary: [
            {
              $group: {
                _id: null,

                totalAssessments: {
                  $sum: 1,
                },

                averageScore: {
                  $avg: "$overallScore",
                },

                totalSafetyConcerns: {
                  $sum: {
                    $cond: [
                      "$safetyConcern",
                      1,
                      0,
                    ],
                  },
                },
              },
            },
            {
              $project: {
                _id: 0,

                totalAssessments: 1,

                averageScore: {
                  $round: [
                    "$averageScore",
                    2,
                  ],
                },

                totalSafetyConcerns: 1,
              },
            },
          ],

          // ================= PERFORMANCE DISTRIBUTION =================

          byPerformanceLevel: [
            {
              $group: {
                _id: "$performanceLevel",

                count: {
                  $sum: 1,
                },
              },
            },
          ],

          // ================= VEHICLE DISTRIBUTION =================

          byVehicleType: [
            {
              $group: {
                _id: "$vehicleType",

                totalAssessments: {
                  $sum: 1,
                },

                averageScore: {
                  $avg: "$overallScore",
                },
              },
            },
            {
              $project: {
                _id: 1,

                totalAssessments: 1,

                averageScore: {
                  $round: [
                    "$averageScore",
                    2,
                  ],
                },
              },
            },
          ],

          // ================= LATEST ENROLLMENT READINESS =================

          latestReadiness: [
            {
              $sort: {
                lessonDate: -1,
                _id: -1,
              },
            },
            {
              $group: {
                _id: "$enrollment",

                readinessRecommendation: {
                  $first:
                    "$readinessRecommendation",
                },
              },
            },
            {
              $group: {
                _id:
                  "$readinessRecommendation",

                count: {
                  $sum: 1,
                },
              },
            },
          ],

          // ================= LATEST SAFETY CONCERNS =================

          latestSafetyConcerns: [
            {
              $sort: {
                lessonDate: -1,
                _id: -1,
              },
            },
            {
              $group: {
                _id: "$enrollment",

                safetyConcern: {
                  $first: "$safetyConcern",
                },
              },
            },
            {
              $match: {
                safetyConcern: true,
              },
            },
            {
              $count: "count",
            },
          ],
        },
      },
    ]);

  // ================= COUNT PENDING ASSESSMENTS =================

  const [pendingResult] =
    await lessonModel.aggregate([
      {
        $match: {
          status: "completed",

          creditStatus: "consumed",
        },
      },
      {
        $lookup: {
          from: progressModel.collection.name,

          localField: "_id",

          foreignField: "lesson",

          as: "assessment",
        },
      },
      {
        $match: {
          "assessment.0": {
            $exists: false,
          },
        },
      },
      {
        $count: "count",
      },
    ]);

  return {
    summary: result?.summary?.[0] || {
      totalAssessments: 0,
      averageScore: null,
      totalSafetyConcerns: 0,
    },

    pendingAssessments:
      pendingResult?.count || 0,

    enrollmentsWithLatestSafetyConcern:
      result?.latestSafetyConcerns?.[0]?.count ||
      0,

    byPerformanceLevel:
      result?.byPerformanceLevel || [],

    byVehicleType:
      result?.byVehicleType || [],

    latestReadiness:
      result?.latestReadiness || [],
  };
};
