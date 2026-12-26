
import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    receiptNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    enrollment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Enrollment",
      required: true,
    },

    learner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // ================= PAYMENT AMOUNT =================

    amountPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isSafeInteger,
    },

    currency: {
      type: String,
      enum: ["INR"],
      default: "INR",
    },

    // ================= PAYMENT METHOD =================

    paymentMethod: {
      type: String,
      enum: [
        "cash",
        "upi",
        "card",
        "bank_transfer",
        "netbanking",
        "wallet",
        "online",
      ],
      required: true,
    },

    paymentType: {
      type: String,
      enum: [
        "course_fee",
        "extra_lesson",
        "rto_fee",
      ],
      default: "course_fee",
    },

    paymentGateway: {
      type: String,
      enum: ["manual", "razorpay"],
      default: "manual",
    },

    // ================= MANUAL TRANSACTION =================

    transactionId: {
      type: String,
      trim: true,
      default: undefined,
    },

    // ================= RAZORPAY DETAILS =================

    razorpayOrderId: {
      type: String,
      trim: true,
      default: undefined,
    },

    razorpayPaymentId: {
      type: String,
      trim: true,
      default: undefined,
    },

    razorpaySignature: {
      type: String,
      select: false,
      default: undefined,
    },

    verifiedAt: {
      type: Date,
      default: null,
    },

    // ================= PAYMENT STATUS =================

    status: {
      type: String,
      enum: [
        "pending",
        "success",
        "failed",
        "refunded",
      ],
      default: "pending",
    },

    failureReason: {
      type: String,
      trim: true,
      default: "",
    },

    // ================= RECONCILIATION =================

    appliedToEnrollment: {
      type: Boolean,
      default: false,
    },

    reconciliationRequired: {
      type: Boolean,
      default: false,
    },

    reconciliationReason: {
      type: String,
      default: "",
    },

    // ================= ADDITIONAL DETAILS =================

    remarks: {
      type: String,
      trim: true,
      default: "",
    },

    paidAt: {
      type: Date,
      default: null,
    },

    receivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },

  {
    timestamps: true,
    optimisticConcurrency: true,

    toJSON: {
      virtuals: true,
    },

    toObject: {
      virtuals: true,
    },
  }
);

// ================= VALIDATION =================

paymentSchema.pre("validate", function () {
  if (
    this.paymentGateway === "manual" &&
    !this.receivedBy
  ) {
    this.invalidate(
      "receivedBy",
      "Staff reference is required for manual payments"
    );
  }

  if (
    this.paymentGateway === "razorpay" &&
    this.status === "success"
  ) {
    if (
      !this.razorpayOrderId ||
      !this.razorpayPaymentId ||
      !this.verifiedAt ||
      !this.paidAt
    ) {
      this.invalidate(
        "status",
        "Verified Razorpay payment details are required"
      );
    }
  }
});

// ================= VIRTUAL FIELDS =================

paymentSchema.virtual("amount").get(function () {
  return this.amountPaise / 100;
});

// ================= DATABASE INDEXES =================

paymentSchema.index({
  enrollment: 1,
  createdAt: -1,
});

paymentSchema.index({
  learner: 1,
  createdAt: -1,
});

paymentSchema.index({
  status: 1,
  paidAt: -1,
});

paymentSchema.index(
  { transactionId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      transactionId: {
        $type: "string",
        $gt: "",
      },
    },
  }
);

paymentSchema.index(
  { razorpayOrderId: 1 },
  {
    unique: true,
    sparse: true,
  }
);

paymentSchema.index(
  { razorpayPaymentId: 1 },
  {
    unique: true,
    sparse: true,
  }
);

// ================= EXPORT MODEL =================

const paymentModel = mongoose.model(
  "razorpayPayment",
  paymentSchema
);

export default paymentModel;

