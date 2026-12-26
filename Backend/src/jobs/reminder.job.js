
import {
  generateLessonReminders,
} from "../services/reminder.service.js";

const CHECK_INTERVAL_MS = 60 * 1000;

let reminderInterval = null;
let isRunning = false;

// ================= EXECUTE JOB =================

const runReminderJob = async () => {
  if (isRunning) {
    return;
  }

  isRunning = true;

  try {
    const result = await generateLessonReminders();

    if (result.processed || result.failed) {
      console.log(
        "Lesson reminder job:",
        result
      );
    }
  } catch (error) {
    console.error(
      "Reminder job failed:",
      error.message
    );
  } finally {
    isRunning = false;
  }
};

// ================= START JOB =================

export const startReminderJob = () => {
  if (reminderInterval) {
    return;
  }

  console.log("Lesson reminder job started");

  // Run immediately on server startup

  void runReminderJob();

  // Run every minute

  reminderInterval = setInterval(() => {
    void runReminderJob();
  }, CHECK_INTERVAL_MS);
};

// ================= STOP JOB =================

export const stopReminderJob = () => {
  if (!reminderInterval) {
    return;
  }

  clearInterval(reminderInterval);

  reminderInterval = null;

  console.log("Lesson reminder job stopped");
};
