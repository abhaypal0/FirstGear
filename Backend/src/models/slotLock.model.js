import mongoose from "mongoose";

// ================= CONSTANTS =================

export const LOCK_RESOURCE_TYPES = [
  "learner",
  "instructor",
  "vehicle",
  "simulator",
  "classroom",
];

// ================= SLOT LOCK SCHEMA =================

const slotLockSchema = new mongoose.Schema(
  {
    resourceType: {
      type: String,
      enum: LOCK_RESOURCE_TYPES,
      required: true,
    },

    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    slotStart: {
      type: Date,
      required: true,
    },

    // ================= PRACTICAL LESSON =================

    lesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lesson",
      default: null,

      required: function () {
        return !this.trainingSession;
      },
    },

    // ================= TRAINING SESSION =================

    trainingSession: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TrainingSession",
      default: null,

      required: function () {
        return !this.lesson;
      },
    },
  },
  {
    timestamps: true,
  },
);

// ================= VALIDATION =================

slotLockSchema.pre("validate", function () {
  // Exactly one booking reference is required

  if (!this.lesson && !this.trainingSession) {
    this.invalidate(
      "lesson",
      "Lesson or training session reference is required",
    );
  }

  // A lock cannot belong to both booking types

  if (this.lesson && this.trainingSession) {
    this.invalidate(
      "trainingSession",
      "A slot lock cannot belong to both a lesson and a training session",
    );
  }

  // Practical lesson resources

  if (
    this.lesson &&
    !["learner", "instructor", "vehicle"].includes(this.resourceType)
  ) {
    this.invalidate(
      "resourceType",
      "Invalid resource type for practical lesson",
    );
  }

  // Simulator and theory session resources

  if (
    this.trainingSession &&
    !["learner", "instructor", "simulator", "classroom"].includes(
      this.resourceType,
    )
  ) {
    this.invalidate(
      "resourceType",
      "Invalid resource type for training session",
    );
  }
});

// ================= UNIQUE INDEX =================

slotLockSchema.index(
  {
    resourceType: 1,
    resourceId: 1,
    slotStart: 1,
  },
  {
    unique: true,
  },
);

// ================= PRACTICAL LESSON INDEX =================

slotLockSchema.index({
  lesson: 1,
});

// ================= TRAINING SESSION INDEX =================

slotLockSchema.index({
  trainingSession: 1,
});

// ================= MODEL =================

const slotLockModel = mongoose.model("SlotLock", slotLockSchema);

export default slotLockModel;
