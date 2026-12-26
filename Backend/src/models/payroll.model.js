import mongoose from "mongoose";

// ================= SALARY ADJUSTMENT SCHEMA =================

const adjustmentSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ["bonus", "incentive", "deduction"],
    required: true,
  },

  amountPaise: {
    type: Number,
    required: true,
    min: 1,
    validate: Number.isSafeInteger,
  },

  reason: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500,
  },

  addedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },

  addedAt: {
    type: Date,
    default: Date.now,
  },
});

// ================= PAYROLL SCHEMA =================

const payrollSchema = new mongoose.Schema(
  {
    // ================= INSTRUCTOR =================

    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Instructor",
      required: true,
      immutable: true,
    },

    // ================= PAYROLL PERIOD =================

    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
      validate: Number.isInteger,
      immutable: true,
    },

    year: {
      type: Number,
      required: true,
      min: 2000,
      max: 9999,
      validate: Number.isInteger,
      immutable: true,
    },

    periodStart: {
      type: Date,
      required: true,
      immutable: true,
    },

    periodEnd: {
      type: Date,
      required: true,
      immutable: true,
    },

    // ================= LESSON SUMMARY =================

    lessonSummary: {
      totalLessons: {
        type: Number,
        default: 0,
        min: 0,
        validate: Number.isSafeInteger,
      },

      completedLessons: {
        type: Number,
        default: 0,
        min: 0,
        validate: Number.isSafeInteger,
      },

      cancelledLessons: {
        type: Number,
        default: 0,
        min: 0,
        validate: Number.isSafeInteger,
      },

      totalWorkingMinutes: {
        type: Number,
        default: 0,
        min: 0,
        validate: Number.isSafeInteger,
      },
    },

    // ================= COMPLETED LESSON REFERENCES =================

    completedLessons: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Lesson",
      },
    ],

    // ================= ATTENDANCE SUMMARY =================

    attendanceSummary: {
      workingDays: {
        type: Number,
        default: 0,
        min: 0,
        max: 31,
        validate: Number.isInteger,
      },

      approvedLeaveDays: {
        type: Number,
        default: 0,
        min: 0,
        max: 31,
        validate: Number.isInteger,
      },

      weeklyOffDays: {
        type: Number,
        default: 0,
        min: 0,
        max: 31,
        validate: Number.isInteger,
      },
    },

    // ================= SALARY RATE =================

    hourlyRatePaise: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isSafeInteger,
    },

    // ================= SALARY BREAKDOWN =================

    baseSalaryPaise: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },

    totalBonusPaise: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },

    totalIncentivePaise: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },

    totalDeductionPaise: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },

    grossSalaryPaise: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },

    netSalaryPaise: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },

    // ================= BONUS & DEDUCTIONS =================

    adjustments: {
      type: [adjustmentSchema],
      default: [],
    },

    // ================= PAYROLL STATUS =================

    status: {
      type: String,
      enum: ["draft", "approved", "paid", "cancelled"],
      default: "draft",
    },

    // ================= GENERATION DETAILS =================

    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    generatedAt: {
      type: Date,
      default: Date.now,
    },

    // ================= APPROVAL DETAILS =================

    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    approvedAt: {
      type: Date,
      default: null,
    },

    // ================= PAYMENT DETAILS =================

    payment: {
      amountPaise: {
        type: Number,
        default: 0,
        min: 0,
        validate: Number.isSafeInteger,
      },

      paymentMethod: {
        type: String,
        enum: ["bank_transfer", "upi", "cash", "cheque"],
        default: null,
      },

      transactionReference: {
        type: String,
        trim: true,
        default: "",
      },

      paidAt: {
        type: Date,
        default: null,
      },

      paidBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
    },

    // ================= CANCELLATION DETAILS =================

    cancellation: {
      reason: {
        type: String,
        trim: true,
        default: "",
      },

      cancelledBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },

      cancelledAt: {
        type: Date,
        default: null,
      },
    },

    // ================= ADDITIONAL REMARKS =================

    remarks: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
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
  },
);

// ================= SALARY CALCULATION =================

