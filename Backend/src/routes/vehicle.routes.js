import express from "express";

import {
  createVehicle,
  getAllVehicles,
  getVehicleById,
  updateVehicle,
  updateVehicleStatus,
  updateOdometer,
  addMaintenanceRecord,
  reportBreakdown,
  getAvailableVehicles,
  getVehicleStats,
} from "../controllers/vehicle.controller.js";

import {
  authUser,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

const router = express.Router();

router.use(authUser);

const staffOnly = authorizeRoles("owner", "admin");

const staffAndInstructor = authorizeRoles("owner", "admin", "instructor");

// ================= GENERAL ROUTES =================

router.post("/", staffOnly, createVehicle);

router.get("/", staffOnly, getAllVehicles);

router.get("/stats", staffOnly, getVehicleStats);

router.get(
  "/available",
  authorizeRoles("owner", "admin", "instructor", "learner"),
  getAvailableVehicles,
);

// ================= VEHICLE SPECIFIC ROUTES =================

router.get("/:id", staffOnly, getVehicleById);

router.patch("/:id", staffOnly, updateVehicle);

router.patch("/:id/status", staffOnly, updateVehicleStatus);

router.patch("/:id/odometer", staffOnly, updateOdometer);

router.post("/:id/maintenance", staffOnly, addMaintenanceRecord);

router.post("/:id/breakdown", staffAndInstructor, reportBreakdown);

export default router;
