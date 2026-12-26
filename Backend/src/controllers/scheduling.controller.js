
import asyncHandler from "../utils/asyncHandler.js";

import {
  getAvailableSlots,
  autoBookLesson,
} from "../services/scheduling.service.js";

import { fail } from "../utils/slot.utils.js";

// ================= GET AVAILABLE SLOTS =================

export const getAvailableLessonSlots = asyncHandler(
  async (req, res) => {
    const {
      enrollmentId,
      date,
      instructorGender = "any",
      homePickup = "false",
      pickupAddress,
    } = req.query;

    if (!["true", "false"].includes(homePickup)) {
      fail(400, "Invalid home pickup preference");
    }

    const slots = await getAvailableSlots({
      enrollmentId,
      date,

      preferences: {
        instructorGender,
        homePickup: homePickup === "true",
        pickupAddress,
      },

      user: req.user,
    });

    res.status(200).json({
      success: true,
      count: slots.length,
      slots,
    });
  }
);

// ================= AUTOMATIC LESSON BOOKING =================

export const bookAutomaticLesson = asyncHandler(
  async (req, res) => {
    const {
      enrollmentId,
      startTime,
      preferences = {},
    } = req.body;

    const lesson = await autoBookLesson({
      enrollmentId,
      startTime,
      preferences,
      user: req.user,
    });

    res.status(201).json({
      success: true,
      message: "Lesson booked successfully",
      lesson,
    });
  }
);
