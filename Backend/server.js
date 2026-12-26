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
import simulatorModel from "./src/models/simulator.model.js";
import trainingSessionModel from "./src/models/trainingSession.model.js";

// ================= BACKGROUND JOBS =================

import { startReminderJob, stopReminderJob } from "./src/jobs/reminder.job.js";

// ================= SERVER CONFIGURATION =================

const PORT = Number(process.env.PORT) || 5000;

let server;
let isShuttingDown = false;

// ================= INITIALIZE INDEXES =================

const initializeIndexes = async () => {
  console.log("Initializing database indexes...");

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

// ================= GRACEFUL SHUTDOWN =================

const gracefulShutdown = async (signal, exitCode = 0) => {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  console.log(`${signal} received. Shutting down...`);

  try {
    await stopReminderJob();

    console.log("Background jobs stopped");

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
    // Connect database

    await connectDB();

    // Initialize database indexes

    await initializeIndexes();

    // Start HTTP server

    server = app.listen(PORT, () => {
      console.log(`FirstGear server running on port ${PORT}`);

      console.log(`Health check: http://localhost:${PORT}/api/health`);

      // Start background jobs

      startReminderJob();
    });

    // Handle server errors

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
