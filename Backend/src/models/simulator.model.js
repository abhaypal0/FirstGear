import mongoose from "mongoose";

// ================= CONSTANTS =================

export const SIMULATOR_TYPES = ["car", "scooter", "multi_vehicle"];

export const SIMULATOR_STATUSES = [
  "available",
  "maintenance",
  "out_of_service",
  "retired",
];

export const SIMULATOR_TRANSMISSIONS = [
  "manual",
  "automatic",
  "both",
  "not_applicable",
];

// ================= MAINTENANCE SCHEMA =================

const maintenanceSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: [
        "routine",
        "repair",
        "inspection",
        "software_update",
        "hardware_upgrade",
      ],
      required: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },

    status: {
      type: String,
      enum: ["scheduled", "in_progress", "completed", "cancelled"],
      default: "scheduled",
    },

    scheduledAt: {
      type: Date,
      required: true,
    },

    startedAt: {
      type: Date,
      default: null,
    },

    completedAt: {
      type: Date,
      default: null,
    },

    costPaise: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Maintenance cost must be integer paise",
      },
    },

    technicianName: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "",
    },

    remarks: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    completedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// ================= STATUS HISTORY SCHEMA =================

const statusHistorySchema = new mongoose.Schema(
  {
    previousStatus: {
      type: String,
      enum: SIMULATOR_STATUSES,
      default: null,
    },

    newStatus: {
      type: String,
      enum: SIMULATOR_STATUSES,
      required: true,
    },

    reason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: false,
  },
);

// ================= SIMULATOR SCHEMA =================

const simulatorSchema = new mongoose.Schema(
  {
    // ================= BASIC INFORMATION =================

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    simulatorCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 50,
      immutable: true,
    },

    simulatorType: {
      type: String,
      enum: SIMULATOR_TYPES,
      required: true,
    },

    manufacturer: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "",
    },

    modelName: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "",
    },

    serialNumber: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 100,
      default: "",
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    // ================= LOCATION =================

    location: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    roomNumber: {
      type: String,
      trim: true,
      maxlength: 50,
      default: "",
    },

    // ================= SPECIFICATIONS =================

    specifications: {
      transmission: {
        type: String,
        enum: SIMULATOR_TRANSMISSIONS,
        default: "not_applicable",
      },

      hasSteeringWheel: {
        type: Boolean,
        default: false,
      },

      hasPedals: {
        type: Boolean,
        default: false,
      },

      hasGearShifter: {
        type: Boolean,
        default: false,
      },

      hasHandlebar: {
        type: Boolean,
        default: false,
      },

      hasVRSupport: {
        type: Boolean,
        default: false,
      },

      hasMotionPlatform: {
        type: Boolean,
        default: false,
      },

      screenCount: {
        type: Number,
        default: 1,
        min: 1,
        max: 10,
        validate: {
          validator: Number.isInteger,
          message: "Screen count must be an integer",
        },
      },

      softwareVersion: {
        type: String,
        trim: true,
        maxlength: 100,
        default: "",
      },
    },

    // ================= SUPPORTED SCENARIOS =================

    supportedScenarios: [
      {
        type: String,
        enum: [
          "basic_controls",
          "gear_shifting",
          "city_driving",
          "highway_driving",
          "parking",
          "reverse_driving",
          "hill_start",
          "traffic_signals",
          "night_driving",
          "rain_driving",
          "emergency_braking",
          "hazard_perception",
          "lane_changing",
          "roundabout",
          "defensive_driving",
          "licence_test_practice",
        ],
      },
    ],

    // ================= OPERATIONAL STATUS =================

    status: {
      type: String,
      enum: SIMULATOR_STATUSES,
      default: "available",
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    statusReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    // ================= SESSION CONFIGURATION =================

    defaultSessionDurationMinutes: {
      type: Number,
      default: 30,
      min: 15,
      max: 180,
      validate: {
        validator: Number.isInteger,
        message: "Session duration must be an integer",
      },
    },

    bufferMinutes: {
      type: Number,
      default: 5,
      min: 0,
      max: 60,
      validate: {
        validator: Number.isInteger,
        message: "Buffer minutes must be an integer",
      },
    },

    // ================= PURCHASE INFORMATION =================

    purchaseDate: {
      type: Date,
      default: null,
    },

    installationDate: {
      type: Date,
      default: null,
    },

    purchaseCostPaise: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Purchase cost must be integer paise",
      },
    },

    warrantyExpiryDate: {
      type: Date,
      default: null,
    },

    // ================= MAINTENANCE =================

    lastMaintenanceDate: {
      type: Date,
      default: null,
    },

    nextMaintenanceDate: {
      type: Date,
      default: null,
    },

    maintenanceHistory: {
      type: [maintenanceSchema],
      default: [],
    },

    // ================= STATUS HISTORY =================

    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },

    // ================= AUDIT INFORMATION =================

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    lastUpdatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    retiredAt: {
      type: Date,
      default: null,
    },

    retiredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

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

// ================= SCHEMA VALIDATION =================

