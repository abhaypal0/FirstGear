import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { config } from "./config/config.js";
import helmet from "helmet";
import { errorHandler, notFound } from "./middlewares/error.middleware.js";
import courseRoutes from "./routes/course.routes.js";
import leadRoutes from "./routes/lead.routes.js";
import router from "./routes/auth.routes.js";
import enrollmentRoutes from "./routes/enrollment.routes.js";
import instructorRoutes from "./routes/instructor.routes.js";
import vehicleRoutes from "./routes/vehicle.routes.js";
import lessonRoutes from "./routes/lesson.routes.js";
import slotRoutes from "./routes/slot.routes.js";
import schedulingRoutes from "./routes/scheduling.routes.js";
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(helmet());
app.use(
  cors({
    origin: config.CLIENT_URL,
    credentials: true,
  }),
);

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "FirstGear API is running",
  });
});

// Register all API routes here
app.use("/api/courses", courseRoutes);
app.use("/api/leads", leadRoutes);
app.use("/api/auth",router)
app.use("/api/enrollments", enrollmentRoutes);
app.use("/api/instructors", instructorRoutes);
app.use("/api/vehicles", vehicleRoutes);
app.use("/api/lessons", lessonRoutes);
app.use("/api/slots", slotRoutes);
app.use("/api/scheduling", schedulingRoutes);
// Error middlewares (always at the end)
app.use(notFound);
app.use(errorHandler);

export default app;
