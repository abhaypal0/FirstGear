import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";

import path from "node:path";
import { fileURLToPath } from "node:url";


import { config } from "./config/config.js";

// ================= ERROR MIDDLEWARE =================

import { errorHandler, notFound } from "./middlewares/error.middleware.js";

// ================= ROUTES =================

import { razorpayWebhook } from "./controllers/payment.rozarpay.controller.js";

import authRoutes from "./routes/auth.routes.js";
import courseRoutes from "./routes/course.routes.js";
import leadRoutes from "./routes/lead.routes.js";
import enrollmentRoutes from "./routes/enrollment.routes.js";
import instructorRoutes from "./routes/instructor.routes.js";
import vehicleRoutes from "./routes/vehicle.routes.js";
import lessonRoutes from "./routes/lesson.routes.js";
import slotRoutes from "./routes/slot.routes.js";
import schedulingRoutes from "./routes/scheduling.routes.js";
import reschedulingRoutes from "./routes/rescheduling.routes.js";
import disruptionRoutes from "./routes/disruption.routes.js";
import notificationRoutes from "./routes/notification.routes.js";
import challanRoutes from "./routes/challan.routes.js";
import progressRoutes from "./routes/progress.routes.js";
import rtoRoutes from "./routes/rto.routes.js";
import payrollRoutes from "./routes/payroll.routes.js";
import simulatorRoutes from "./routes/simulator.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";

// ================= INITIALIZE EXPRESS =================

const app = express();

app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json" }),
  razorpayWebhook
);

// ================= GLOBAL MIDDLEWARE =================

app.use(express.json());

app.use(
  express.urlencoded({
    extended: true,
  }),
);

app.use(cookieParser());

app.use(helmet());

app.use(
  cors({
    origin: config.CLIENT_URL,
    credentials: true,
  }),
);

// ================= HEALTH CHECK =================

app.get("/api/health", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "FirstGear API is running",
  });
});

// ================= AUTH ROUTES =================

app.use("/api/auth", authRoutes);

// ================= COURSE ROUTES =================

app.use("/api/courses", courseRoutes);

// ================= LEAD ROUTES =================

app.use("/api/leads", leadRoutes);

// ================= ENROLLMENT ROUTES =================

app.use("/api/enrollments", enrollmentRoutes);

// ================= INSTRUCTOR ROUTES =================

app.use("/api/instructors", instructorRoutes);

// ================= VEHICLE ROUTES =================

app.use("/api/vehicles", vehicleRoutes);

// ================= LESSON ROUTES =================

app.use("/api/lessons", lessonRoutes);

// ================= SLOT ROUTES =================

app.use("/api/slots", slotRoutes);

// ================= SCHEDULING ROUTES =================

app.use("/api/scheduling", schedulingRoutes);

// ================= RESCHEDULING ROUTES =================

app.use("/api/rescheduling", reschedulingRoutes);

// ================= DISRUPTION ROUTES =================

app.use("/api/disruptions", disruptionRoutes);

// ================= NOTIFICATION ROUTES =================

app.use("/api/notifications", notificationRoutes);

// ================= TRAFFIC CHALLAN ROUTES =================

app.use("/api/challans", challanRoutes);

// ================= LEARNER PROGRESS ROUTES =================

app.use("/api/progress", progressRoutes);

// ================= RTO AND LICENCE ROUTES =================

app.use("/api/rto", rtoRoutes);

// ================= INSTRUCTOR PAYROLL SYSTEM =================

app.use("/api/payroll", payrollRoutes);

// ================= SIMULATOR ROUTES =================

app.use("/api/simulators", simulatorRoutes);

// ================= DASHBOARD ROUTES =================

app.use("/api/dashboard", dashboardRoutes);



// ================= FRONTEND HOSTING =================

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const frontendPath = path.resolve(
  __dirname,
  "../../frontend/dist"
);

if (config.NODE_ENV === "production") {
  app.use(express.static(frontendPath));

  app.get("/{*splat}", (req, res, next) => {
    if (req.path === "/api" || req.path.startsWith("/api/")) {
      return next();
    }

    return res.sendFile(
      path.join(frontendPath, "index.html")
    );
  });
}

// ================= ERROR HANDLING =================

app.use(notFound);

app.use(errorHandler);

// ================= EXPORT APP =================

export default app;
