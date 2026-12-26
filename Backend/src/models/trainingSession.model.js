import mongoose from "mongoose";

// ================= CONSTANTS =================

export const TRAINING_SESSION_TYPES = ["simulator", "theory"];

export const TRAINING_SESSION_MODES = ["individual", "group"];

export const TRAINING_SESSION_STATUSES = [
  "scheduled",
  "in_progress",
  "completed",
  "cancelled",
];

export const TRAINING_CREDIT_STATUSES = [
  "not_applicable",
  "untracked",
  "reserved",
  "completed",
  "refunded",
  "forfeited",
];

export const BOOKING_STATUSES = ["booked", "cancelled"];

export const ATTENDANCE_STATUSES = ["pending", "present", "absent", "late"];

export const THEORY_TOPICS = [
  "traffic_rules",
  "road_signs",
  "road_markings",
  "vehicle_controls",
  "defensive_driving",
  "road_safety",
  "emergency_handling",
  "basic_vehicle_maintenance",
  "driving_etiquette",
  "licence_test_preparation",
  "first_aid",
  "other",
];

export const SIMULATOR_SCENARIOS = [
  "basic_controls",
  "gear_shifting",
  "city_driving",
  "highway_driving",
  "parking",
  "reverse_driving",
  "hill_start",
  "traffic_signals",
  "night_driving",
  "rain_driving",
  "emergency_braking",
  "hazard_perception",
  "lane_changing",
  "roundabout",
  "defensive_driving",
  "licence_test_practice",
];

// ================= FIELD HELPERS =================

const scoreField = () => ({
  type: Number,
  min: 0,
  max: 100,
  default: null,
});

const countField = () => ({
  type: Number,
  min: 0,
  default: 0,
  validate: {
    validator: Number.isSafeInteger,
    message: "Count must be a non-negative integer",
  },
});

// ================= SIMULATOR ASSESSMENT =================

const simulatorAssessmentSchema = new mongoose.Schema(
  {
    vehicleControlScore: scoreField(),

    steeringScore: scoreField(),

    brakingScore: scoreField(),

    accelerationScore: scoreField(),

    gearShiftingScore: scoreField(),

    parkingScore: scoreField(),

    trafficRulesScore: scoreField(),

    hazardPerceptionScore: scoreField(),

    reactionTimeMs: {
      type: Number,
      min: 0,
      default: null,
    },

    collisionCount: countField(),

    trafficViolationCount: countField(),

    engineStallCount: countField(),

    overallScore: scoreField(),

    result: {
      type: String,
      enum: ["pending", "passed", "failed", "needs_practice"],
      default: "pending",
    },

    strengths: [
      {
        type: String,
        trim: true,
        maxlength: 300,
      },
    ],

    improvementAreas: [
      {
        type: String,
        trim: true,
        maxlength: 300,
      },
    ],

    remarks: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    assessedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    assessedAt: {
      type: Date,
      default: null,
    },
  },
  {
    _id: false,
  },
);

// ================= THEORY ASSESSMENT =================

const theoryAssessmentSchema = new mongoose.Schema(
  {
    totalMarks: {
      type: Number,
      min: 1,
      default: null,
    },

    obtainedMarks: {
      type: Number,
      min: 0,
      default: null,
    },

    passingPercentage: {
      type: Number,
      min: 1,
      max: 100,
      default: 60,
    },

    percentage: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },

    result: {
      type: String,
      enum: ["pending", "passed", "failed"],
      default: "pending",
    },

    remarks: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    assessedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    assessedAt: {
      type: Date,
      default: null,
    },
  },
  {
    _id: false,
  },
);

// ================= LEARNER BOOKING SCHEMA =================

