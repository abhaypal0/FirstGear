import express from "express";

import {
  authUser,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

import {
  getMyNotifications,
  getMyUnreadCount,
  readNotification,
  readAllNotifications,
  deleteNotification,
} from "../controllers/notification.controller.js";

const router = express.Router();

router.use(authUser);

router.use(
  authorizeRoles(
    "owner",
    "admin",
    "instructor",
    "learner",
    "parent"
  )
);

// ================= GET NOTIFICATIONS =================

router.get(
  "/",
  getMyNotifications
);

// ================= UNREAD COUNT =================

router.get(
  "/unread-count",
  getMyUnreadCount
);

// ================= READ ALL =================

router.patch(
  "/read-all",
  readAllNotifications
);

// ================= READ ONE =================

router.patch(
  "/:id/read",
  readNotification
);

// ================= DELETE ONE =================

router.delete(
  "/:id",
  deleteNotification
);

export default router;
