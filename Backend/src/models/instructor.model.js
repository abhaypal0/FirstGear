import mongoose from "mongoose";

// ================= WORKING HOURS =================

const workingHoursSchema = new mongoose.Schema(
  {
    startTime: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
    },

    endTime: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
    },
  },
  { _id: false },
);

// ================= LEAVE SCHEMA =================

const leaveSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["sick", "casual", "emergency", "other"],
      required: true,
    },

    startDate: {
      type: Date,
      required: true,
    },

    endDate: {
      type: Date,
      required: true,
    },

    reason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "cancelled"],
      default: "pending",
    },

    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

// ================= INSTRUCTOR SCHEMA =================

const instructorSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    employeeId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },

    gender: {
      type: String,
      enum: ["male", "female", "other"],
      required: true,
    },

    vehicleTypes: {
      type: [
        {
          type: String,
          enum: ["car", "scooter"],
        },
      ],

      required: true,

      validate: {
        validator: (value) =>
          value.length > 0 && new Set(value).size === value.length,

        message: "At least one unique vehicle type is required",
      },
    },

    canTeachSimulator: {
      type: Boolean,
      default: false,
    },

    experienceYears: {
      type: Number,
      min: 0,
      default: 0,
    },

    languages: {
      type: [String],
      default: ["Hindi"],
    },

    // ================= LICENCE =================

    drivingLicence: {
      number: {
        type: String,
        required: true,
        trim: true,
        uppercase: true,
      },

      issueDate: {
        type: Date,
        required: true,
      },

      expiryDate: {
        type: Date,
        required: true,
      },

      verified: {
        type: Boolean,
        default: false,
      },
    },

    // ================= SHIFT =================

    shift: {
      type: String,
      enum: ["morning", "evening", "custom"],
      required: true,
    },

    workingHours: {
      type: workingHoursSchema,
      required: true,
    },

    weeklyOffs: {
      type: [
        {
          type: String,
          enum: [
            "monday",
            "tuesday",
            "wednesday",
            "thursday",
            "friday",
            "saturday",
            "sunday",
          ],
        },
      ],

      default: [],

      validate: {
        validator: (value) => new Set(value).size === value.length,

        message: "Duplicate weekly offs are not allowed",
      },
    },

    // ================= PAYROLL =================

    hourlyRatePaise: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isSafeInteger,
    },

    joiningDate: {
      type: Date,
      default: Date.now,
    },

    status: {
      type: String,
      enum: ["active", "inactive", "suspended"],
      default: "active",
    },

    leaves: {
      type: [leaveSchema],
      default: [],
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },

  {
    timestamps: true,
    optimisticConcurrency: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

// ================= VIRTUALS =================

instructorSchema.virtual("hourlyRate").get(function () {
  return this.hourlyRatePaise / 100;
});

instructorSchema.virtual("isLicenceExpired").get(function () {
  return this.drivingLicence?.expiryDate
    ? this.drivingLicence.expiryDate <= new Date()
    : true;
});

// ================= VALIDATION =================

instructorSchema.pre("validate", function () {
  const hours = this.workingHours;

  if (hours) {
    const { startTime, endTime } = hours;

    if (
      startTime &&
      endTime &&
      (startTime < "06:00" || endTime > "20:00" || startTime >= endTime)
    ) {
      this.invalidate(
        "workingHours",
        "Working hours must be between 06:00 and 20:00",
      );
    }
  }

  const licence = this.drivingLicence;

  if (
    licence?.issueDate &&
    licence?.expiryDate &&
    licence.issueDate >= licence.expiryDate
  ) {
    this.invalidate(
      "drivingLicence.expiryDate",
      "Licence expiry must be after issue date",
    );
  }

  for (const leave of this.leaves || []) {
    if (leave.startDate && leave.endDate && leave.startDate >= leave.endDate) {
      this.invalidate("leaves", "Leave end date must be after start date");
    }
  }
});

// ================= INDEXES =================

instructorSchema.index({
  status: 1,
  vehicleTypes: 1,
  gender: 1,
});

instructorSchema.index({
  status: 1,
  shift: 1,
});

instructorSchema.index({
  "drivingLicence.expiryDate": 1,
});

instructorSchema.index({
  "leaves.startDate": 1,
  "leaves.endDate": 1,
});

const instructorModel = mongoose.model("Instructor", instructorSchema);

export default instructorModel;
