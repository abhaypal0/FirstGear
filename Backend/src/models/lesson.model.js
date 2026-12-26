
import mongoose from "mongoose";

const lessonSchema = new mongoose.Schema(
  {
    // ================= REFERENCES =================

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

    // ================= LESSON TIMING =================

    startTime: {
      type: Date,
      required: true,
    },

    endTime: {
      type: Date,
      required: true,
    },

    durationMins: {
      type: Number,
      enum: [30, 45, 60],
      required: true,
    },

    vehicleType: {
      type: String,
      enum: ["car", "scooter"],
      required: true,
    },

    // ================= LEARNER PREFERENCES =================

    preferences: {
      instructorGender: {
        type: String,
        enum: ["any", "male", "female", "other"],
        default: "any",
      },

      homePickup: {
        type: Boolean,
        default: false,
      },

      pickupAddress: {
        type: String,
        trim: true,
        default: "",
      },
    },

    // ================= LESSON STATUS =================

    status: {
      type: String,
      enum: [
        "scheduled",
        "in_progress",
        "completed",
        "cancelled",
        "no_show",
      ],
      default: "scheduled",
    },

    // ================= CREDIT MANAGEMENT =================

    creditStatus: {
      type: String,
      enum: [
        "reserved",
        "consumed",
        "refunded",
        "forfeited",
      ],
      default: "reserved",
    },

    // ================= CANCELLATION =================

    cancellationReason: {
      type: String,
      trim: true,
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

    // ================= ACTUAL LESSON TIMING =================

    actualStartTime: {
      type: Date,
      default: null,
    },

    actualEndTime: {
      type: Date,
      default: null,
    },

    instructorRemarks: {
      type: String,
      trim: true,
      default: "",
    },

    // ================= RESCHEDULING =================

    rescheduleCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    lastRescheduledAt: {
      type: Date,
      default: null,
    },

    rescheduleHistory: [
      {
        previousStartTime: {
          type: Date,
          required: true,
        },

        previousEndTime: {
          type: Date,
          required: true,
        },

        previousInstructor: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Instructor",
          required: true,
        },

        previousVehicle: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Vehicle",
          required: true,
        },

        reason: {
          type: String,
          trim: true,
          required: true,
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
    ],

    // ================= DISRUPTION MANAGEMENT =================

    disruptionStatus: {
      type: String,
      enum: [
        "none",
        "pending",
        "awaiting_consent",
        "awaiting_reschedule",
      ],
      default: "none",
    },

    currentDisruption: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Disruption",
      default: null,
    },

    reassignmentCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // ================= BOOKING DETAILS =================

    bookedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
    optimisticConcurrency: true,
  }
);

// ================= VALIDATIONS =================

lessonSchema.pre("validate", function () {
  if (this.startTime && this.endTime) {
    if (this.endTime <= this.startTime) {
      this.invalidate(
        "endTime",
        "End time must be after start time"
      );
    }

    const duration =
      (this.endTime - this.startTime) / 60000;

    if (duration !== this.durationMins) {
      this.invalidate(
        "durationMins",
        "Invalid lesson duration"
      );
    }
  }

  // Home pickup requires pickup address

  if (
    this.preferences?.homePickup &&
    !this.preferences?.pickupAddress?.trim()
  ) {
    this.invalidate(
      "preferences.pickupAddress",
      "Pickup address is required"
    );
  }

  // Disruption status and reference must be consistent

  if (
    this.disruptionStatus !== "none" &&
    !this.currentDisruption
  ) {
    this.invalidate(
      "currentDisruption",
      "Active disruption reference is required"
    );
  }

  if (
    this.disruptionStatus === "none" &&
    this.currentDisruption
  ) {
    this.invalidate(
      "currentDisruption",
      "Resolved lesson cannot have an active disruption"
    );
  }
});

// ================= INDEXES =================

lessonSchema.index({
  learner: 1,
  startTime: 1,
});

lessonSchema.index({
  instructor: 1,
  startTime: 1,
});

lessonSchema.index({
  vehicle: 1,
  startTime: 1,
});

lessonSchema.index({
  enrollment: 1,
  status: 1,
});

// Find lessons requiring disruption recovery

lessonSchema.index({
  disruptionStatus: 1,
  startTime: 1,
});

// ================= MODEL =================

const lessonModel = mongoose.model(
  "Lesson",
  lessonSchema
);

export default lessonModel;
