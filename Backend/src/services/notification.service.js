
import mongoose from "mongoose";

import notificationModel from "../models/notification.model.js";
import { fail } from "../utils/slot.utils.js";

// ================= FORMAT LESSON TIME =================

export const formatLessonTime = (date) => {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
};

// ================= CREATE NOTIFICATION =================

export const createNotification = async ({
  recipient,
  type,
  title,
  message,
  lesson = null,
  disruption = null,
  priority = "normal",
  deduplicationKey,
  session = null,
}) => {
  if (!mongoose.isObjectIdOrHexString(recipient)) {
    fail(400, "Invalid notification recipient");
  }

  if (
    typeof deduplicationKey !== "string" ||
    !deduplicationKey.trim()
  ) {
    fail(400, "Notification key is required");
  }

  const filter = {
    recipient,
    deduplicationKey,
  };

  try {
    return await notificationModel.findOneAndUpdate(
      filter,
      {
        $setOnInsert: {
          recipient,
          type,
          title,
          message,
          lesson,
          disruption,
          priority,
          deduplicationKey,
          isRead: false,
          readAt: null,
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
        setDefaultsOnInsert: true,
        session,
      }
    );
  } catch (error) {
    if (error.code === 11000 && !session) {
      return await notificationModel.findOne(filter);
    }

    throw error;
  }
};

// ================= LESSON EVENT NOTIFICATIONS =================

export const notifyLessonEvent = async ({
  lesson,
  type,
  session = null,
}) => {
  const lessonTime = formatLessonTime(
    lesson.startTime
  );

  const templates = {
    lesson_booked: {
      title: "Lesson booked successfully",
      message:
        `Your driving lesson is scheduled for ${lessonTime}.`,
    },

    lesson_reminder: {
      title: "Upcoming driving lesson",
      message:
        `Reminder: Your driving lesson is scheduled for ${lessonTime}.`,
    },

    lesson_rescheduled: {
      title: "Lesson rescheduled",
      message:
        `Your driving lesson has been rescheduled to ${lessonTime}.`,
    },

    lesson_cancelled: {
      title: "Lesson cancelled",
      message:
        lesson.creditStatus === "refunded"
          ? `Your lesson scheduled for ${lessonTime} has been cancelled. One lesson credit has been refunded.`
          : `Your lesson scheduled for ${lessonTime} has been cancelled.`,
    },

    lesson_completed: {
      title: "Lesson completed",
      message:
        "Your driving lesson has been completed successfully.",
    },

    lesson_reassigned: {
      title: "Lesson assignment updated",
      message:
        `Your instructor or vehicle assignment has changed. Your lesson is scheduled for ${lessonTime}.`,
    },
  };

  const template = templates[type];

  if (!template) {
    fail(400, "Invalid lesson notification type");
  }

  const scheduleVersion =
    lesson.rescheduleCount || 0;

  const reassignmentVersion =
    lesson.reassignmentCount || 0;

  const startTime =
    new Date(lesson.startTime).getTime();

  const deduplicationKey =
    `${type}:${lesson._id}:${startTime}:` +
    `${scheduleVersion}:${reassignmentVersion}`;

  return await createNotification({
    recipient: lesson.learner,
    type,
    title: template.title,
    message: template.message,
    lesson: lesson._id,
    priority:
      ["lesson_cancelled", "lesson_reassigned"]
        .includes(type)
        ? "high"
        : "normal",
    deduplicationKey,
    session,
  });
};

// ================= DISRUPTION NOTIFICATIONS =================

export const notifyDisruptionEvent = async ({
  disruption,
  lesson,
  session = null,
}) => {
  let type;
  let title;
  let message;

  switch (disruption.status) {
    case "awaiting_consent":
      type = "disruption_consent";
      title = "Replacement approval required";

      message =
        "An alternative assignment is available for your driving lesson. " +
        disruption.preferenceConflict +
        ". Please accept or reject the replacement.";

      break;

    case "awaiting_reschedule":
      type = "disruption_reschedule";
      title = "Please reschedule your lesson";

      message =
        "Your driving lesson has been affected by a school-side disruption. " +
        "Choose an alternative timing without losing your lesson credit.";

      break;

    case "resolved":
      type =
        disruption.recoveryTier === 3
          ? "lesson_rescheduled"
          : "lesson_reassigned";

      title = "Your lesson has been recovered";

      message =
        `Your driving lesson is scheduled for ` +
        `${formatLessonTime(lesson.startTime)}. ` +
        "No additional lesson credit has been deducted.";

      break;

    case "cancelled":
      type = "credit_refunded";
      title = "Lesson credit refunded";

      message =
        "Your disrupted lesson has been cancelled. " +
        "One lesson credit has been refunded.";

      break;

    default:
      return null;
  }

  const deduplicationKey =
    `${type}:${disruption._id}:` +
    `${disruption.status}:` +
    `${disruption.proposedInstructor || "none"}:` +
    `${disruption.proposedVehicle || "none"}`;

  return await createNotification({
    recipient: disruption.learner,
    type,
    title,
    message,
    lesson: lesson._id,
    disruption: disruption._id,
    priority: "high",
    deduplicationKey,
    session,
  });
};

// ================= GET MY NOTIFICATIONS =================

export const getUserNotifications = async ({
  userId,
  page = 1,
  limit = 20,
  unreadOnly = false,
}) => {
  page = Number(page);
  limit = Number(limit);

  if (!Number.isInteger(page) || page < 1) {
    fail(400, "Invalid page number");
  }

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    fail(400, "Limit must be between 1 and 100");
  }

  const filter = {
    recipient: userId,
  };

  if (unreadOnly) {
    filter.isRead = false;
  }

  const skip = (page - 1) * limit;

  const [notifications, total, unreadCount] =
    await Promise.all([
      notificationModel
        .find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      notificationModel.countDocuments(filter),

      notificationModel.countDocuments({
        recipient: userId,
        isRead: false,
      }),
    ]);

  return {
    notifications,
    unreadCount,

    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// ================= UNREAD COUNT =================

export const getUnreadCount = async (userId) => {
  return await notificationModel.countDocuments({
    recipient: userId,
    isRead: false,
  });
};

// ================= MARK ONE AS READ =================

export const markNotificationAsRead = async ({
  notificationId,
  userId,
}) => {
  if (
    !mongoose.isObjectIdOrHexString(notificationId)
  ) {
    fail(400, "Invalid notification ID");
  }

  const notification =
    await notificationModel.findOneAndUpdate(
      {
        _id: notificationId,
        recipient: userId,
        isRead: false,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      },
      {
        new: true,
      }
    );

  if (notification) {
    return notification;
  }

  const existing = await notificationModel.findOne({
    _id: notificationId,
    recipient: userId,
  });

  if (!existing) {
    fail(404, "Notification not found");
  }

  return existing;
};

// ================= MARK ALL AS READ =================

export const markAllNotificationsAsRead = async (
  userId
) => {
  const result = await notificationModel.updateMany(
    {
      recipient: userId,
      isRead: false,
    },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
      },
    }
  );

  return result.modifiedCount;
};

// ================= DELETE NOTIFICATION =================

export const deleteUserNotification = async ({
  notificationId,
  userId,
}) => {
  if (
    !mongoose.isObjectIdOrHexString(notificationId)
  ) {
    fail(400, "Invalid notification ID");
  }

  const notification =
    await notificationModel.findOneAndDelete({
      _id: notificationId,
      recipient: userId,
    });

  if (!notification) {
    fail(404, "Notification not found");
  }

  return notification;
};
