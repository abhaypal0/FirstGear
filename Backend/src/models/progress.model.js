
import mongoose from "mongoose";

// ================= CAR DRIVING SKILLS =================

export const CAR_SKILLS = [
  "steering_control",
  "clutch_control",
  "gear_shifting",
  "braking",
  "accelerator_control",
  "mirror_usage",
  "parking",
  "reverse_driving",
  "traffic_awareness",
  "lane_discipline",
  "hill_start",
  "safety_awareness",
];

// ================= SCOOTER DRIVING SKILLS =================

export const SCOOTER_SKILLS = [
  "balance",
  "throttle_control",
  "braking",
  "turning",
  "traffic_awareness",
  "indicator_usage",
  "road_positioning",
  "speed_control",
  "safety_awareness",
];

// ================= ALL AVAILABLE SKILLS =================

const ALL_SKILLS = [
  ...new Set([
    ...CAR_SKILLS,
    ...SCOOTER_SKILLS,
  ]),
];

// ================= SKILL ASSESSMENT SCHEMA =================

const skillAssessmentSchema = new mongoose.Schema(
  {
    skill: {
      type: String,
      enum: ALL_SKILLS,
      required: true,
    },

    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,

      validate: {
        validator: Number.isInteger,
        message: "Skill rating must be an integer",
      },
    },

    remarks: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },
  {
    _id: false,
  }
);

// ================= ASSESSMENT HISTORY SCHEMA =================

const assessmentHistorySchema = new mongoose.Schema(
  {
    previousSkills: {
      type: [skillAssessmentSchema],
      required: true,
    },

    previousOverallScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },

    previousFeedback: {
      type: String,
      default: "",
    },

    previousStrengths: {
      type: [String],
      default: [],
    },

    previousImprovementAreas: {
      type: [String],
      default: [],
    },

    previousNextLessonFocus: {
      type: String,
      default: "",
    },

    previousReadinessRecommendation: {
      type: String,
      enum: [
        "not_ready",
        "needs_practice",
        "ready_for_mock_test",
        "ready_for_driving_test",
      ],
      required: true,
    },

    previousSafetyConcern: {
      type: Boolean,
      default: false,
    },

    previousSafetyConcernDetails: {
      type: String,
      default: "",
    },

    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: true,
  }
);

// ================= PROGRESS SCHEMA =================

const progressSchema = new mongoose.Schema(
  {
    // ================= LESSON REFERENCES =================

    lesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lesson",
      required: true,
      unique: true,
    },

    enrollment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Enrollment",
      required: true,
    },

    learner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Instructor",
      required: true,
    },

    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      required: true,
    },

    // ================= LESSON SNAPSHOT =================

    vehicleType: {
      type: String,
      enum: ["car", "scooter"],
      required: true,
    },

    transmission: {
      type: String,
      enum: ["manual", "automatic"],
      required: true,
    },

    lessonDate: {
      type: Date,
      required: true,
    },

    durationMins: {
      type: Number,
      enum: [30, 45, 60],
      required: true,
    },

    // ================= SKILL ASSESSMENT =================

    skills: {
      type: [skillAssessmentSchema],
      required: true,

      validate: {
        validator: function (skills) {
          return (
            Array.isArray(skills) &&
            skills.length > 0
          );
        },

        message:
          "At least one skill assessment is required",
      },
    },

    // ================= PERFORMANCE SCORE =================

    overallScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },

    performanceLevel: {
      type: String,
      enum: [
        "beginner",
        "needs_improvement",
        "developing",
        "good",
        "excellent",
      ],
      default: "beginner",
    },

    // ================= INSTRUCTOR FEEDBACK =================

    feedback: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1500,
    },

    strengths: {
      type: [
        {
          type: String,
          trim: true,
          maxlength: 300,
        },
      ],
      default: [],
    },

    improvementAreas: {
      type: [
        {
          type: String,
          trim: true,
          maxlength: 300,
        },
      ],
      default: [],
    },

    nextLessonFocus: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    // ================= DRIVING TEST READINESS =================

    readinessRecommendation: {
      type: String,
      enum: [
        "not_ready",
        "needs_practice",
        "ready_for_mock_test",
        "ready_for_driving_test",
      ],
      default: "needs_practice",
    },

    // ================= SAFETY ASSESSMENT =================

    safetyConcern: {
      type: Boolean,
      default: false,
    },

    safetyConcernDetails: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    // ================= ASSESSMENT DETAILS =================

    assessedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    assessedAt: {
      type: Date,
      default: Date.now,
    },

    // ================= UPDATE TRACKING =================

    revisionCount: {
      type: Number,
      min: 0,
      default: 0,

      validate: {
        validator: Number.isInteger,
        message: "Revision count must be an integer",
      },
    },

    lastUpdatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    lastUpdatedAt: {
      type: Date,
      default: null,
    },

    assessmentHistory: {
      type: [assessmentHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,

    optimisticConcurrency: true,

    toJSON: {
      virtuals: true,
    },

    toObject: {
      virtuals: true,
    },
  }
);

// ================= PRE VALIDATION =================

