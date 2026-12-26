
import mongoose from "mongoose";
import crypto from "node:crypto";

import razorpay from "../utils/razorpay.js";
import paymentModel from "../models/payment.rozarPay.model.js";
import enrollmentModel from "../models/enrollment.model.js";

// ================= HELPERS =================

const validId = (id) =>
  mongoose.Types.ObjectId.isValid(id);

const generateReceipt = () =>
  `FG-${crypto.randomUUID().replace(/-/g, "")}`;

const verifySignature = (data, signature, secret) => {
  if (
    !secret ||
    typeof signature !== "string" ||
    !/^[a-f0-9]{64}$/i.test(signature)
  ) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(data)
    .digest();

  return crypto.timingSafeEqual(
    expected,
    Buffer.from(signature, "hex")
  );
};

const handleError = (res, error) => {
  console.error("Payment error:", error.message);

  return res.status(500).json({
    success: false,
    message: "Unable to process payment",
  });
};

// ================= CREATE RAZORPAY ORDER =================

export const createOrder = async (req, res) => {
  try {
    const { enrollmentId, amount } = req.body;

    if (!validId(enrollmentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid enrollment ID",
      });
    }

    const amountPaise = Math.round(Number(amount) * 100);

    if (
      !["number", "string"].includes(typeof amount) ||
      !/^\d+(\.\d{1,2})?$/.test(String(amount)) ||
      !Number.isSafeInteger(amountPaise) ||
      amountPaise < 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Minimum payment amount is Rs. 1",
      });
    }

    const enrollment = await enrollmentModel.findOne({
      _id: enrollmentId,
      learner: req.user.id,
    });

    if (!enrollment) {
      return res.status(404).json({
        success: false,
        message: "Enrollment not found",
      });
    }

    if (!["pending", "active", "on_hold"].includes(
      enrollment.status
    )) {
      return res.status(400).json({
        success: false,
        message: "Enrollment is not eligible for payment",
      });
    }

    const dueAmount =
      enrollment.totalFeePaise -
      enrollment.paidAmountPaise;

    if (amountPaise > dueAmount) {
      return res.status(400).json({
        success: false,
        message: "Amount exceeds outstanding balance",
      });
    }

    const receiptNumber = generateReceipt();

    // Create local record before contacting Razorpay

    const payment = await paymentModel.create({
      receiptNumber,
      enrollment: enrollment._id,
      learner: req.user.id,
      amountPaise,
      currency: "INR",
      paymentMethod: "online",
      paymentType: "course_fee",
      paymentGateway: "razorpay",
      status: "pending",
      appliedToEnrollment: false,
    });

    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: receiptNumber,
      notes: {
        enrollmentId: enrollment._id.toString(),
        paymentRecordId: payment._id.toString(),
      },
    });

    payment.razorpayOrderId = order.id;

    await payment.save();

    return res.status(201).json({
      success: true,
      message: "Payment order created",
      data: {
        paymentId: payment._id,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
        receiptNumber,
      },
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// ================= FINALIZE CAPTURED PAYMENT =================

const finalizePayment = async (gatewayPayment) => {
  if (gatewayPayment.status !== "captured") {
    throw new Error("Payment has not been captured");
  }

  const session = await mongoose.startSession();

  let result;

  try {
    await session.withTransaction(async () => {
      const payment = await paymentModel.findOne({
        razorpayOrderId: gatewayPayment.order_id,
        paymentGateway: "razorpay",
      }).session(session);

      if (!payment) {
        throw new Error("Payment record not found");
      }

      if (
        payment.amountPaise !== gatewayPayment.amount ||
        payment.currency !== gatewayPayment.currency
      ) {
        throw new Error("Payment amount or currency mismatch");
      }

      // Idempotency: prevent duplicate balance updates

      if (payment.status === "success") {
        if (
          payment.razorpayPaymentId !== gatewayPayment.id
        ) {
          throw new Error("Payment ID mismatch");
        }

        result = payment;
        return;
      }

      if (payment.status === "refunded") {
        throw new Error("Payment already refunded");
      }

      const enrollment = await enrollmentModel
        .findById(payment.enrollment)
        .session(session);

      payment.razorpayPaymentId = gatewayPayment.id;
      payment.status = "success";
      payment.verifiedAt = new Date();
      payment.paidAt = new Date();
      payment.failureReason = "";

      const allowedMethods = [
        "upi",
        "card",
        "netbanking",
        "wallet",
        "bank_transfer",
      ];

      payment.paymentMethod = allowedMethods.includes(
        gatewayPayment.method
      )
        ? gatewayPayment.method
        : "online";

      // Captured money must not be silently discarded

      if (
        !enrollment ||
        !["pending", "active", "on_hold"].includes(
          enrollment.status
        ) ||
        String(enrollment.learner) !== String(payment.learner) ||
        enrollment.paidAmountPaise + payment.amountPaise >
          enrollment.totalFeePaise
      ) {
        payment.reconciliationRequired = true;

        payment.reconciliationReason =
          "Captured payment cannot be applied to enrollment";

        payment.appliedToEnrollment = false;

        await payment.save({ session });

        result = payment;
        return;
      }

      // Update enrollment balance

      enrollment.paidAmountPaise += payment.amountPaise;

      enrollment.paymentStatus =
        enrollment.paidAmountPaise >= enrollment.totalFeePaise
          ? "paid"
          : "partial";

      if (enrollment.status === "pending") {
        enrollment.status = "active";
        enrollment.activatedAt = new Date();
      }

      await enrollment.save({ session });

      payment.appliedToEnrollment = true;
      payment.reconciliationRequired = false;
      payment.reconciliationReason = "";

      await payment.save({ session });

      result = payment;
    });

    return result;
  } finally {
    await session.endSession();
  }
};

// ================= VERIFY RAZORPAY PAYMENT =================

export const verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
      typeof razorpay_order_id !== "string" ||
      typeof razorpay_payment_id !== "string" ||
      typeof razorpay_signature !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment details are required",
      });
    }

    const payment = await paymentModel.findOne({
      razorpayOrderId: razorpay_order_id,
      learner: req.user.id,
      paymentGateway: "razorpay",
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment record not found",
      });
    }

    const signatureData =
      `${payment.razorpayOrderId}|${razorpay_payment_id}`;

    const isValid = verifySignature(
      signatureData,
      razorpay_signature,
      process.env.RAZORPAY_KEY_SECRET
    );

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment signature",
      });
    }

    // Verify payment directly from Razorpay

    const gatewayPayment = await razorpay.payments.fetch(
      razorpay_payment_id
    );

    if (
      gatewayPayment.order_id !== payment.razorpayOrderId ||
      gatewayPayment.amount !== payment.amountPaise ||
      gatewayPayment.currency !== payment.currency
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment details mismatch",
      });
    }

    if (gatewayPayment.status !== "captured") {
      return res.status(202).json({
        success: false,
        message: "Payment capture is pending",
      });
    }

    const updatedPayment = await finalizePayment(
      gatewayPayment
    );

    return res.status(200).json({
      success: true,
      message: updatedPayment.reconciliationRequired
        ? "Payment received. Administrative review required"
        : "Payment verified successfully",
      data: updatedPayment,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// ================= RAZORPAY WEBHOOK =================

export const razorpayWebhook = async (req, res) => {
  try {
    const signature = req.headers["x-razorpay-signature"];

    if (!Buffer.isBuffer(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Raw webhook body is required",
      });
    }

    const isValid = verifySignature(
      req.body,
      signature,
      process.env.RAZORPAY_WEBHOOK_SECRET
    );

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid webhook signature",
      });
    }

    const event = JSON.parse(req.body.toString("utf8"));

    switch (event.event) {
      case "payment.captured": {
        const gatewayPayment = event.payload.payment.entity;

        await finalizePayment(gatewayPayment);

        break;
      }

      case "payment.failed": {
        const gatewayPayment = event.payload.payment.entity;

        await paymentModel.updateOne(
          {
            razorpayOrderId: gatewayPayment.order_id,
            paymentGateway: "razorpay",
            status: { $in: ["pending", "failed"] },
            appliedToEnrollment: false,
          },
          {
            $set: {
              status: "failed",
              failureReason:
                gatewayPayment.error_description ||
                "Payment failed",
            },
          }
        );

        break;
      }

      default:
        break;
    }

    return res.status(200).json({
      success: true,
      message: "Webhook processed",
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// ================= GET MY PAYMENTS =================

export const getMyPayments = async (req, res) => {
  try {
    const payments = await paymentModel
      .find({
        learner: req.user.id,
      })
      .populate(
        "enrollment",
        "enrollmentNumber courseSnapshot paymentStatus"
      )
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: payments.length,
      data: payments,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// ================= GET ALL PAYMENTS =================

export const getAllPayments = async (req, res) => {
  try {
    const {
      status,
      paymentGateway,
      paymentType,
      reconciliationRequired,
    } = req.query;

    const filter = {};

    if (typeof status === "string")
      filter.status = status;

    if (typeof paymentGateway === "string")
      filter.paymentGateway = paymentGateway;

    if (typeof paymentType === "string")
      filter.paymentType = paymentType;

    if (["true", "false"].includes(reconciliationRequired)) {
      filter.reconciliationRequired =
        reconciliationRequired === "true";
    }

    const page = Math.max(
      1,
      parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 20)
    );

    const [payments, total] = await Promise.all([
      paymentModel
        .find(filter)
        .populate("learner", "name email phone")
        .populate("enrollment", "enrollmentNumber")
        .populate("receivedBy", "name email")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),

      paymentModel.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      data: payments,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// ================= GET PAYMENT BY ID =================

export const getPaymentById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment ID",
      });
    }

    const filter = { _id: id };

    if (!["owner", "admin"].includes(req.user.role)) {
      filter.learner = req.user.id;
    }

    const payment = await paymentModel
      .findOne(filter)
      .populate("learner", "name email phone")
      .populate("enrollment", "enrollmentNumber")
      .populate("receivedBy", "name");

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: payment,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
