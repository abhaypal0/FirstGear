
import mongoose from "mongoose";

// ================= COURSE SNAPSHOT =================

const courseSnapshotSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },

    vehicleType: {
      type: String,
      enum: ["car", "scooter"],
      required: true,
    },

    pricingType: {
      type: String,
      enum: ["package", "per_lesson"],
      required: true,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    lessonCount: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },

    durationMins: {
      type: Number,
      required: true,
      enum: [30, 45, 60],
    },

    simulatorSessions: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isInteger,
    },

    includesHomePickup: {
      type: Boolean,
      default: false,
    },

    includesTheory: {
      type: Boolean,
      default: false,
    },

    includesRoadSignsClass: {
      type: Boolean,
      default: false,
    },

    includesRtoAssistance: {
      type: Boolean,
      default: false,
    },

    includesTestDayVehicle: {
      type: Boolean,
      default: false,
    },

    requiresDrivingLicence: {
      type: Boolean,
      default: false,
    },

    govtRtoFee: {
      type: Number,
      default: 0,
      min: 0,
    },

    extraLessonRate: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);


// ================= CREDIT SCHEMA =================

const creditField = () => ({
  type: Number,
  default: 0,
  min: 0,
  validate: Number.isInteger,
});

const creditSchema = new mongoose.Schema(
  {
    total: creditField(),

    available: creditField(),

    reserved: creditField(),

    completed: creditField(),

    forfeited: creditField(),
  },
  { _id: false }
);


// ================= ENROLLMENT SCHEMA =================

const enrollmentSchema = new mongoose.Schema(
  {
    enrollmentNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    learner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },

    lead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lead",
      default: null,
    },

    courseSnapshot: {
      type: courseSnapshotSchema,
      required: true,
      immutable: true,
    },

    // ================= LESSON CREDITS =================

    practicalCredits: {
      type: creditSchema,
      required: true,
    },

    simulatorCredits: {
      type: creditSchema,
      required: true,
    },

    theoryCompleted: {
      type: Boolean,
      default: false,
    },

    roadSignsCompleted: {
      type: Boolean,
      default: false,
    },

    // ================= FINANCIAL DETAILS =================
    // All monetary amounts below are stored in paise.

    courseFeePaise: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isSafeInteger,
    },

    discountPaise: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },

    totalFeePaise: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isSafeInteger,
    },

    paidAmountPaise: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },

    paymentStatus: {
      type: String,
      enum: ["unpaid", "partial", "paid"],
      default: "unpaid",
    },

    // ================= LEARNER DETAILS =================

    pickupAddress: {
      type: String,
      trim: true,
      default: "",
    },

    emergencyContact: {
      name: {
        type: String,
        trim: true,
        default: "",
      },

      phone: {
        type: String,
        trim: true,
        default: "",
      },

      relationship: {
        type: String,
        trim: true,
        default: "",
      },
    },

    drivingLicenceVerified: {
      type: Boolean,
      default: false,
    },

    // ================= ENROLLMENT LIFECYCLE =================

    status: {
      type: String,
      enum: [
        "pending",
        "active",
        "on_hold",
        "completed",
        "cancelled",
      ],
      default: "pending",
    },

    enrolledAt: {
      type: Date,
      default: Date.now,
    },

    activatedAt: {
      type: Date,
      default: null,
    },

    completedAt: {
      type: Date,
      default: null,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    cancellationReason: {
      type: String,
      trim: true,
      default: "",
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);


// ================= VIRTUAL FIELDS =================

enrollmentSchema.virtual("dueAmountPaise").get(function () {
  return this.totalFeePaise - this.paidAmountPaise;
});

enrollmentSchema.virtual("progressPercentage").get(function () {
  const total = this.practicalCredits?.total || 0;

  if (!total) return 0;

  return Number(
    (
      (this.practicalCredits.completed / total) *
      100
    ).toFixed(2)
  );
});


// ================= VALIDATION =================

enrollmentSchema.pre("validate", function () {
  const creditTypes = [
    "practicalCredits",
    "simulatorCredits",
  ];

  for (const type of creditTypes) {
    const credits = this[type];

    if (!credits) continue;

    const sum =
      credits.available +
      credits.reserved +
      credits.completed +
      credits.forfeited;

    if (credits.total !== sum) {
      this.invalidate(
        type,
        "Lesson credit balance is inconsistent"
      );
    }
  }

  if (this.paidAmountPaise > this.totalFeePaise) {
    this.invalidate(
      "paidAmountPaise",
      "Paid amount cannot exceed total fee"
    );
  }

  if (this.discountPaise > this.courseFeePaise) {
    this.invalidate(
      "discountPaise",
      "Discount cannot exceed course fee"
    );
  }

  if (this.paidAmountPaise === this.totalFeePaise) {
    this.paymentStatus = "paid";
  } else if (this.paidAmountPaise > 0) {
    this.paymentStatus = "partial";
  } else {
    this.paymentStatus = "unpaid";
  }
});


// ================= INDEXES =================

enrollmentSchema.index({
  learner: 1,
  status: 1,
});

enrollmentSchema.index({
  course: 1,
  status: 1,
});

enrollmentSchema.index({
  paymentStatus: 1,
  status: 1,
});

enrollmentSchema.index({
  enrolledAt: -1,
});

// Prevent duplicate conversion of the same lead

enrollmentSchema.index(
  { lead: 1 },
  {
    unique: true,
    partialFilterExpression: {
      lead: { $type: "objectId" },
    },
  }
);

const enrollmentModel = mongoose.model(
  "Enrollment",
  enrollmentSchema
);

export default enrollmentModel;