const participantSchema = new mongoose.Schema(
  {
    learner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    enrollment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Enrollment",
      required: true,
    },

    bookingStatus: {
      type: String,
      enum: BOOKING_STATUSES,
      default: "booked",
    },

    bookedAt: {
      type: Date,
      default: Date.now,
    },

    bookedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // ================= SIMULATOR CREDIT TRACKING =================

    creditStatus: {
      type: String,
      enum: TRAINING_CREDIT_STATUSES,
      default: "untracked",
      required: true,
    },

    creditUpdatedAt: {
      type: Date,
      default: null,
    },

    creditUpdatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // ================= ATTENDANCE =================

    attendanceStatus: {
      type: String,
      enum: ATTENDANCE_STATUSES,
      default: "pending",
    },

    checkInAt: {
      type: Date,
      default: null,
    },

    checkOutAt: {
      type: Date,
      default: null,
    },

    attendanceMarkedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    attendanceMarkedAt: {
      type: Date,
      default: null,
    },

    attendanceRemarks: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    // ================= ASSESSMENTS =================

    simulatorAssessment: {
      type: simulatorAssessmentSchema,
      default: null,
    },

    theoryAssessment: {
      type: theoryAssessmentSchema,
      default: null,
    },

    // ================= BOOKING CANCELLATION =================

    cancelledAt: {
      type: Date,
      default: null,
    },

    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

// ================= RESCHEDULE HISTORY =================

const rescheduleHistorySchema = new mongoose.Schema(
  {
    previousStartTime: {
      type: Date,
      required: true,
    },

    previousEndTime: {
      type: Date,
      required: true,
    },

    newStartTime: {
      type: Date,
      required: true,
    },

    newEndTime: {
      type: Date,
      required: true,
    },

    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    rescheduledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    rescheduledAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: false,
  },
);

// ================= STATUS HISTORY =================

const statusHistorySchema = new mongoose.Schema(
  {
    previousStatus: {
      type: String,
      enum: TRAINING_SESSION_STATUSES,
      default: null,
    },

    newStatus: {
      type: String,
      enum: TRAINING_SESSION_STATUSES,
      required: true,
    },

    reason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: false,
  },
);

// ================= TRAINING SESSION SCHEMA =================

const trainingSessionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    sessionType: {
      type: String,
      enum: TRAINING_SESSION_TYPES,
      required: true,
      immutable: true,
    },

    sessionMode: {
      type: String,
      enum: TRAINING_SESSION_MODES,
      default: "individual",
    },

    vehicleType: {
      type: String,
      enum: ["car", "scooter", "both"],
      required: true,
    },

    // ================= RESOURCE ASSIGNMENT =================

    simulator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Simulator",
      default: null,
    },

    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Instructor",
      required: true,
    },

    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      default: null,
    },

    location: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    roomNumber: {
      type: String,
      trim: true,
      maxlength: 50,
      default: "",
    },

    // ================= TRAINING CONTENT =================

    simulatorScenarios: [
      {
        type: String,
        enum: SIMULATOR_SCENARIOS,
      },
    ],

    theoryTopics: [
      {
        type: String,
        enum: THEORY_TOPICS,
      },
    ],

    learningObjectives: [
      {
        type: String,
        trim: true,
        maxlength: 500,
      },
    ],

    difficultyLevel: {
      type: String,
      enum: ["beginner", "intermediate", "advanced"],
      default: "beginner",
    },

    // ================= SCHEDULING =================

    startTime: {
      type: Date,
      required: true,
    },

    endTime: {
      type: Date,
      required: true,
    },

    durationMinutes: {
      type: Number,
      min: 15,
      max: 180,
      required: true,
      validate: Number.isInteger,
    },

    bufferMinutes: {
      type: Number,
      min: 0,
      max: 60,
      default: 0,
      validate: Number.isInteger,
    },

    bookingDeadline: {
      type: Date,
      default: null,
    },

    // ================= CAPACITY =================

    capacity: {
      type: Number,
      min: 1,
      max: 100,
      default: 1,
      validate: Number.isInteger,
    },

    allowLearnerBooking: {
      type: Boolean,
      default: true,
    },

    participants: {
      type: [participantSchema],
      default: [],
    },

    // ================= SESSION STATUS =================

    status: {
      type: String,
      enum: TRAINING_SESSION_STATUSES,
      default: "scheduled",
    },

    actualStartTime: {
      type: Date,
      default: null,
    },

    actualEndTime: {
      type: Date,
      default: null,
    },

    startedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    completedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // ================= SESSION CANCELLATION =================

    cancellation: {
      reason: {
        type: String,
        trim: true,
        maxlength: 500,
        default: "",
      },

      cancelledBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },

      cancelledAt: {
        type: Date,
        default: null,
      },
    },

    // ================= HISTORY =================

    rescheduleHistory: {
      type: [rescheduleHistorySchema],
      default: [],
    },

    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },

    // ================= AUDIT INFORMATION =================

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    lastUpdatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    instructorRemarks: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    remarks: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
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
  },
);