payrollSchema.pre("validate", function () {
  if (this.periodEnd <= this.periodStart) {
    this.invalidate(
      "periodEnd",
      "Payroll period end must be after period start",
    );
  }

  if (this.lessonSummary.completedLessons > this.lessonSummary.totalLessons) {
    this.invalidate(
      "lessonSummary.completedLessons",
      "Completed lessons cannot exceed total lessons",
    );
  }

  if (this.lessonSummary.completedLessons !== this.completedLessons.length) {
    this.invalidate(
      "completedLessons",
      "Completed lesson count does not match lesson references",
    );
  }

  const uniqueLessons = new Set(
    this.completedLessons.map((id) => id.toString()),
  );

  if (uniqueLessons.size !== this.completedLessons.length) {
    this.invalidate(
      "completedLessons",
      "Duplicate completed lessons are not allowed",
    );
  }

  // Calculate base salary

  this.baseSalaryPaise = Math.round(
    (this.lessonSummary.totalWorkingMinutes * this.hourlyRatePaise) / 60,
  );

  // Calculate bonuses

  this.totalBonusPaise = this.adjustments
    .filter((item) => item.type === "bonus")
    .reduce((total, item) => total + item.amountPaise, 0);

  // Calculate incentives

  this.totalIncentivePaise = this.adjustments
    .filter((item) => item.type === "incentive")
    .reduce((total, item) => total + item.amountPaise, 0);

  // Calculate deductions

  this.totalDeductionPaise = this.adjustments
    .filter((item) => item.type === "deduction")
    .reduce((total, item) => total + item.amountPaise, 0);

  // Calculate gross salary

  this.grossSalaryPaise =
    this.baseSalaryPaise + this.totalBonusPaise + this.totalIncentivePaise;

  // Validate deductions

  if (this.totalDeductionPaise > this.grossSalaryPaise) {
    this.invalidate(
      "totalDeductionPaise",
      "Deductions cannot exceed gross salary",
    );
  }

  // Calculate net salary

  this.netSalaryPaise = this.grossSalaryPaise - this.totalDeductionPaise;

  // Validate approval details

  if (["approved", "paid"].includes(this.status)) {
    if (!this.approvedBy || !this.approvedAt) {
      this.invalidate("status", "Approval details are required");
    }
  }

  // Validate payment details

  if (this.status === "paid") {
    if (
      !this.payment.paidBy ||
      !this.payment.paidAt ||
      !this.payment.paymentMethod
    ) {
      this.invalidate("payment", "Complete payment details are required");
    }

    if (this.payment.amountPaise !== this.netSalaryPaise) {
      this.invalidate(
        "payment.amountPaise",
        "Payment amount must match net salary",
      );
    }

    if (
      this.payment.paymentMethod !== "cash" &&
      !this.payment.transactionReference
    ) {
      this.invalidate(
        "payment.transactionReference",
        "Payment reference is required",
      );
    }
  }

  // Validate cancellation details

  if (this.status === "cancelled") {
    if (
      !this.cancellation.reason ||
      !this.cancellation.cancelledBy ||
      !this.cancellation.cancelledAt
    ) {
      this.invalidate(
        "cancellation",
        "Complete cancellation details are required",
      );
    }
  }
});

// ================= VIRTUAL PROPERTIES =================

payrollSchema.virtual("totalWorkingHours").get(function () {
  return Number((this.lessonSummary.totalWorkingMinutes / 60).toFixed(2));
});

payrollSchema.virtual("baseSalary").get(function () {
  return this.baseSalaryPaise / 100;
});

payrollSchema.virtual("grossSalary").get(function () {
  return this.grossSalaryPaise / 100;
});

payrollSchema.virtual("netSalary").get(function () {
  return this.netSalaryPaise / 100;
});

// ================= DATABASE INDEXES =================

// Prevent duplicate monthly payroll

payrollSchema.index(
  {
    instructor: 1,
    year: 1,
    month: 1,
  },
  {
    unique: true,
  },
);

// Monthly payroll filtering

payrollSchema.index({
  year: 1,
  month: 1,
  status: 1,
});

// Instructor salary history

payrollSchema.index({
  instructor: 1,
  status: 1,
  year: -1,
  month: -1,
});

// Payment history

payrollSchema.index({
  "payment.paidAt": -1,
});

// ================= EXPORT MODEL =================

const payrollModel = mongoose.model("Payroll", payrollSchema);

export default payrollModel;
