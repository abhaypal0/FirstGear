
import asyncHandler from "../utils/asyncHandler.js";

import {
  getReschedulingSlots,
  rescheduleLesson,
  getRescheduleHistory,
} from "../services/rescheduling.service.js";

// ================= AVAILABLE SLOTS =================

export const getAvailableReschedulingSlots = asyncHandler(
  async (req, res) => {
    const { lessonId } = req.params;
    const { date } = req.query;

    const slots = await getReschedulingSlots({
      lessonId,
      date,
      user: req.user,
    });

    res.status(200).json({
      success: true,
      count: slots.length,
      slots,
    });
  }
);

// ================= RESCHEDULE LESSON =================

export const updateLessonSchedule = asyncHandler(
  async (req, res) => {
    const { lessonId } = req.params;
    const { startTime, reason } = req.body;

    const lesson = await rescheduleLesson({
      lessonId,
      startTime,
      reason,
      user: req.user,
    });

    res.status(200).json({
      success: true,
      message: "Lesson rescheduled successfully",
      lesson,
    });
  }
);

// ================= RESCHEDULING HISTORY =================

export const getLessonRescheduleHistory = asyncHandler(
  async (req, res) => {
    const { lessonId } = req.params;

    const data = await getRescheduleHistory({
      lessonId,
      user: req.user,
    });

    res.status(200).json({
      success: true,
      ...data,
    });
  }
);
