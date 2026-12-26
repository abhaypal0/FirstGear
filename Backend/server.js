import "dotenv/config";

import mongoose from "mongoose";

import app from "./src/app.js";

import connectDB from "./src/database/database.js";

// ================= MODEL IMPORTS =================

import slotLockModel from "./src/models/slotLock.model.js";
import disruptionModel from "./src/models/disruption.model.js";
import notificationModel from "./src/models/notification.model.js";
import challanModel from "./src/models/challan.model.js";
import progressModel from "./src/models/progress.model.js";
import rtoModel from "./src/models/rto.model.js";
import payrollModel from "./src/models/payroll.model.js";

// ================= BACKGROUND JOBS =================

import { startReminderJob, stopReminderJob } from "./src/jobs/reminder.job.js";

// ================= SERVER CONFIGURATION =================

const port = Number(process.env.PORT) || 5000;

let server;

let isShuttingDown = false;

// ================= DATABASE INDEXES =================

const initializeIndexes = async () => {
  console.log("Initializing database indexes...");

  await slotLockModel.createIndexes();
  console.log("Slot lock indexes initialized");

  await disruptionModel.createIndexes();
  console.log("Disruption indexes initialized");

  await notificationModel.createIndexes();
  console.log("Notification indexes initialized");

  await challanModel.createIndexes();
  console.log("Challan indexes initialized");

  await progressModel.createIndexes();
  console.log("Progress indexes initialized");

  await rtoModel.createIndexes();
  console.log("RTO indexes initialized");

  await payrollModel.createIndexes();
  console.log("Payroll indexes initialized");

  console.log("All configured database indexes initialized");
};

// ================= START SERVER =================

const startServer = async () => {
  try {
    // Connect MongoDB

    await connectDB();

    // Initialize database indexes

    await initializeIndexes();

    // Start Express server

    server = app.listen(port, () => {
      console.log(`FirstGear server running on port ${port}`);

      console.log(`API URL: http://localhost:${port}/api`);

      console.log(`Environment: ${process.env.NODE_ENV || "development"}`);

      // Start background reminder job

      try {
        startReminderJob();

        console.log("Reminder job started");
      } catch (error) {
        console.error("Failed to start reminder job:", error);

        void gracefulShutdown("REMINDER_JOB_ERROR", 1);
      }
    });

    // Handle server errors

    server.on("error", (error) => {
      console.error("Server error:", error);

      void gracefulShutdown("SERVER_ERROR", 1);
    });
  } catch (error) {
    console.error("Failed to start FirstGear server:", error);

    await gracefulShutdown("STARTUP_ERROR", 1);
  }
};

// ================= GRACEFUL SHUTDOWN =================

const gracefulShutdown = async (signal, exitCode = 0) => {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  console.log(`\nReceived ${signal}`);

  console.log("Shutting down FirstGear server...");

  // Force shutdown if graceful shutdown takes too long

  const shutdownTimeout = setTimeout(() => {
    console.error("Graceful shutdown timed out");

    process.exit(1);
  }, 15000);

  shutdownTimeout.unref();

  try {
    // Stop background jobs

    await stopReminderJob();

    console.log("Reminder job stopped");
  } catch (error) {
    console.error("Error stopping reminder job:", error);

    exitCode = 1;
  }

  try {
    // Stop accepting new HTTP requests

    if (server?.listening) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) {
            return reject(error);
          }

          resolve();
        });
      });

      console.log("HTTP server closed");
    }
  } catch (error) {
    console.error("Error closing HTTP server:", error);

    exitCode = 1;
  }

  try {
    // Close MongoDB connection

    await mongoose.disconnect();

    console.log("MongoDB connection closed");
  } catch (error) {
    console.error("Error disconnecting MongoDB:", error);

    exitCode = 1;
  }

  clearTimeout(shutdownTimeout);

  console.log("FirstGear shutdown completed");

  process.exit(exitCode);
};

// ================= PROCESS SIGNALS =================

process.on("SIGINT", () => {
  void gracefulShutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void gracefulShutdown("SIGTERM");
});

// ================= INITIALIZE APPLICATION =================

startServer();
