
import express from "express";

import {
  createLead,
  getAllLeads,
  getLeadById,
  updateLead,
  updateLeadStatus,
  addLeadNote,
  assignLead,
  getPendingFollowUps,
  getLeadStats,
} from "../controllers/lead.controller.js";

import {
  isAuthenticated,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

const router = express.Router();

// All CRM routes are protected

router.use(
  isAuthenticated,
  authorizeRoles("owner", "admin")
);

// ================= STATIC ROUTES =================

router.post("/", createLead);

router.get("/", getAllLeads);

router.get("/stats", getLeadStats);

router.get("/follow-ups", getPendingFollowUps);

// ================= DYNAMIC ROUTES =================

router.get("/:id", getLeadById);

router.patch("/:id", updateLead);

router.patch("/:id/status", updateLeadStatus);

router.patch("/:id/assign", assignLead);

router.post("/:id/notes", addLeadNote);

export default router;
