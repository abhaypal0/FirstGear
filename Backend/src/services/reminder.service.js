
import lessonModel from "../models/lesson.model.js";
import notificationModel from "../models/notification.model.js";

import {
  notifyLessonEvent,
} from "./notification.service.js";

const REMINDER_WINDOW_MS =
  24 * 60 * 60 * 1000;

// ================= GENERATE LESSON REMINDERS =================

export const generateLessonReminders = async () => {
  const now = new Date();

  const next24Hours = new Date(
    now.getTime() + REMINDER_WINDOW_MS
  );

  const lessons = await lessonModel
    .find({
      status: "scheduled",
      creditStatus: "reserved",
      currentDisruption: null,

      disruptionStatus: {
        $in: ["none", null],
      },

      startTime: {
        $gt: now,
        $lte: next24Hours,
      },
    })
    .sort({ startTime: 1 });

  const results = {
    totalLessons: lessons.length,
    processed: 0,
    skipped: 0,
    failed: 0,
  };

  for (const lesson of lessons) {
    try {
      const scheduleVersion =
        lesson.rescheduleCount || 0;

      const reassignmentVersion =
        lesson.reassignmentCount || 0;

      const startTime =
        lesson.startTime.getTime();

      const deduplicationKey =
        `lesson_reminder:${lesson._id}:${startTime}:` +
        `${scheduleVersion}:${reassignmentVersion}`;

      const existing =
        await notificationModel.exists({
          recipient: lesson.learner,
          deduplicationKey,
        });

      if (existing) {
        results.skipped += 1;
        continue;
      }

      // Recheck lesson before creating reminder

      const currentLesson = await lessonModel.findOne({
        _id: lesson._id,
        status: "scheduled",
        creditStatus: "reserved",
        currentDisruption: null,

        disruptionStatus: {
          $in: ["none", null],
        },

        startTime: lesson.startTime,
        __v: lesson.__v,
      });

      if (
        !currentLesson ||
        currentLesson.startTime.getTime() <= Date.now()
      ) {
        results.skipped += 1;
        continue;
      }

      await notifyLessonEvent({
        lesson: currentLesson,
        type: "lesson_reminder",
      });

      results.processed += 1;
    } catch (error) {
      results.failed += 1;

      console.error(
        `Reminder failed for lesson ${lesson._id}:`,
        error.message
      );
    }
  }

  return results;
};
