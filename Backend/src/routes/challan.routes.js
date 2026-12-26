
import express from "express";

import {
  isAuthenticated,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

import {
  previewMatch,
  registerChallan,
  getChallans,
  getChallanDetails,
  retryIdentification,
  linkLesson,
  assignResponsibility,
  updateChallan,
  recordPayment,
  markChallanDisputed,
  markChallanResolved,
  markChallanDismissed,
  getChallanStatistics,
} from "../controllers/challan.controller.js";

const router = express.Router();

// ================= AUTHENTICATION =================

router.use(isAuthenticated);

// ================= ROLE AUTHORIZATION =================

router.use(authorizeRoles("owner", "admin"));

// ================= PREVIEW LESSON IDENTIFICATION =================

router.post("/preview", previewMatch);

// ================= REGISTER CHALLAN =================

router.post("/", registerChallan);

// ================= GET ALL CHALLANS =================

router.get("/", getChallans);

// ================= CHALLAN STATISTICS =================

router.get("/stats", getChallanStatistics);

// ================= GET SINGLE CHALLAN =================

router.get("/:id", getChallanDetails);

// ================= UPDATE CHALLAN =================

router.patch("/:id", updateChallan);

// ================= RETRY IDENTIFICATION =================

router.patch(
  "/:id/retry",
  retryIdentification
);

// ================= MANUALLY LINK LESSON =================

router.patch(
  "/:id/link-lesson",
  linkLesson
);

// ================= ASSIGN RESPONSIBILITY =================

router.patch(
  "/:id/responsibility",
  assignResponsibility
);

// ================= RECORD PAYMENT =================

router.post(
  "/:id/payment",
  recordPayment
);

// ================= DISPUTE CHALLAN =================

router.patch(
  "/:id/dispute",
  markChallanDisputed
);

// ================= RESOLVE CHALLAN =================

router.patch(
  "/:id/resolve",
  markChallanResolved
);

// ================= DISMISS CHALLAN =================

router.patch(
  "/:id/dismiss",
  markChallanDismissed
);

// ================= EXPORT ROUTER =================

export default router;
