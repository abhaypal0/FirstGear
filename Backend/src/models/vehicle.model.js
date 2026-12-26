import mongoose from "mongoose";

// ================= MAINTENANCE SCHEMA =================

const maintenanceSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["regular_service", "repair", "breakdown", "other"],
      required: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    costPaise: {
      type: Number,
      min: 0,
      default: 0,
      validate: Number.isSafeInteger,
    },

    serviceDate: {
      type: Date,
      default: Date.now,
    },

    nextServiceDate: {
      type: Date,
      default: null,
    },

    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true },
);

// ================= VEHICLE SCHEMA =================

const vehicleSchema = new mongoose.Schema(
  {
    registrationNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },

    vehicleType: {
      type: String,
      enum: ["car", "scooter"],
      required: true,
    },

    brand: {
      type: String,
      required: true,
      trim: true,
    },

    model: {
      type: String,
      required: true,
      trim: true,
    },

    manufacturingYear: {
      type: Number,
      required: true,
      min: 1900,
      validate: {
        validator: (value) =>
          Number.isInteger(value) && value <= new Date().getFullYear() + 1,

        message: "Invalid manufacturing year",
      },
    },

    transmission: {
      type: String,
      enum: ["manual", "automatic"],
      required: true,
    },

    fuelType: {
      type: String,
      enum: ["petrol", "diesel", "cng", "electric", "hybrid"],
      required: true,
    },

    color: {
      type: String,
      trim: true,
      default: "",
    },

    // ================= DOCUMENTS =================

    insurance: {
      policyNumber: {
        type: String,
        required: true,
        trim: true,
      },

      expiryDate: {
        type: Date,
        required: true,
      },
    },

    puc: {
      certificateNumber: {
        type: String,
        trim: true,
        default: "",
      },

      expiryDate: {
        type: Date,
        default: null,
      },
    },

    fitnessCertificate: {
      certificateNumber: {
        type: String,
        trim: true,
        default: "",
      },

      expiryDate: {
        type: Date,
        default: null,
      },
    },

    // ================= VEHICLE USAGE =================

    odometerReading: {
      type: Number,
      min: 0,
      default: 0,
    },

    hasDualControls: {
      type: Boolean,
      default: false,
    },

    // ================= STATUS =================

    status: {
      type: String,
      enum: ["active", "maintenance", "breakdown", "inactive"],
      default: "active",
    },

    breakdownDetails: {
      reason: {
        type: String,
        default: "",
      },

      reportedAt: {
        type: Date,
        default: null,
      },

      reportedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
    },

    maintenanceHistory: {
      type: [maintenanceSchema],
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

// ================= VALIDATION =================

vehicleSchema.pre("validate", function () {
  if (this.fuelType !== "electric" && !this.puc?.expiryDate) {
    this.invalidate("puc.expiryDate", "PUC expiry date is required");
  }

  if (this.vehicleType === "scooter" && this.hasDualControls) {
    this.invalidate(
      "hasDualControls",
      "Dual controls are only supported for cars",
    );
  }
});

// ================= VIRTUALS =================

vehicleSchema.virtual("isInsuranceExpired").get(function () {
  return !this.insurance?.expiryDate || this.insurance.expiryDate <= new Date();
});

vehicleSchema.virtual("isPucExpired").get(function () {
  if (this.fuelType === "electric") {
    return false;
  }

  return !this.puc?.expiryDate || this.puc.expiryDate <= new Date();
});

vehicleSchema.virtual("isFitnessExpired").get(function () {
  if (!this.fitnessCertificate?.expiryDate) {
    return null;
  }

  return this.fitnessCertificate.expiryDate <= new Date();
});

// ================= INDEXES =================

vehicleSchema.index({
  vehicleType: 1,
  status: 1,
});

vehicleSchema.index({
  "insurance.expiryDate": 1,
});

vehicleSchema.index({
  "puc.expiryDate": 1,
});

const vehicleModel = mongoose.model("Vehicle", vehicleSchema);

export default vehicleModel;
