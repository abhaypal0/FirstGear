
import mongoose from "mongoose";

const leadSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
      match: /^[6-9]\d{9}$/,
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },

    address: {
      type: String,
      trim: true,
      default: "",
    },

    source: {
      type: String,
      enum: [
        "walk_in",
        "whatsapp",
        "phone_call",
        "website",
        "referral",
        "other",
      ],
      required: true,
    },

    interestedCourse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      default: null,
    },

    status: {
      type: String,
      enum: [
        "new",
        "contacted",
        "trial_scheduled",
        "interested",
        "converted",
        "lost",
      ],
      default: "new",
    },

    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },

    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    nextFollowUp: {
      type: Date,
      default: null,
    },

    lastContactedAt: {
      type: Date,
      default: null,
    },

    trialDate: {
      type: Date,
      default: null,
    },

    notes: [
      {
        message: {
          type: String,
          required: true,
          trim: true,
          maxlength: 2000,
        },

        addedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },

        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    lostReason: {
      type: String,
      trim: true,
      default: "",
    },

    convertedLearner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    convertedEnrollment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Enrollment",
      default: null,
    },

    convertedAt: {
      type: Date,
      default: null,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// ================= INDEXES =================

leadSchema.index({ phone: 1 });

leadSchema.index({ status: 1, nextFollowUp: 1 });

leadSchema.index({ assignedTo: 1, status: 1 });

leadSchema.index({ createdAt: -1 });

const leadModel = mongoose.model("Lead", leadSchema);

export default leadModel;
