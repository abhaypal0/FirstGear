import mongoose from "mongoose";
import vehicleModel from "../models/vehicle.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { handleResourceDisruption } from "../services/disruption.service.js";
// ================= ERROR HELPER =================

const fail = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.status = statusCode;
  throw error;
};

// ================= FIND VEHICLE HELPER =================

const findVehicle = async (id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    fail(400, "Invalid vehicle ID");
  }

  const vehicle = await vehicleModel.findById(id);

  if (!vehicle) {
    fail(404, "Vehicle not found");
  }

  return vehicle;
};

// ================= CREATE VEHICLE =================

export const createVehicle = asyncHandler(async (req, res) => {
  const {
    registrationNumber,
    vehicleType,
    brand,
    model,
    manufacturingYear,
    transmission,
    fuelType,
    color,
    insurance,
    puc,
    fitnessCertificate,
    odometerReading,
    hasDualControls,
  } = req.body;

  if (!registrationNumber?.trim()) {
    fail(400, "Registration number is required");
  }

  const existingVehicle = await vehicleModel.findOne({
    registrationNumber: registrationNumber.trim().toUpperCase(),
  });

  if (existingVehicle) {
    fail(409, "Vehicle already exists");
  }

  const vehicle = await vehicleModel.create({
    registrationNumber,
    vehicleType,
    brand,
    model,
    manufacturingYear,
    transmission,
    fuelType,
    color,
    insurance,
    puc,
    fitnessCertificate,
    odometerReading,
    hasDualControls,
    createdBy: req.user.id,
  });

  res.status(201).json({
    success: true,
    message: "Vehicle created successfully",
    vehicle,
  });
});

// ================= GET ALL VEHICLES =================

export const getAllVehicles = asyncHandler(async (req, res) => {
  const { vehicleType, status, transmission } = req.query;

  const filter = {};

  if (vehicleType) filter.vehicleType = vehicleType;
  if (status) filter.status = status;
  if (transmission) filter.transmission = transmission;

  const vehicles = await vehicleModel
    .find(filter)
    .select("-maintenanceHistory")
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: vehicles.length,
    vehicles,
  });
});

// ================= GET VEHICLE BY ID =================

export const getVehicleById = asyncHandler(async (req, res) => {
  const vehicle = await findVehicle(req.params.id);

  res.status(200).json({
    success: true,
    vehicle,
  });
});

// ================= UPDATE VEHICLE =================

export const updateVehicle = asyncHandler(async (req, res) => {
  const vehicle = await findVehicle(req.params.id);

  const allowedFields = [
    "registrationNumber",
    "brand",
    "model",
    "manufacturingYear",
    "transmission",
    "fuelType",
    "color",
    "insurance",
    "puc",
    "fitnessCertificate",
    "hasDualControls",
  ];

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      vehicle[field] = req.body[field];
    }
  });

  await vehicle.save();

  res.status(200).json({
    success: true,
    message: "Vehicle updated successfully",
    vehicle,
  });
});

// ================= UPDATE VEHICLE STATUS =================

export const updateVehicleStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  const allowedStatuses = ["active", "maintenance", "breakdown", "inactive"];

  if (!allowedStatuses.includes(status)) {
    fail(400, "Invalid vehicle status");
  }

  if (status === "breakdown") {
    fail(400, "Use the breakdown reporting API");
  }

  const vehicle = await findVehicle(req.params.id);

  if (status === "active") {
    if (
      vehicle.isInsuranceExpired ||
      vehicle.isPucExpired ||
      vehicle.isFitnessExpired
    ) {
      fail(400, "Vehicle documents have expired");
    }

    vehicle.breakdownDetails = {
      reason: "",
      reportedAt: null,
      reportedBy: null,
    };
  }

  vehicle.status = status;

  await vehicle.save();

  res.status(200).json({
    success: true,
    message: "Vehicle status updated successfully",
    vehicle,
  });
});

// ================= UPDATE ODOMETER =================

export const updateOdometer = asyncHandler(async (req, res) => {
  const { odometerReading } = req.body;

  if (
    typeof odometerReading !== "number" ||
    !Number.isFinite(odometerReading) ||
    odometerReading < 0
  ) {
    fail(400, "Invalid odometer reading");
  }

  const vehicle = await findVehicle(req.params.id);

  if (odometerReading < vehicle.odometerReading) {
    fail(400, "New reading cannot be less than previous reading");
  }

  vehicle.odometerReading = odometerReading;

  await vehicle.save();

  res.status(200).json({
    success: true,
    message: "Odometer updated successfully",
    vehicle,
  });
});

// ================= ADD MAINTENANCE RECORD =================

