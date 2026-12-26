
import mongoose from "mongoose";

const disruptionSchema = new mongoose.Schema(
  {
    // ================= DISRUPTION TYPE =================

    type: {
      type: String,
      enum: [
        "vehicle_breakdown",
        "instructor_sickness",
      ],
      required: true,
    },

    // ================= AFFECTED LESSON =================

    lesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lesson",
      required: true,
    },

    learner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // ================= ORIGINAL BOOKING =================

    originalInstructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Instructor",
      required: true,
    },

    originalVehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      required: true,
    },

    originalStartTime: {
      type: Date,
      required: true,
    },

    originalEndTime: {
      type: Date,
      required: true,
    },

    // ================= DISRUPTION DETAILS =================

    reason: {
      type: String,
      required: true,
      trim: true,
    },

    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    reportedAt: {
      type: Date,
      default: Date.now,
    },

    // ================= RECOVERY TIER =================

    recoveryTier: {
      type: Number,
      enum: [1, 2, 3],
      default: null,
    },

    // ================= PROPOSED REPLACEMENT =================

    proposedInstructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Instructor",
      default: null,
    },

    proposedVehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      default: null,
    },

    preferenceConflict: {
      type: String,
      trim: true,
      default: "",
    },

    // ================= LEARNER CONSENT =================

    learnerConsent: {
      type: String,
      enum: [
        "not_required",
        "pending",
        "accepted",
        "rejected",
      ],
      default: "not_required",
    },

    consentAt: {
      type: Date,
      default: null,
    },

    // ================= RECOVERY STATUS =================

    status: {
      type: String,
      enum: [
        "pending",
        "awaiting_consent",
        "awaiting_reschedule",
        "resolved",
        "cancelled",
      ],
      default: "pending",
    },

    isOpen: {
      type: Boolean,
      default: true,
    },

    resolvedAt: {
      type: Date,
      default: null,
    },

    resolutionNote: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
    optimisticConcurrency: true,
  }
);

// ================= INDEXES =================

disruptionSchema.index({
  learner: 1,
  status: 1,
});

disruptionSchema.index({
  type: 1,
  status: 1,
});

// Prevent multiple open disruptions for the same lesson

disruptionSchema.index(
  { lesson: 1 },
  {
    unique: true,
    partialFilterExpression: {
      isOpen: true,
    },
  }
);

const disruptionModel = mongoose.model(
  "Disruption",
  disruptionSchema
);

export default disruptionModel;
