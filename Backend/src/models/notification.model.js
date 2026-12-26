
import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    type: {
      type: String,
      enum: [
        "lesson_booked",
        "lesson_reminder",
        "lesson_rescheduled",
        "lesson_cancelled",
        "lesson_completed",
        "lesson_reassigned",
        "disruption_consent",
        "disruption_reschedule",
        "credit_refunded",
        "general",
      ],
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },

    lesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lesson",
      default: null,
    },

    disruption: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Disruption",
      default: null,
    },

    priority: {
      type: String,
      enum: ["normal", "high"],
      default: "normal",
    },

    isRead: {
      type: Boolean,
      default: false,
    },

    readAt: {
      type: Date,
      default: null,
    },

    deduplicationKey: {
      type: String,
      required: true,
      immutable: true,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({
  recipient: 1,
  createdAt: -1,
});

notificationSchema.index({
  recipient: 1,
  isRead: 1,
});

notificationSchema.index(
  {
    recipient: 1,
    deduplicationKey: 1,
  },
  {
    unique: true,
  }
);

const notificationModel = mongoose.model(
  "Notification",
  notificationSchema
);

export default notificationModel;
