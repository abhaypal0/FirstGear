
import { asyncHandler } from "../utils/asyncHandler.js";

import {
  getRTOOptions,
  createRTORecord,
  getRTOById,
  getRTOByEnrollment,
  getAllRTORecords,
  getMyRTORecords,
  submitRTODocument,
  reviewRTODocument,
  getRTODocuments,
  submitLicenceApplication,
  registerExistingLearnerLicence,
  scheduleRTOAppointment,
  cancelRTOAppointment,
  recordRTOTestResult,
  recordLicenceIssuance,
  recordGovernmentFee,
  getGovernmentFees,
  rejectLicenceApplication,
  cancelLicenceApplication,
  updateRTODetails,
  getRTOEligibility,
  getUpcomingRTOAppointments,
  getExpiringLearnerLicences,
  getRTOHistory,
  getRTOStats,
} from "../services/rto.service.js";

// ================= GET RTO OPTIONS =================

export const getAvailableRTOOptions = asyncHandler(
  async (req, res) => {
    const options = await getRTOOptions({
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "RTO options fetched successfully",
      options,
    });
  }
);

// ================= CREATE RTO RECORD =================

export const createRTO = asyncHandler(
  async (req, res) => {
    const {
      enrollmentId,
      licenceClass,
      rtoOffice,
      rtoCode,
      serviceType,
      estimatedGovernmentFeePaise,
      remarks,
    } = req.body;

    const record = await createRTORecord({
      enrollmentId,
      licenceClass,
      rtoOffice,
      rtoCode,
      serviceType,
      estimatedGovernmentFeePaise,
      remarks,
      user: req.user,
    });

    return res.status(201).json({
      success: true,
      message: "RTO record created successfully",
      record,
    });
  }
);

// ================= GET RTO RECORD BY ID =================

export const getRTODetails = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const record = await getRTOById({
      rtoId: id,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "RTO record fetched successfully",
      record,
    });
  }
);

// ================= GET RTO BY ENROLLMENT =================

export const getEnrollmentRTO = asyncHandler(
  async (req, res) => {
    const { enrollmentId } = req.params;

    const record = await getRTOByEnrollment({
      enrollmentId,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Enrollment RTO details fetched successfully",
      record,
    });
  }
);

// ================= GET ALL RTO RECORDS =================

export const getRTORecords = asyncHandler(
  async (req, res) => {
    const {
      learnerId,
      enrollmentId,
      vehicleType,
      licenceClass,
      serviceType,
      llStatus,
      dlStatus,
      rtoCode,
      page = 1,
      limit = 20,
    } = req.query;

    const result = await getAllRTORecords({
      learnerId,
      enrollmentId,
      vehicleType,
      licenceClass,
      serviceType,
      llStatus,
      dlStatus,
      rtoCode,
      page,
      limit,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "RTO records fetched successfully",
      count: result.records.length,
      ...result,
    });
  }
);

// ================= GET MY RTO RECORDS =================

export const getMyRTO = asyncHandler(
  async (req, res) => {
    const {
      page = 1,
      limit = 20,
    } = req.query;

    const result = await getMyRTORecords({
      page,
      limit,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Your RTO records fetched successfully",
      count: result.records.length,
      ...result,
    });
  }
);

// ================= SUBMIT RTO DOCUMENT =================

export const submitDocument = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const {
      documentType,
      documentName,
      documentUrl,
      remarks,
    } = req.body;

    const result = await submitRTODocument({
      rtoId: id,
      documentType,
      documentName,
      documentUrl,
      remarks,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Document submitted successfully",
      ...result,
    });
  }
);

// ================= VERIFY OR REJECT DOCUMENT =================

export const reviewDocument = asyncHandler(
  async (req, res) => {
    const {
      id,
      documentId,
    } = req.params;

    const {
      approved,
      rejectionReason,
      remarks,
    } = req.body;

    const result = await reviewRTODocument({
      rtoId: id,
      documentId,
      approved,
      rejectionReason,
      remarks,
      user: req.user,
    });

    return res.status(200).json({
      success: true,

      message: approved
        ? "Document verified successfully"
        : "Document rejected successfully",

      ...result,
    });
  }
);

// ================= GET RTO DOCUMENTS =================

export const getDocuments = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const result = await getRTODocuments({
      rtoId: id,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "RTO documents fetched successfully",
      ...result,
    });
  }
);

// ================= SUBMIT LICENCE APPLICATION =================

export const submitApplication = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const {
      applicationType,
      applicationNumber,
      applicationDate,
      remarks,
    } = req.body;

    const record = await submitLicenceApplication({
      rtoId: id,
      applicationType,
      applicationNumber,
      applicationDate,
      remarks,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Licence application details recorded successfully",
      record,
    });
  }
);

// ================= REGISTER EXISTING LEARNER LICENCE =================

export const registerExistingLL = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const {
      applicationNumber,
      applicationDate,
      licenceNumber,
      issueDate,
      expiryDate,
      remarks,
    } = req.body;

    const record = await registerExistingLearnerLicence({
      rtoId: id,
      applicationNumber,
      applicationDate,
      licenceNumber,
      issueDate,
      expiryDate,
      remarks,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Existing learner licence registered successfully",
      record,
    });
  }
);