// ================= SCHEMA VALIDATION =================

trainingSessionSchema.pre("validate", function () {
  // Validate scheduled timings

  if (this.startTime && this.endTime) {
    if (this.endTime <= this.startTime) {
      this.invalidate("endTime", "End time must be after start time");
    } else {
      this.durationMinutes =
        (this.endTime.getTime() - this.startTime.getTime()) / 60000;
    }
  }

  // Validate booking deadline

  if (
    this.bookingDeadline &&
    this.startTime &&
    this.bookingDeadline > this.startTime
  ) {
    this.invalidate(
      "bookingDeadline",
      "Booking deadline cannot be after session start",
    );
  }

  // Remove duplicate topics and scenarios

  this.simulatorScenarios = [...new Set(this.simulatorScenarios)];

  this.theoryTopics = [...new Set(this.theoryTopics)];

  // Simulator session validation

  if (this.sessionType === "simulator") {
    if (!this.simulator) {
      this.invalidate(
        "simulator",
        "Simulator is required for simulator sessions",
      );
    }

    if (this.simulatorScenarios.length === 0) {
      this.invalidate(
        "simulatorScenarios",
        "At least one simulator scenario is required",
      );
    }

    if (this.theoryTopics.length > 0) {
      this.invalidate(
        "theoryTopics",
        "Theory topics are not allowed in simulator sessions",
      );
    }
  }

  // Theory session validation

  if (this.sessionType === "theory") {
    if (this.simulator) {
      this.invalidate("simulator", "Theory sessions cannot have a simulator");
    }

    if (this.theoryTopics.length === 0) {
      this.invalidate("theoryTopics", "At least one theory topic is required");
    }

    if (this.simulatorScenarios.length > 0) {
      this.invalidate(
        "simulatorScenarios",
        "Simulator scenarios are not allowed in theory sessions",
      );
    }

    if (!this.roomNumber?.trim()) {
      this.invalidate(
        "roomNumber",
        "Classroom number is required for theory sessions",
      );
    }
  }

  // Validate individual session capacity

  if (this.sessionMode === "individual" && this.capacity !== 1) {
    this.invalidate(
      "capacity",
      "Individual sessions must have capacity of one",
    );
  }

  // Validate group session capacity

  if (this.sessionMode === "group" && this.capacity < 2) {
    this.invalidate(
      "capacity",
      "Group sessions require capacity of at least two",
    );
  }

  // Validate active bookings

  const activeParticipants = this.participants.filter(
    (participant) => participant.bookingStatus === "booked",
  );

  if (activeParticipants.length > this.capacity) {
    this.invalidate("participants", "Session capacity exceeded");
  }

  const learnerIds = activeParticipants.map((participant) =>
    String(participant.learner),
  );

  if (new Set(learnerIds).size !== learnerIds.length) {
    this.invalidate("participants", "Duplicate learner booking is not allowed");
  }

  // Validate individual participant records

  for (const participant of this.participants) {
    // Credit state validation. Legacy simulator bookings remain untracked
    // until their enrollment balances have been reconciled.
    if (this.sessionType === "theory") {
      if (participant.creditStatus === "untracked") {
        participant.creditStatus = "not_applicable";
      }
      if (participant.creditStatus !== "not_applicable") {
        this.invalidate(
          "participants",
          "Theory bookings cannot use simulator credits",
        );
      }
    } else if (this.sessionType === "simulator") {
      const credit = participant.creditStatus;
      const cancelled =
        participant.bookingStatus === "cancelled" ||
        this.status === "cancelled";
      if (credit === "not_applicable") {
        this.invalidate(
          "participants",
          "Simulator booking requires credit tracking",
        );
      }
      if (
        ["reserved", "completed", "refunded", "forfeited"].includes(credit) &&
        (!participant.creditUpdatedAt || !participant.creditUpdatedBy)
      ) {
        this.invalidate(
          "participants",
          "Tracked credits require audit details",
        );
      }
      if (credit === "reserved" && (cancelled || this.status === "completed")) {
        this.invalidate(
          "participants",
          "Closed booking cannot retain a reserved credit",
        );
      }
      if (
        credit === "completed" &&
        (cancelled ||
          this.status !== "completed" ||
          !["present", "late"].includes(participant.attendanceStatus))
      ) {
        this.invalidate(
          "participants",
          "Completed credit requires completed training and attendance",
        );
      }
      if (
        ["refunded", "forfeited"].includes(credit) &&
        !cancelled &&
        !(
          this.status === "completed" &&
          participant.attendanceStatus === "absent"
        )
      ) {
        this.invalidate(
          "participants",
          "Credit settlement requires cancellation or completed absence",
        );
      }
    }

    // Booking cancellation

    if (participant.bookingStatus === "cancelled") {
      if (
        !participant.cancelledAt ||
        !participant.cancelledBy ||
        !participant.cancellationReason?.trim()
      ) {
        this.invalidate(
          "participants",
          "Cancelled booking requires cancellation details",
        );
      }

      if (
        participant.attendanceStatus !== "pending" ||
        participant.simulatorAssessment ||
        participant.theoryAssessment
      ) {
        this.invalidate(
          "participants",
          "Cancelled bookings cannot have attendance or assessments",
        );
      }
    }

    // Attendance audit information

    if (
      participant.attendanceStatus !== "pending" &&
      (!participant.attendanceMarkedBy || !participant.attendanceMarkedAt)
    ) {
      this.invalidate("participants", "Attendance requires marking details");
    }

    // Check-in and check-out validation

    if (participant.checkOutAt && !participant.checkInAt) {
      this.invalidate("participants", "Check-out requires a check-in");
    }

    if (
      participant.checkInAt &&
      participant.checkOutAt &&
      participant.checkOutAt < participant.checkInAt
    ) {
      this.invalidate("participants", "Check-out cannot precede check-in");
    }

    // Assessments require attendance

    if (
      (participant.simulatorAssessment || participant.theoryAssessment) &&
      !["present", "late"].includes(participant.attendanceStatus)
    ) {
      this.invalidate("participants", "Only attended learners can be assessed");
    }

    // Validate simulator assessment

    const simulatorResult = participant.simulatorAssessment;

    if (simulatorResult) {
      if (this.sessionType !== "simulator") {
        this.invalidate(
          "participants",
          "Simulator assessment requires a simulator session",
        );
      }

      const scoreFields = [
        "vehicleControlScore",
        "steeringScore",
        "brakingScore",
        "accelerationScore",
        "gearShiftingScore",
        "parkingScore",
        "trafficRulesScore",
        "hazardPerceptionScore",
      ];

      const scores = scoreFields
        .map((field) => simulatorResult[field])
        .filter((score) => Number.isFinite(score));

      simulatorResult.overallScore =
        scores.length > 0
          ? Number(
              (
                scores.reduce((total, score) => total + score, 0) /
                scores.length
              ).toFixed(2),
            )
          : null;

      if (
        simulatorResult.result !== "pending" &&
        (simulatorResult.overallScore === null ||
          !simulatorResult.assessedBy ||
          !simulatorResult.assessedAt)
      ) {
        this.invalidate(
          "participants",
          "Final simulator assessment requires scores and assessor details",
        );
      }
    }

    // Validate theory assessment

    const theoryResult = participant.theoryAssessment;

    if (theoryResult) {
      if (this.sessionType !== "theory") {
        this.invalidate(
          "participants",
          "Theory assessment requires a theory session",
        );
      }

      const hasTotal =
        theoryResult.totalMarks !== null &&
        theoryResult.totalMarks !== undefined;

      const hasObtained =
        theoryResult.obtainedMarks !== null &&
        theoryResult.obtainedMarks !== undefined;

      if (hasTotal !== hasObtained) {
        this.invalidate(
          "participants",
          "Both total and obtained marks are required",
        );
      }

      if (hasTotal && hasObtained) {
        if (
          theoryResult.totalMarks <= 0 ||
          theoryResult.obtainedMarks < 0 ||
          theoryResult.obtainedMarks > theoryResult.totalMarks
        ) {
          this.invalidate("participants", "Invalid theory assessment marks");
        } else {
          const rawPercentage =
            (theoryResult.obtainedMarks / theoryResult.totalMarks) * 100;

          theoryResult.percentage = Number(rawPercentage.toFixed(2));

          theoryResult.result =
            rawPercentage >= theoryResult.passingPercentage
              ? "passed"
              : "failed";

          if (!theoryResult.assessedBy || !theoryResult.assessedAt) {
            this.invalidate(
              "participants",
              "Theory assessment requires assessor details",
            );
          }
        }
      } else {
        theoryResult.percentage = null;
        theoryResult.result = "pending";
      }
    }
  }

  // Validate actual session timings

  if (
    this.actualEndTime &&
    (!this.actualStartTime || this.actualEndTime < this.actualStartTime)
  ) {
    this.invalidate("actualEndTime", "Invalid actual session end time");
  }

  // In-progress session validation

  if (this.status === "in_progress") {
    if (!this.actualStartTime || !this.startedBy) {
      this.invalidate("status", "Started session requires start details");
    }
  }

  // Completed session validation

  if (this.status === "completed") {
    if (
      !this.actualStartTime ||
      !this.actualEndTime ||
      !this.startedBy ||
      !this.completedBy
    ) {
      this.invalidate(
        "status",
        "Completed session requires completion details",
      );
    }

    const pendingAttendance = activeParticipants.some(
      (participant) => participant.attendanceStatus === "pending",
    );

    if (pendingAttendance) {
      this.invalidate(
        "participants",
        "All active participants require attendance before completion",
      );
    }
  }

  // Cancelled session validation

  if (this.status === "cancelled") {
    if (
      !this.cancellation.reason?.trim() ||
      !this.cancellation.cancelledBy ||
      !this.cancellation.cancelledAt
    ) {
      this.invalidate(
        "cancellation",
        "Cancelled session requires cancellation details",
      );
    }
  }
});

