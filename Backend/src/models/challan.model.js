
import mongoose from "mongoose";

// ================= RESOLUTION HISTORY SCHEMA =================

const resolutionHistorySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: [
        "created",
        "lesson_linked",
        "responsibility_assigned",
        "details_updated",
        "payment_recorded",
        "disputed",
        "resolved",
        "dismissed",
      ],
      required: true,
    },

    note: {
      type: String,
      required: true,
      trim: true,
    },

    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    performedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: true,
  }
);

// ================= CHALLAN SCHEMA =================

const challanSchema = new mongoose.Schema(
  {
    challanNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },

    // ================= VEHICLE DETAILS =================

    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      required: true,
    },

    registrationNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },

    // ================= VIOLATION DETAILS =================

    violationType: {
      type: String,
      enum: [
        "overspeeding",
        "signal_violation",
        "wrong_parking",
        "helmet_violation",
        "seatbelt_violation",
        "wrong_side_driving",
        "document_violation",
        "mobile_phone_usage",
        "other",
      ],
      required: true,
    },

    violationDateTime: {
      type: Date,
      required: true,
      validate: {
        validator: function (value) {
          return value <= new Date();
        },
        message: "Violation time cannot be in the future",
      },
    },

    location: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    // ================= CHALLAN AMOUNT =================

    amountPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Amount must be an integer in paise",
      },
    },

    dueDate: {
      type: Date,
      default: null,
    },

    // ================= LESSON TRACING =================

    lesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lesson",
      default: null,
    },

    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Instructor",
      default: null,
    },

    learner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    enrollment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Enrollment",
      default: null,
    },

    identificationStatus: {
      type: String,
      enum: [
        "unmatched",
        "matched",
        "ambiguous",
        "manually_linked",
      ],
      default: "unmatched",
    },

    matchBasis: {
      type: String,
      enum: [
        "none",
        "actual_lesson_time",
        "scheduled_lesson_time",
        "manual",
      ],
      default: "none",
    },

    candidateLessons: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Lesson",
      },
    ],

    // ================= RESPONSIBILITY =================

    responsibility: {
      type: String,
      enum: [
        "unassigned",
        "instructor",
        "learner",
        "school",
        "shared",
      ],
      default: "unassigned",
    },

    responsibilityNote: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    assignedAt: {
      type: Date,
      default: null,
    },

    // ================= PAYMENT DETAILS =================

    paymentStatus: {
      type: String,
      enum: [
        "pending",
        "partially_paid",
        "paid",
      ],
      default: "pending",
    },

    paidAmountPaise: {
      type: Number,
      min: 0,
      default: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Paid amount must be an integer in paise",
      },
    },

    paymentHistory: [
      {
        amountPaise: {
          type: Number,
          required: true,
          min: 1,
          validate: {
            validator: Number.isSafeInteger,
            message: "Payment must be an integer in paise",
          },
        },

        paymentMethod: {
          type: String,
          enum: [
            "cash",
            "upi",
            "card",
            "bank_transfer",
            "government_portal",
            "other",
          ],
          required: true,
        },

        transactionReference: {
          type: String,
          trim: true,
          default: "",
        },

        paidBy: {
          type: String,
          enum: [
            "instructor",
            "learner",
            "school",
            "other",
          ],
          required: true,
        },

        paidAt: {
          type: Date,
          default: Date.now,
        },

        recordedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
      },
    ],

    // ================= CHALLAN STATUS =================

    status: {
      type: String,
      enum: [
        "open",
        "under_review",
        "disputed",
        "resolved",
        "dismissed",
      ],
      default: "open",
    },

    resolutionNote: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    resolvedAt: {
      type: Date,
      default: null,
    },

    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    resolutionHistory: [
      resolutionHistorySchema,
    ],

    // ================= CREATED BY =================

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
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

// ================= VALIDATIONS =================

challanSchema.pre("validate", function () {
  // Prevent payment exceeding challan amount

  if (this.paidAmountPaise > this.amountPaise) {
    this.invalidate(
      "paidAmountPaise",
      "Paid amount cannot exceed challan amount"
    );
  }

  // Validate due date

  if (
    this.dueDate &&
    this.dueDate < this.violationDateTime
  ) {
    this.invalidate(
      "dueDate",
      "Due date cannot be before violation date"
    );
  }

  // Validate total payment history

  const totalPaid = this.paymentHistory.reduce(
    (total, payment) =>
      total + payment.amountPaise,
    0
  );

  if (totalPaid !== this.paidAmountPaise) {
    this.invalidate(
      "paidAmountPaise",
      "Paid amount does not match payment history"
    );
  }

  // Automatically calculate payment status

  if (this.paidAmountPaise === 0) {
    this.paymentStatus = "pending";
  } else if (
    this.paidAmountPaise < this.amountPaise
  ) {
    this.paymentStatus = "partially_paid";
  } else {
    this.paymentStatus = "paid";
  }

  // Validate instructor responsibility

  if (
    this.responsibility === "instructor" &&
    !this.instructor
  ) {
    this.invalidate(
      "responsibility",
      "Instructor must be identified first"
    );
  }

  // Validate learner responsibility

  if (
    this.responsibility === "learner" &&
    !this.learner
  ) {
    this.invalidate(
      "responsibility",
      "Learner must be identified first"
    );
  }

  // Validate shared responsibility

  if (
    this.responsibility === "shared" &&
    (!this.instructor || !this.learner)
  ) {
    this.invalidate(
      "responsibility",
      "Both instructor and learner must be identified"
    );
  }

  // Validate lesson identification

  if (
    ["matched", "manually_linked"].includes(
      this.identificationStatus
    ) &&
    !this.lesson
  ) {
    this.invalidate(
      "lesson",
      "Identified lesson is required"
    );
  }

  // Resolved challan must be fully paid

  if (
    this.status === "resolved" &&
    this.paymentStatus !== "paid"
  ) {
    this.invalidate(
      "status",
      "Challan must be fully paid before resolution"
    );
  }

  // Closed challan requires resolution details

  if (
    ["resolved", "dismissed"].includes(this.status)
  ) {
    if (!this.resolutionNote?.trim()) {
      this.invalidate(
        "resolutionNote",
        "Resolution note is required"
      );
    }

    if (!this.resolvedBy || !this.resolvedAt) {
      this.invalidate(
        "status",
        "Resolution details are required"
      );
    }
  }
});

// ================= VIRTUALS =================

challanSchema.virtual("outstandingAmountPaise")
  .get(function () {
    if (this.status === "dismissed") {
      return 0;
    }

    return this.amountPaise - this.paidAmountPaise;
  });

challanSchema.virtual("isOverdue")
  .get(function () {
    return Boolean(
      this.dueDate &&
      this.dueDate < new Date() &&
      this.paymentStatus !== "paid" &&
      !["resolved", "dismissed"].includes(
        this.status
      )
    );
  });

// ================= INDEXES =================

challanSchema.index({
  vehicle: 1,
  violationDateTime: -1,
});

challanSchema.index({
  instructor: 1,
  status: 1,
});

challanSchema.index({
  learner: 1,
  status: 1,
});

challanSchema.index({
  status: 1,
  paymentStatus: 1,
});

challanSchema.index({
  lesson: 1,
});

challanSchema.index({
  dueDate: 1,
  paymentStatus: 1,
});

// ================= EXPORT MODEL =================

const challanModel = mongoose.model(
  "Challan",
  challanSchema
);

export default challanModel;
