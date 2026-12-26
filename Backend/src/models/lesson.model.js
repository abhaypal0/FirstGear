import mongoose from "mongoose";

const lessonSchema = new mongoose.Schema(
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

    status: {
      type: String,
      enum: ["scheduled", "in_progress", "completed", "cancelled", "no_show"],
      default: "scheduled",
    },

    creditStatus: {
      type: String,
      enum: ["reserved", "consumed", "refunded", "forfeited"],
      default: "reserved",
    },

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

    bookedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
    optimisticConcurrency: true,
  },
);

// ================= VALIDATION =================

lessonSchema.pre("validate", function () {
  if (this.startTime && this.endTime) {
    if (this.endTime <= this.startTime) {
      this.invalidate("endTime", "End time must be after start time");
    }

    const duration = (this.endTime - this.startTime) / 60000;

    if (duration !== this.durationMins) {
      this.invalidate("durationMins", "Invalid lesson duration");
    }
  }

  if (
    this.preferences?.homePickup &&
    !this.preferences?.pickupAddress?.trim()
  ) {
    this.invalidate("preferences.pickupAddress", "Pickup address is required");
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

const lessonModel = mongoose.model("Lesson", lessonSchema);

export default lessonModel;