// ================= SCHEDULE RTO APPOINTMENT =================

export const scheduleAppointment = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const {
      applicationType,
      appointmentDate,
      appointmentReference,
      rtoOffice,
    } = req.body;

    const result = await scheduleRTOAppointment({
      rtoId: id,
      applicationType,
      appointmentDate,
      appointmentReference,
      rtoOffice,
      user: req.user,
    });

    return res.status(201).json({
      success: true,
      message: "RTO appointment recorded successfully",
      ...result,
    });
  }
);

// ================= CANCEL RTO APPOINTMENT =================

export const cancelAppointment = asyncHandler(
  async (req, res) => {
    const {
      id,
      attemptId,
    } = req.params;

    const {
      applicationType,
      reason,
    } = req.body;

    const result = await cancelRTOAppointment({
      rtoId: id,
      applicationType,
      attemptId,
      reason,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "RTO appointment cancellation recorded successfully",
      ...result,
    });
  }
);

// ================= RECORD RTO TEST RESULT =================

export const recordTestResult = asyncHandler(
  async (req, res) => {
    const {
      id,
      attemptId,
    } = req.params;

    const {
      applicationType,
      result,
      resultDate,
      remarks,
    } = req.body;

    const data = await recordRTOTestResult({
      rtoId: id,
      applicationType,
      attemptId,
      result,
      resultDate,
      remarks,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "RTO test result recorded successfully",
      ...data,
    });
  }
);

// ================= RECORD LICENCE ISSUANCE =================

export const issueLicence = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const {
      applicationType,
      licenceNumber,
      issueDate,
      expiryDate,
      remarks,
    } = req.body;

    const record = await recordLicenceIssuance({
      rtoId: id,
      applicationType,
      licenceNumber,
      issueDate,
      expiryDate,
      remarks,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Licence issuance recorded successfully",
      record,
    });
  }
);

// ================= RECORD GOVERNMENT FEE =================

export const addGovernmentFee = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const {
      feeType,
      amountPaise,
      paymentMethod,
      transactionReference,
      receiptNumber,
      paidAt,
      remarks,
    } = req.body;

    const result = await recordGovernmentFee({
      rtoId: id,
      feeType,
      amountPaise,
      paymentMethod,
      transactionReference,
      receiptNumber,
      paidAt,
      remarks,
      user: req.user,
    });

    return res.status(201).json({
      success: true,
      message: "Government fee payment recorded successfully",
      ...result,
    });
  }
);

// ================= GET GOVERNMENT FEES =================

export const getFeeDetails = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const result = await getGovernmentFees({
      rtoId: id,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Government fee details fetched successfully",
      ...result,
    });
  }
);

// ================= REJECT LICENCE APPLICATION =================

export const rejectApplication = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const {
      applicationType,
      reason,
    } = req.body;

    const record = await rejectLicenceApplication({
      rtoId: id,
      applicationType,
      reason,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Application rejection recorded successfully",
      record,
    });
  }
);

// ================= CANCEL LICENCE APPLICATION =================

export const cancelApplication = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const {
      applicationType,
      reason,
    } = req.body;

    const record = await cancelLicenceApplication({
      rtoId: id,
      applicationType,
      reason,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Application cancellation recorded successfully",
      record,
    });
  }
);

// ================= UPDATE RTO DETAILS =================

export const updateRTO = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const {
      rtoOffice,
      rtoCode,
      estimatedGovernmentFeePaise,
      remarks,
    } = req.body;

    const record = await updateRTODetails({
      rtoId: id,
      rtoOffice,
      rtoCode,
      estimatedGovernmentFeePaise,
      remarks,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "RTO details updated successfully",
      record,
    });
  }
);

// ================= GET RTO ELIGIBILITY =================

export const getLicenceEligibility = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const eligibility = await getRTOEligibility({
      rtoId: id,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Licence eligibility fetched successfully",
      eligibility,
    });
  }
);

// ================= GET UPCOMING RTO APPOINTMENTS =================

export const getUpcomingAppointments = asyncHandler(
  async (req, res) => {
    const {
      days = 7,
      page = 1,
      limit = 20,
    } = req.query;

    const result = await getUpcomingRTOAppointments({
      days,
      page,
      limit,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Upcoming RTO appointments fetched successfully",
      count: result.appointments.length,
      ...result,
    });
  }
);

// ================= GET EXPIRING LEARNER LICENCES =================

export const getExpiringLicences = asyncHandler(
  async (req, res) => {
    const {
      days = 30,
      page = 1,
      limit = 20,
    } = req.query;

    const result = await getExpiringLearnerLicences({
      days,
      page,
      limit,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Expiring learner licences fetched successfully",
      count: result.licences.length,
      ...result,
    });
  }
);

// ================= GET RTO STATUS HISTORY =================

export const getRTOStatusHistory = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const result = await getRTOHistory({
      rtoId: id,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "RTO status history fetched successfully",
      ...result,
    });
  }
);

// ================= GET RTO STATISTICS =================

export const getRTOStatistics = asyncHandler(
  async (req, res) => {
    const stats = await getRTOStats({
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "RTO statistics fetched successfully",
      stats,
    });
  }
);
