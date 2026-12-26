import "dotenv/config";

import mongoose from "mongoose";

import app from "./src/app.js";
import connectDB from "./src/database/database.js";

// ================= MODEL IMPORTS =================

import userModel from "./src/models/user.model.js";
import slotLockModel from "./src/models/slotLock.model.js";
import disruptionModel from "./src/models/disruption.model.js";
import notificationModel from "./src/models/notification.model.js";
import challanModel from "./src/models/challan.model.js";
import progressModel from "./src/models/progress.model.js";
import rtoModel from "./src/models/rto.model.js";
import payrollModel from "./src/models/payroll.model.js";
import simulatorModel from "./src/models/simulator.model.js";
import trainingSessionModel from "./src/models/trainingSession.model.js";

// ================= SCHEDULING UTILITIES =================

import { replaceTrainingSessionSlots } from "./src/utils/slot.utils.js";

// ================= BACKGROUND JOBS =================

import { startReminderJob, stopReminderJob } from "./src/jobs/reminder.job.js";

// ================= SERVER CONFIGURATION =================

const PORT = Number(process.env.PORT) || 5000;

let server;
let isShuttingDown = false;

// ================= INITIALIZE INDEXES =================

const initializeIndexes = async () => {
  console.log("Initializing database indexes...");

  await userModel.createIndexes();

  await slotLockModel.createIndexes();

  await disruptionModel.createIndexes();

  await notificationModel.createIndexes();

  await challanModel.createIndexes();

  await progressModel.createIndexes();

  await rtoModel.createIndexes();

  await payrollModel.createIndexes();

  await simulatorModel.createIndexes();

  await trainingSessionModel.createIndexes();

  console.log("Database indexes initialized successfully");
};

// ================= RESTORE TRAINING SLOT LOCKS =================

const restoreTrainingSlotLocks = async () => {
  console.log("Restoring training session slot locks...");

  const statuses = ["scheduled", "in_progress", "completed"];

  const now = Date.now();

  // Maximum simulator buffer is 60 minutes.

  const sessions = await trainingSessionModel
    .find({
      status: {
        $in: statuses,
      },

      endTime: {
        $gt: new Date(now - 60 * 60000),
      },
    })
    .select("_id")
    .lean();

  let restoredCount = 0;

  for (const { _id } of sessions) {
    const dbSession = await mongoose.startSession();

    try {
      const restored = await dbSession.withTransaction(async () => {
        // Fetch latest training session inside transaction.

        const training = await trainingSessionModel
          .findById(_id)
          .session(dbSession);

        if (!training || !statuses.includes(training.status)) {
          return false;
        }

        const bufferMinutes = training.bufferMinutes ?? 0;

        const releaseTime = training.endTime.getTime() + bufferMinutes * 60000;

        // Expired sessions do not require future locks.

        if (releaseTime <= Date.now()) {
          return false;
        }

        // Only active learner bookings require locks.

        const learnerIds = (training.participants ?? [])
          .filter((participant) => participant.bookingStatus === "booked")
          .map((participant) => participant.learner);

        // Match actual slot.utils.js parameter structure.

        await replaceTrainingSessionSlots(
          {
            trainingSessionId: training._id,

            sessionType: training.sessionType,

            instructorId: training.instructor,

            simulatorId: training.simulator,

            location: training.location,

            roomNumber: training.roomNumber,

            startTime: training.startTime,

            endTime: training.endTime,

            bufferMinutes,

            learnerIds,
          },
          dbSession,
        );

        return true;
      });

      if (restored) {
        restoredCount++;
      }
    } catch (error) {
      // Support MongoDB duplicate key errors and
      // scheduling conflict errors from slot.utils.js.

      if (
        error.code === 11000 ||
        error.statusCode === 409 ||
        error.status === 409
      ) {
        throw new Error(
          `Existing training session ${_id} conflicts with another booking. Resolve the conflict before starting the server.`,
          {
            cause: error,
          },
        );
      }

      throw error;
    } finally {
      await dbSession.endSession();
    }
  }

  console.log(
    `Training slot locks initialized successfully. Sessions processed: ${restoredCount}`,
  );
};

// ================= GRACEFUL SHUTDOWN =================

const gracefulShutdown = async (signal, exitCode = 0) => {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  console.log(`${signal} received. Shutting down...`);

  try {
    // Stop background jobs.

    await stopReminderJob();

    console.log("Background jobs stopped");

    // Close HTTP server.

    if (server?.listening) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });
      });

      console.log("HTTP server closed");
    }

    // Disconnect MongoDB.

    await mongoose.disconnect();

    console.log("MongoDB connection closed");

    process.exit(exitCode);
  } catch (error) {
    console.error("Shutdown error:", error);

    process.exit(1);
  }
};

// ================= START SERVER =================

const startServer = async () => {
  try {
    // Step 1: Connect database.

    await connectDB();

    // Step 2: Initialize database indexes.

    await initializeIndexes();

    // Step 3: Restore existing training session locks.

    await restoreTrainingSlotLocks();

    // Step 4: Start HTTP server.

    server = app.listen(PORT, () => {
      console.log(`FirstGear server running on port ${PORT}`);

      console.log(`Health check: http://localhost:${PORT}/api/health`);

      // Step 5: Start background jobs.

      startReminderJob();
    });

    // Handle HTTP server errors.

    server.on("error", (error) => {
      console.error("Server error:", error);

      void gracefulShutdown("SERVER_ERROR", 1);
    });
  } catch (error) {
    console.error("Server startup failed:", error);

    await gracefulShutdown("STARTUP_ERROR", 1);
  }
};

// ================= PROCESS SIGNALS =================

process.on("SIGINT", () => {
  void gracefulShutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void gracefulShutdown("SIGTERM");
});

// ================= INITIALIZE SERVER =================

startServer();
