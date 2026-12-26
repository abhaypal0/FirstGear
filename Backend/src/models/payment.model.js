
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

    amountPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isSafeInteger,
    },

    paymentMethod: {
      type: String,
      enum: [
        "cash",
        "upi",
        "card",
        "bank_transfer",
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

    transactionId: {
      type: String,
      trim: true,
      default: undefined,
    },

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
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

paymentSchema.index({
  enrollment: 1,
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

const paymentModel = mongoose.model(
  "Payment",
  paymentSchema
);

export default paymentModel;