progressSchema.pre("validate", function () {
  // ================= VALIDATE SKILL TYPE =================

  const allowedSkills =
    this.vehicleType === "car"
      ? CAR_SKILLS
      : SCOOTER_SKILLS;

  const uniqueSkills = new Set();

  let totalRating = 0;

  let validRatings = true;

  for (const assessment of this.skills || []) {
    // Check vehicle-specific skills

    if (!allowedSkills.includes(assessment.skill)) {
      this.invalidate(
        "skills",
        `${assessment.skill} is not valid for ${this.vehicleType}`
      );
    }

    // Prevent duplicate skill assessment

    if (uniqueSkills.has(assessment.skill)) {
      this.invalidate(
        "skills",
        `Duplicate assessment for ${assessment.skill}`
      );
    }

    uniqueSkills.add(assessment.skill);

    // ================= AUTOMATIC CAR VALIDATION =================

    if (
      this.vehicleType === "car" &&
      this.transmission === "automatic" &&
      [
        "clutch_control",
        "gear_shifting",
      ].includes(assessment.skill)
    ) {
      this.invalidate(
        "skills",
        `${assessment.skill} is not applicable to automatic cars`
      );
    }

    // ================= VALIDATE RATING =================

    if (
      !Number.isInteger(assessment.rating) ||
      assessment.rating < 1 ||
      assessment.rating > 5
    ) {
      validRatings = false;

      this.invalidate(
        "skills",
        "All skill ratings must be integers between 1 and 5"
      );

      continue;
    }

    totalRating += assessment.rating;
  }

  // ================= CALCULATE OVERALL SCORE =================

  if (this.skills?.length && validRatings) {
    const maximumRating =
      this.skills.length * 5;

    this.overallScore = Math.round(
      (totalRating / maximumRating) * 100
    );

    // ================= CALCULATE PERFORMANCE LEVEL =================

    if (this.overallScore < 40) {
      this.performanceLevel = "beginner";

    } else if (this.overallScore < 60) {
      this.performanceLevel =
        "needs_improvement";

    } else if (this.overallScore < 80) {
      this.performanceLevel = "developing";

    } else if (this.overallScore < 90) {
      this.performanceLevel = "good";

    } else {
      this.performanceLevel = "excellent";
    }
  }

  // ================= VALIDATE SAFETY CONCERNS =================

  if (
    this.safetyConcern &&
    !this.safetyConcernDetails?.trim()
  ) {
    this.invalidate(
      "safetyConcernDetails",
      "Safety concern details are required"
    );
  }

  if (!this.safetyConcern) {
    this.safetyConcernDetails = "";
  }

  // ================= VALIDATE READINESS =================

  if (
    this.safetyConcern &&
    [
      "ready_for_mock_test",
      "ready_for_driving_test",
    ].includes(this.readinessRecommendation)
  ) {
    this.invalidate(
      "readinessRecommendation",
      "Learner cannot be marked ready while safety concerns exist"
    );
  }

  // ================= VALIDATE FEEDBACK ARRAYS =================

  for (const field of [
    "strengths",
    "improvementAreas",
  ]) {
    const values = this[field] || [];

    if (values.length > 20) {
      this.invalidate(
        field,
        "Maximum 20 entries are allowed"
      );
    }

    if (
      values.some(
        (value) =>
          typeof value !== "string" ||
          !value.trim()
      )
    ) {
      this.invalidate(
        field,
        "Empty feedback entries are not allowed"
      );
    }
  }

  // ================= VALIDATE LESSON DATE =================

  if (
    this.lessonDate &&
    this.lessonDate > new Date()
  ) {
    this.invalidate(
      "lessonDate",
      "Lesson date cannot be in the future"
    );
  }

  // ================= VALIDATE REVISION HISTORY =================

  if (
    this.revisionCount !==
    this.assessmentHistory.length
  ) {
    this.invalidate(
      "revisionCount",
      "Revision count must match assessment history"
    );
  }

  if (
    this.revisionCount > 0 &&
    (
      !this.lastUpdatedBy ||
      !this.lastUpdatedAt
    )
  ) {
    this.invalidate(
      "lastUpdatedBy",
      "Assessment revision details are required"
    );
  }
});

// ================= VIRTUALS =================

// Skills requiring additional practice

progressSchema.virtual("weakSkills")
  .get(function () {
    return (this.skills || []).filter(
      (assessment) => assessment.rating <= 2
    );
  });

// Skills with good performance

progressSchema.virtual("strongSkills")
  .get(function () {
    return (this.skills || []).filter(
      (assessment) => assessment.rating >= 4
    );
  });

// Number of assessed skills

progressSchema.virtual("totalAssessedSkills")
  .get(function () {
    return this.skills?.length || 0;
  });

// Average skill rating out of 5

progressSchema.virtual("averageRating")
  .get(function () {
    if (!this.skills?.length) {
      return 0;
    }

    const total = this.skills.reduce(
      (sum, assessment) =>
        sum + assessment.rating,
      0
    );

    return Number(
      (total / this.skills.length).toFixed(2)
    );
  });

// ================= INDEXES =================

progressSchema.index({
  learner: 1,
  lessonDate: -1,
});

progressSchema.index({
  enrollment: 1,
  lessonDate: -1,
});

progressSchema.index({
  instructor: 1,
  lessonDate: -1,
});

progressSchema.index({
  enrollment: 1,
  readinessRecommendation: 1,
});

progressSchema.index({
  safetyConcern: 1,
  lessonDate: -1,
});

// ================= EXPORT MODEL =================

const progressModel = mongoose.model(
  "Progress",
  progressSchema
);

export default progressModel;