// ================= VIRTUAL FIELDS =================

// Total active bookings

trainingSessionSchema.virtual("bookedCount").get(function () {
  return this.participants.filter(
    (participant) => participant.bookingStatus === "booked",
  ).length;
});

// Remaining seats

trainingSessionSchema.virtual("availableSeats").get(function () {
  if (
    this.status !== "scheduled" ||
    !this.startTime ||
    this.startTime <= new Date() ||
    (this.bookingDeadline && this.bookingDeadline <= new Date())
  ) {
    return 0;
  }

  return Math.max(0, this.capacity - this.bookedCount);
});

// Session capacity status

trainingSessionSchema.virtual("isFull").get(function () {
  return this.bookedCount >= this.capacity;
});

// Learner self-booking availability

trainingSessionSchema.virtual("isBookingOpen").get(function () {
  return this.allowLearnerBooking && this.availableSeats > 0;
});

// Actual training duration

trainingSessionSchema.virtual("actualDurationMinutes").get(function () {
  if (!this.actualStartTime || !this.actualEndTime) {
    return null;
  }

  return Math.round(
    (this.actualEndTime.getTime() - this.actualStartTime.getTime()) / 60000,
  );
});

// Attendance summary

trainingSessionSchema.virtual("attendanceSummary").get(function () {
  const activeParticipants = this.participants.filter(
    (participant) => participant.bookingStatus === "booked",
  );

  const summary = {
    total: activeParticipants.length,
    present: 0,
    absent: 0,
    late: 0,
    pending: 0,
    attendancePercentage: 0,
  };

  for (const participant of activeParticipants) {
    summary[participant.attendanceStatus]++;
  }

  if (summary.total > 0) {
    summary.attendancePercentage = Number(
      (((summary.present + summary.late) / summary.total) * 100).toFixed(2),
    );
  }

  return summary;
});

