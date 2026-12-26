import express from "express";

import { authUser, authorizeRoles } from "../middlewares/auth.middleware.js";

import { getDashboard } from "../controllers/dashboard.controller.js";

const router = express.Router();

// ================= AUTHENTICATION =================

router.use(authUser);

// ================= AUTHORIZATION =================

router.use(authorizeRoles("owner", "admin"));

// ================= DASHBOARD ROUTES =================

router.get("/summary", getDashboard);

// ================= EXPORT =================

export default router;