export const addMaintenanceRecord = asyncHandler(async (req, res) => {
  const {
    type,
    description,
    cost = 0,
    serviceDate,
    nextServiceDate,
  } = req.body;

  if (
    typeof cost !== "number" ||
    !Number.isFinite(cost) ||
    cost < 0 ||
    !Number.isSafeInteger(Math.round(cost * 100)) ||
    Math.abs(cost * 100 - Math.round(cost * 100)) > 0.000001
  ) {
    fail(400, "Invalid maintenance cost");
  }

  const vehicle = await findVehicle(req.params.id);

  const servicedAt = serviceDate ? new Date(serviceDate) : new Date();

  const nextService = nextServiceDate ? new Date(nextServiceDate) : null;

  if (
    Number.isNaN(servicedAt.getTime()) ||
    (nextService && Number.isNaN(nextService.getTime()))
  ) {
    fail(400, "Invalid service date");
  }

  if (nextService && nextService <= servicedAt) {
    fail(400, "Next service date must be after service date");
  }

  vehicle.maintenanceHistory.push({
    type,
    description,
    costPaise: Math.round(cost * 100),
    serviceDate: servicedAt,
    nextServiceDate: nextService,
    recordedBy: req.user.id,
  });

  await vehicle.save();

  res.status(201).json({
    success: true,
    message: "Maintenance record added successfully",
    vehicle,
  });
});

// ================= REPORT BREAKDOWN =================


export const reportBreakdown = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;

  if (!mongoose.isObjectIdOrHexString(id)) {
    fail(400, "Invalid vehicle ID");
  }

  if (typeof reason !== "string" || !reason.trim()) {
    fail(400, "Breakdown reason is required");
  }

  const vehicle = await vehicleModel.findById(id);

  if (!vehicle) {
    fail(404, "Vehicle not found");
  }

  // Mark vehicle unavailable

  vehicle.status = "breakdown";

  vehicle.breakdownDetails = {
    reason: reason.trim(),
    reportedAt: new Date(),
    reportedBy: req.user.id,
  };

  await vehicle.save();

  // Recover affected lessons

  const recovery = await handleResourceDisruption({
    type: "vehicle_breakdown",
    resourceId: vehicle._id,
    reason: reason.trim(),
    reportedBy: req.user.id,
    startDate: vehicle.breakdownDetails.reportedAt,
  });

  res.status(200).json({
    success: true,
    message: "Vehicle breakdown reported successfully",
    vehicle,
    recovery,
  });
});


// ================= GET AVAILABLE VEHICLES =================

export const getAvailableVehicles = asyncHandler(async (req, res) => {
  const { vehicleType, transmission } = req.query;

  const now = new Date();

  const filter = {
    status: "active",

    "insurance.expiryDate": {
      $gt: now,
    },

    $and: [
      {
        $or: [
          { fuelType: "electric" },
          {
            "puc.expiryDate": {
              $gt: now,
            },
          },
        ],
      },
      {
        $or: [
          { "fitnessCertificate.expiryDate": null },
          {
            "fitnessCertificate.expiryDate": {
              $gt: now,
            },
          },
        ],
      },
    ],
  };

  if (vehicleType) filter.vehicleType = vehicleType;
  if (transmission) filter.transmission = transmission;

  const vehicles = await vehicleModel
    .find(filter)
    .select(
      "registrationNumber vehicleType brand model transmission fuelType hasDualControls status",
    );

  res.status(200).json({
    success: true,
    count: vehicles.length,
    bookingConflictChecked: false,
    vehicles,
  });
});

// ================= GET VEHICLE STATISTICS =================

export const getVehicleStats = asyncHandler(async (req, res) => {
  const vehicles = await vehicleModel.find();

  const stats = {
    total: vehicles.length,

    cars: vehicles.filter((v) => v.vehicleType === "car").length,

    scooters: vehicles.filter((v) => v.vehicleType === "scooter").length,

    active: vehicles.filter((v) => v.status === "active").length,

    maintenance: vehicles.filter((v) => v.status === "maintenance").length,

    breakdown: vehicles.filter((v) => v.status === "breakdown").length,

    inactive: vehicles.filter((v) => v.status === "inactive").length,

    expiredInsurance: vehicles.filter((v) => v.isInsuranceExpired).length,

    expiredPuc: vehicles.filter((v) => v.isPucExpired).length,

    expiredFitness: vehicles.filter((v) => v.isFitnessExpired).length,

    available: vehicles.filter(
      (v) =>
        v.status === "active" &&
        !v.isInsuranceExpired &&
        !v.isPucExpired &&
        !v.isFitnessExpired,
    ).length,
  };

  res.status(200).json({
    success: true,
    stats,
  });
});