// Assessment summary

trainingSessionSchema.virtual("assessmentSummary").get(function () {
  const summary = {
    assessed: 0,
    passed: 0,
    failed: 0,
    needsPractice: 0,
    pending: 0,
    averageScore: null,
  };

  const scores = [];

  for (const participant of this.participants) {
    if (
      participant.bookingStatus !== "booked" ||
      !["present", "late"].includes(participant.attendanceStatus)
    ) {
      continue;
    }

    const assessment =
      this.sessionType === "simulator"
        ? participant.simulatorAssessment
        : participant.theoryAssessment;

    if (!assessment || assessment.result === "pending") {
      summary.pending++;
      continue;
    }

    summary.assessed++;

    if (assessment.result === "passed") {
      summary.passed++;
    }

    if (assessment.result === "failed") {
      summary.failed++;
    }

    if (assessment.result === "needs_practice") {
      summary.needsPractice++;
    }

    const score =
      this.sessionType === "simulator"
        ? assessment.overallScore
        : assessment.percentage;

    if (Number.isFinite(score)) {
      scores.push(score);
    }
  }

  if (scores.length > 0) {
    summary.averageScore = Number(
      (
        scores.reduce((total, score) => total + score, 0) / scores.length
      ).toFixed(2),
    );
  }

  return summary;
});

