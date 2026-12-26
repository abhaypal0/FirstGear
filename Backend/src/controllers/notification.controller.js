
import asyncHandler from "../utils/asyncHandler.js";

import { fail } from "../utils/slot.utils.js";

import {
  getUserNotifications,
  getUnreadCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteUserNotification,
} from "../services/notification.service.js";

// ================= GET MY NOTIFICATIONS =================

export const getMyNotifications = asyncHandler(
  async (req, res) => {
    const {
      page = 1,
      limit = 20,
      unreadOnly = "false",
    } = req.query;

    if (!["true", "false"].includes(unreadOnly)) {
      fail(400, "Invalid unreadOnly value");
    }

    const result = await getUserNotifications({
      userId: req.user.id,
      page,
      limit,
      unreadOnly: unreadOnly === "true",
    });

    res.status(200).json({
      success: true,
      ...result,
    });
  }
);

// ================= GET UNREAD COUNT =================

export const getMyUnreadCount = asyncHandler(
  async (req, res) => {
    const unreadCount = await getUnreadCount(
      req.user.id
    );

    res.status(200).json({
      success: true,
      unreadCount,
    });
  }
);

// ================= MARK AS READ =================

export const readNotification = asyncHandler(
  async (req, res) => {
    const notification =
      await markNotificationAsRead({
        notificationId: req.params.id,
        userId: req.user.id,
      });

    res.status(200).json({
      success: true,
      message: "Notification marked as read",
      notification,
    });
  }
);

// ================= MARK ALL AS READ =================

export const readAllNotifications = asyncHandler(
  async (req, res) => {
    const modifiedCount =
      await markAllNotificationsAsRead(
        req.user.id
      );

    res.status(200).json({
      success: true,
      message: "All notifications marked as read",
      modifiedCount,
    });
  }
);

// ================= DELETE NOTIFICATION =================

export const deleteNotification = asyncHandler(
  async (req, res) => {
    await deleteUserNotification({
      notificationId: req.params.id,
      userId: req.user.id,
    });

    res.status(200).json({
      success: true,
      message: "Notification deleted successfully",
    });
  }
);
