
import "dotenv/config";

import app from "./src/app.js";
import connectDB from "./src/database/database.js";

import mongoose from "mongoose";

// ================= MODEL IMPORTS =================

import slotLockModel from "./src/models/slotLock.model.js";
import disruptionModel from "./src/models/disruption.model.js";
import notificationModel from "./src/models/notification.model.js";
import challanModel from "./src/models/challan.model.js";
import progressModel from "./src/models/progress.model.js";
import rtoModel from "./src/models/rto.model.js";

// ================= BACKGROUND JOBS =================

import {
  startReminderJob,
  stopReminderJob,
} from "./src/jobs/reminder.job.js";

// ================= SERVER CONFIGURATION =================

const port = Number(process.env.PORT) || 5000;

let server;
let isShuttingDown = false;

// ================= START SERVER =================

try {
  // Connect MongoDB

  await connectDB();

  // ================= INITIALIZE DATABASE INDEXES =================

  await slotLockModel.createIndexes();

  await disruptionModel.createIndexes();

  await notificationModel.createIndexes();

  await challanModel.createIndexes();

  await progressModel.createIndexes();

  await rtoModel.createIndexes();

  console.log("Database indexes initialized");

  // ================= START HTTP SERVER =================

  server = app.listen(port, () => {
    console.log(`Server running on port ${port}`);

    // Start automatic lesson reminders

    startReminderJob();
  });

  // ================= SERVER ERROR HANDLING =================

  server.on("error", (error) => {
    console.error(
      "Server error:",
      error.message
    );

    void shutdown("SERVER_ERROR", 1);
  });

} catch (error) {
  console.error(
    "Server startup failed:",
    error.message
  );

  await mongoose.disconnect();

  process.exit(1);
}

// ================= GRACEFUL SHUTDOWN =================

async function shutdown(signal, exitCode = 0) {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  console.log(
    `${signal} received. Shutting down...`
  );

  try {
    // ================= STOP BACKGROUND JOBS =================

    stopReminderJob();

    // ================= CLOSE HTTP SERVER =================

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
    }

    // ================= DISCONNECT MONGODB =================

    await mongoose.disconnect();

    console.log("MongoDB disconnected");

    console.log("Server stopped successfully");

    process.exit(exitCode);

  } catch (error) {
    console.error(
      "Shutdown failed:",
      error.message
    );

    process.exit(1);
  }
}

// ================= PROCESS SIGNALS =================

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