// Reschedule count

trainingSessionSchema.virtual("rescheduleCount").get(function () {
  return this.rescheduleHistory.length;
});

// Simulator availability end time with buffer

trainingSessionSchema.virtual("resourceReleaseTime").get(function () {
  if (!this.endTime) {
    return null;
  }

  return new Date(this.endTime.getTime() + this.bufferMinutes * 60000);
});

// ================= DATABASE INDEXES =================

// Session listing and filtering

trainingSessionSchema.index({
  sessionType: 1,
  status: 1,
  startTime: 1,
});

// Simulator scheduling

trainingSessionSchema.index({
  simulator: 1,
  status: 1,
  startTime: 1,
  endTime: 1,
});

// Instructor scheduling

trainingSessionSchema.index({
  instructor: 1,
  status: 1,
  startTime: 1,
  endTime: 1,
});

// Classroom scheduling

trainingSessionSchema.index({
  location: 1,
  roomNumber: 1,
  status: 1,
  startTime: 1,
  endTime: 1,
});

// Learner session history

trainingSessionSchema.index({
  "participants.learner": 1,
  startTime: -1,
});

// Enrollment training history

trainingSessionSchema.index({
  "participants.enrollment": 1,
  startTime: -1,
});

// Course-based session listing

trainingSessionSchema.index({
  course: 1,
  status: 1,
  startTime: 1,
});

// Upcoming sessions

trainingSessionSchema.index({
  status: 1,
  startTime: 1,
});

// ================= CREATE MODEL =================

const trainingSessionModel = mongoose.model(
  "TrainingSession",
  trainingSessionSchema,
);

export default trainingSessionModel;
