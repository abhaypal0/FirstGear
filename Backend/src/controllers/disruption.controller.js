
import mongoose from "mongoose";

import disruptionModel from "../models/disruption.model.js";

import asyncHandler from "../utils/asyncHandler.js";

import { fail } from "../utils/slot.utils.js";

import {
  recoverDisruption,
  respondToDisruption,
  getPrioritySlots,
  priorityReschedule,
} from "../services/disruption.service.js";

// ================= GET ALL DISRUPTIONS =================

export const getAllDisruptions = asyncHandler(
  async (req, res) => {
    const { status, type } = req.query;

    const filter = {};

    if (status) {
      if (
        ![
          "pending",
          "awaiting_consent",
          "awaiting_reschedule",
          "resolved",
          "cancelled",
        ].includes(status)
      ) {
        fail(400, "Invalid disruption status");
      }

      filter.status = status;
    }

    if (type) {
      if (
        ![
          "vehicle_breakdown",
          "instructor_sickness",
        ].includes(type)
      ) {
        fail(400, "Invalid disruption type");
      }

      filter.type = type;
    }

    const disruptions = await disruptionModel
      .find(filter)
      .populate("learner", "name phone")
      .populate("lesson", "startTime endTime status disruptionStatus")
      .populate("originalInstructor", "employeeId gender")
      .populate("originalVehicle", "registrationNumber brand model")
      .populate("proposedInstructor", "employeeId gender")
      .populate("proposedVehicle", "registrationNumber brand model")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: disruptions.length,
      disruptions,
    });
  }
);

// ================= LEARNER DISRUPTIONS =================

export const getMyDisruptions = asyncHandler(
  async (req, res) => {
    const disruptions = await disruptionModel
      .find({
        learner: req.user.id,
      })
      .select("-reportedBy")
      .populate("lesson", "startTime endTime status disruptionStatus")
      .populate({
        path: "proposedInstructor",
        select: "user gender employeeId",
        populate: {
          path: "user",
          select: "name",
        },
      })
      .populate(
        "proposedVehicle",
        "registrationNumber brand model"
      )
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: disruptions.length,
      disruptions,
    });
  }
);

// ================= GET DISRUPTION BY ID =================

export const getDisruptionById = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    if (!mongoose.isObjectIdOrHexString(id)) {
      fail(400, "Invalid disruption ID");
    }

    const disruption = await disruptionModel.findById(id);

    if (!disruption) {
      fail(404, "Disruption not found");
    }

    const isStaff = ["owner", "admin"].includes(
      req.user.role
    );

    if (
      !isStaff &&
      (
        req.user.role !== "learner" ||
        disruption.learner.toString() !==
          req.user.id.toString()
      )
    ) {
      fail(403, "Access denied");
    }

    await disruption.populate([
      {
        path: "lesson",
        select: "startTime endTime status disruptionStatus",
      },
      {
        path: "originalInstructor",
        select: "employeeId gender",
      },
      {
        path: "originalVehicle",
        select: "registrationNumber brand model",
      },
      {
        path: "proposedInstructor",
        select: "user employeeId gender",
        populate: {
          path: "user",
          select: "name",
        },
      },
      {
        path: "proposedVehicle",
        select: "registrationNumber brand model",
      },
    ]);

    const data = disruption.toObject();

    if (!isStaff) {
      delete data.reportedBy;
    }

    res.status(200).json({
      success: true,
      disruption: data,
    });
  }
);

// ================= LEARNER CONSENT =================

export const updateDisruptionConsent = asyncHandler(
  async (req, res) => {
    const { id } = req.params;
    const { accepted } = req.body;

    const result = await respondToDisruption({
      disruptionId: id,
      accepted,
      user: req.user,
    });

    res.status(200).json({
      success: true,
      message: "Consent processed successfully",
      ...result,
    });
  }
);

// ================= PRIORITY SLOTS =================

export const getAvailablePrioritySlots = asyncHandler(
  async (req, res) => {
    const { id } = req.params;
    const { date } = req.query;

    const slots = await getPrioritySlots({
      disruptionId: id,
      date,
      user: req.user,
    });

    res.status(200).json({
      success: true,
      count: slots.length,
      slots,
    });
  }
);

// ================= PRIORITY RESCHEDULING =================

export const rescheduleDisruptedLesson = asyncHandler(
  async (req, res) => {
    const { id } = req.params;
    const { startTime } = req.body;

    const result = await priorityReschedule({
      disruptionId: id,
      startTime,
      user: req.user,
    });

    res.status(200).json({
      success: true,
      message: "Disrupted lesson rescheduled successfully",
      ...result,
    });
  }
);

// ================= RETRY RECOVERY =================

export const retryDisruptionRecovery = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const result = await recoverDisruption({
      disruptionId: id,
      user: req.user,
    });

    res.status(200).json({
      success: true,
      message: "Recovery attempt completed",
      ...result,
    });
  }
);
