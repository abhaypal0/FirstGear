
import { asyncHandler } from "../utils/asyncHandler.js";

import { fail } from "../utils/slot.utils.js";

import {
  previewChallanMatch,
  createChallan,
  getAllChallans,
  getChallanById,
  retryChallanIdentification,
  manuallyLinkLesson,
  assignChallanResponsibility,
  updateChallanDetails,
  recordChallanPayment,
  disputeChallan,
  resolveChallan,
  dismissChallan,
  getChallanStats,
} from "../services/challan.service.js";

// ================= PREVIEW CHALLAN MATCH =================

export const previewMatch = asyncHandler(
  async (req, res) => {
    const {
      registrationNumber,
      violationDateTime,
    } = req.body;

    const result = await previewChallanMatch({
      registrationNumber,
      violationDateTime,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Challan identification completed",
      ...result,
    });
  }
);

// ================= REGISTER CHALLAN =================

export const registerChallan = asyncHandler(
  async (req, res) => {
    const {
      challanNumber,
      registrationNumber,
      violationType,
      violationDateTime,
      location,
      description,
      amountPaise,
      dueDate,
    } = req.body;

    const challan = await createChallan({
      challanNumber,
      registrationNumber,
      violationType,
      violationDateTime,
      location,
      description,
      amountPaise,
      dueDate,
      user: req.user,
    });

    return res.status(201).json({
      success: true,
      message: "Challan registered successfully",
      challan,
    });
  }
);

// ================= GET ALL CHALLANS =================

export const getChallans = asyncHandler(
  async (req, res) => {
    const {
      status,
      paymentStatus,
      responsibility,
      vehicleId,
      instructorId,
      learnerId,
      identificationStatus,
      overdueOnly = "false",
      page = 1,
      limit = 20,
    } = req.query;

    // Validate overdue filter

    if (
      !["true", "false"].includes(overdueOnly)
    ) {
      fail(
        400,
        "Overdue only must be true or false"
      );
    }

    const result = await getAllChallans({
      status,
      paymentStatus,
      responsibility,
      vehicleId,
      instructorId,
      learnerId,
      identificationStatus,

      overdueOnly: overdueOnly === "true",

      page,
      limit,

      user: req.user,
    });

    return res.status(200).json({
      success: true,
      count: result.challans.length,
      ...result,
    });
  }
);

// ================= GET SINGLE CHALLAN =================

export const getChallanDetails = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const challan = await getChallanById({
      challanId: id,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      challan,
    });
  }
);

// ================= RETRY IDENTIFICATION =================

export const retryIdentification = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const challan =
      await retryChallanIdentification({
        challanId: id,
        user: req.user,
      });

    return res.status(200).json({
      success: true,
      message: "Challan identification retried",
      challan,
    });
  }
);

// ================= MANUALLY LINK LESSON =================

export const linkLesson = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const {
      lessonId,
      note,
    } = req.body;

    const challan = await manuallyLinkLesson({
      challanId: id,
      lessonId,
      note,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Lesson linked successfully",
      challan,
    });
  }
);

// ================= ASSIGN RESPONSIBILITY =================

export const assignResponsibility = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const {
      responsibility,
      note,
    } = req.body;

    const challan =
      await assignChallanResponsibility({
        challanId: id,
        responsibility,
        note,
        user: req.user,
      });

    return res.status(200).json({
      success: true,
      message: "Responsibility updated successfully",
      challan,
    });
  }
);

// ================= UPDATE CHALLAN DETAILS =================

export const updateChallan = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const {
      location,
      description,
      violationType,
      amountPaise,
      dueDate,
      note,
    } = req.body;

    const challan = await updateChallanDetails({
      challanId: id,

      location,
      description,
      violationType,
      amountPaise,
      dueDate,
      note,

      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Challan updated successfully",
      challan,
    });
  }
);

// ================= RECORD PAYMENT =================

export const recordPayment = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const {
      amountPaise,
      paymentMethod,
      transactionReference,
      paidBy,
      paidAt,
    } = req.body;

    const challan = await recordChallanPayment({
      challanId: id,

      amountPaise,
      paymentMethod,
      transactionReference,
      paidBy,
      paidAt,

      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Challan payment recorded successfully",

      paymentStatus: challan.paymentStatus,

      totalAmountPaise: challan.amountPaise,

      paidAmountPaise: challan.paidAmountPaise,

      outstandingAmountPaise:
        challan.outstandingAmountPaise,

      challan,
    });
  }
);

// ================= DISPUTE CHALLAN =================

export const markChallanDisputed = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const { reason } = req.body;

    const challan = await disputeChallan({
      challanId: id,
      reason,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Challan marked as disputed",
      challan,
    });
  }
);

// ================= RESOLVE CHALLAN =================

export const markChallanResolved = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const { note } = req.body;

    const challan = await resolveChallan({
      challanId: id,
      note,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Challan resolved successfully",
      challan,
    });
  }
);

// ================= DISMISS CHALLAN =================

export const markChallanDismissed = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const { reason } = req.body;

    const challan = await dismissChallan({
      challanId: id,
      reason,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Challan dismissed successfully",
      challan,
    });
  }
);

// ================= CHALLAN STATISTICS =================

export const getChallanStatistics = asyncHandler(
  async (req, res) => {
    const stats = await getChallanStats({
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      stats,
    });
  }
);