simulatorSchema.pre("validate", function () {
  // Installation cannot precede purchase

  if (
    this.purchaseDate &&
    this.installationDate &&
    this.installationDate < this.purchaseDate
  ) {
    this.invalidate(
      "installationDate",
      "Installation date cannot precede purchase date",
    );
  }

  // Warranty expiry validation

  if (
    this.purchaseDate &&
    this.warrantyExpiryDate &&
    this.warrantyExpiryDate < this.purchaseDate
  ) {
    this.invalidate(
      "warrantyExpiryDate",
      "Warranty expiry cannot precede purchase date",
    );
  }

  // Maintenance date validation

  if (
    this.lastMaintenanceDate &&
    this.nextMaintenanceDate &&
    this.nextMaintenanceDate < this.lastMaintenanceDate
  ) {
    this.invalidate(
      "nextMaintenanceDate",
      "Next maintenance cannot precede last maintenance",
    );
  }

  // Remove duplicate training scenarios

  this.supportedScenarios = [...new Set(this.supportedScenarios)];

  // Validate maintenance records

  let activeMaintenanceCount = 0;

  for (const record of this.maintenanceHistory) {
    if (record.status === "in_progress") {
      activeMaintenanceCount++;

      if (!record.startedAt) {
        this.invalidate(
          "maintenanceHistory",
          "Active maintenance requires a start date",
        );
      }
    }

    if (record.status === "completed") {
      if (!record.startedAt || !record.completedAt || !record.completedBy) {
        this.invalidate(
          "maintenanceHistory",
          "Completed maintenance requires start date, completion date and completedBy",
        );
      }
    }

    if (
      record.startedAt &&
      record.completedAt &&
      record.completedAt < record.startedAt
    ) {
      this.invalidate(
        "maintenanceHistory",
        "Maintenance completion cannot precede its start",
      );
    }

    if (record.status === "cancelled" && !record.cancellationReason?.trim()) {
      this.invalidate(
        "maintenanceHistory",
        "Cancelled maintenance requires a reason",
      );
    }
  }

  // Prevent simultaneous active maintenance records

  if (activeMaintenanceCount > 1) {
    this.invalidate(
      "maintenanceHistory",
      "Only one maintenance record can be in progress",
    );
  }

  // Active maintenance must match simulator status

  if (activeMaintenanceCount > 0 && this.status !== "maintenance") {
    this.invalidate(
      "status",
      "Simulator must be under maintenance while maintenance is in progress",
    );
  }

  // Retired simulator validation

  if (this.status === "retired") {
    this.isActive = false;

    if (!this.retiredAt || !this.retiredBy) {
      this.invalidate(
        "status",
        "Retired simulator requires retirement details",
      );
    }
  }

  // Reason required for unavailable simulators

  if (
    ["maintenance", "out_of_service", "retired"].includes(this.status) &&
    !this.statusReason?.trim()
  ) {
    this.invalidate("statusReason", "Status change reason is required");
  }
});

// ================= VIRTUAL FIELDS =================

// Operational availability

simulatorSchema.virtual("isOperational").get(function () {
  return this.isActive && this.status === "available";
});

// Warranty status

simulatorSchema.virtual("isUnderWarranty").get(function () {
  if (!this.warrantyExpiryDate) {
    return false;
  }

  return this.warrantyExpiryDate >= new Date();
});

// Maintenance due status

simulatorSchema.virtual("isMaintenanceDue").get(function () {
  if (!this.nextMaintenanceDate || this.status === "retired") {
    return false;
  }

  return this.nextMaintenanceDate <= new Date();
});

// Days until maintenance

simulatorSchema.virtual("daysUntilMaintenance").get(function () {
  if (!this.nextMaintenanceDate) {
    return null;
  }

  const difference = this.nextMaintenanceDate.getTime() - Date.now();

  return Math.ceil(difference / (1000 * 60 * 60 * 24));
});

// Total completed maintenance records

simulatorSchema.virtual("totalMaintenanceCount").get(function () {
  return this.maintenanceHistory.filter(
    (record) => record.status === "completed",
  ).length;
});

// Total completed maintenance cost

simulatorSchema.virtual("totalMaintenanceCostPaise").get(function () {
  return this.maintenanceHistory
    .filter((record) => record.status === "completed")
    .reduce((total, record) => total + record.costPaise, 0);
});

// Maintenance cost in rupees

simulatorSchema.virtual("totalMaintenanceCost").get(function () {
  return this.totalMaintenanceCostPaise / 100;
});

// Purchase cost in rupees

simulatorSchema.virtual("purchaseCost").get(function () {
  return this.purchaseCostPaise / 100;
});

// ================= DATABASE INDEXES =================

simulatorSchema.index({
  simulatorType: 1,
  status: 1,
  isActive: 1,
});

simulatorSchema.index({
  location: 1,
  status: 1,
});

simulatorSchema.index({
  nextMaintenanceDate: 1,
  status: 1,
});

simulatorSchema.index({
  warrantyExpiryDate: 1,
});

simulatorSchema.index(
  {
    serialNumber: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      serialNumber: {
        $gt: "",
      },
    },
  },
);

// ================= CREATE MODEL =================

const simulatorModel = mongoose.model("Simulator", simulatorSchema);

export default simulatorModel;
