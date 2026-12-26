
import express from "express";

import {
  createOrder,
  verifyPayment,
  getMyPayments,
  getAllPayments,
  getPaymentById,
} from "../controllers/payment.rozarpay.controller.js";

import {
  authUser,
} from "../middlewares/auth.middleware.js";

const router = express.Router();

router.use(authUser);

// ================= LEARNER ROUTES =================

router.post(
  "/create-order",
  authUser("learner"),
  createOrder
);

router.post(
  "/verify",
  authUser("learner"),
  verifyPayment
);

router.get(
  "/me",
 authUser("learner"),
  getMyPayments
);

// ================= ADMIN ROUTES =================

router.get(
  "/",
  authUser("owner", "admin"),
  getAllPayments
);

// ================= COMMON ROUTES =================

router.get(
  "/:id",
  authUser("owner", "admin", "learner"),
  getPaymentById
);

export default router;
