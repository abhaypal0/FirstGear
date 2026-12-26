
import mongoose from "mongoose";

import rtoModel, {
  RTO_DOCUMENT_TYPES,
  RTO_APPLICATION_STATUSES,
  LICENCE_CLASSES,
} from "../models/rto.model.js";

import enrollmentModel from "../models/enrollment.model.js";
import progressModel from "../models/progress.model.js";

import { fail } from "../utils/slot.utils.js";

// ================= CONSTANTS =================

const DAY_MS = 24 * 60 * 60 * 1000;

const IST_OFFSET_MS =
  (5 * 60 + 30) * 60 * 1000;

const SERVICE_TYPES = [
  "school_assisted",
  "self_managed",
];

const TERMINAL_STATUSES = [
  "licence_issued",
  "rejected",
  "cancelled",
];

const FEE_TYPES = [
  "ll_application",
  "ll_test",
  "dl_application",
  "dl_test",
  "retest",
  "licence_issuance",
  "other",
];

const PAYMENT_METHODS = [
  "cash",
  "upi",
  "card",
  "bank_transfer",
  "government_portal",
  "other",
];

// Internal school document checklist.
// Additional documents can be added when required.

const REQUIRED_DOCUMENTS = {
  ll: [
    "identity_proof",
    "address_proof",
    "age_proof",
    "passport_photo",
    "signature",
    "form_1",
  ],

  dl: [
    "learner_licence",
  ],
};

// ================= VALIDATE ID =================

const validateId = (id, field = "ID") => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    fail(400, `Invalid ${field}`);
  }
};

// ================= AUTHORIZATION =================

const isStaff = (user) => {
  return ["owner", "admin"].includes(
    user?.role
  );
};

const validateUser = (user) => {
  if (!user) {
    fail(401, "Authentication required");
  }

  validateId(user.id, "user ID");
};

const requireStaff = (user) => {
  validateUser(user);

  if (!isStaff(user)) {
    fail(403, "Only staff can perform this action");
  }
};

const checkAccess = (record, user) => {
  validateUser(user);

  if (isStaff(user)) {
    return;
  }

  if (
    user.role === "learner" &&
    record.learner.toString() ===
      user.id.toString()
  ) {
    return;
  }

  fail(403, "Access denied");
};

// ================= VALIDATE TEXT =================

const validateText = (
  value,
  field,
  maxLength,
  required = false
) => {
  if (typeof value !== "string") {
    fail(400, `${field} must be a string`);
  }

  const text = value.trim();

  if (required && !text) {
    fail(400, `${field} is required`);
  }

  if (text.length > maxLength) {
    fail(
      400,
      `${field} cannot exceed ${maxLength} characters`
    );
  }

  return text;
};

// ================= VALIDATE DATE =================

const validateDate = (
  value,
  field
) => {
  if (
    !value ||
    (
      typeof value !== "string" &&
      !(value instanceof Date)
    )
  ) {
    fail(400, `${field} is required`);
  }

  // Validate calendar-only dates strictly.

  if (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    const date = new Date(
      `${value}T00:00:00.000Z`
    );

    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== value
    ) {
      fail(400, `Invalid ${field}`);
    }

    // Calendar dates are interpreted in IST.

    return new Date(
      `${value}T00:00:00+05:30`
    );
  }

  // Date-time strings must include a timezone.

  if (
    typeof value === "string" &&
    !/T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
  ) {
    fail(
      400,
      `${field} must include a valid timezone`
    );
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    fail(400, `Invalid ${field}`);
  }

  return date;
};

// ================= VALIDATE PAST DATE =================

const validatePastDate = (
  value,
  field
) => {
  const date = validateDate(value, field);

  if (date > new Date()) {
    fail(
      400,
      `${field} cannot be in the future`
    );
  }

  return date;
};

// ================= IST CALENDAR DATE =================

const getISTDayStart = (date) => {
  const timestamp = new Date(date).getTime();

  return (
    Math.floor(
      (timestamp + IST_OFFSET_MS) / DAY_MS
    ) *
      DAY_MS -
    IST_OFFSET_MS
  );
};

// ================= ADD CALENDAR MONTHS =================

const addCalendarMonths = (
  date,
  months
) => {
  const shiftedDate = new Date(
    getISTDayStart(date) +
      IST_OFFSET_MS
  );

  const originalDay =
    shiftedDate.getUTCDate();

  shiftedDate.setUTCDate(1);

  shiftedDate.setUTCMonth(
    shiftedDate.getUTCMonth() + months
  );

  const lastDay = new Date(
    Date.UTC(
      shiftedDate.getUTCFullYear(),
      shiftedDate.getUTCMonth() + 1,
      0
    )
  ).getUTCDate();

  shiftedDate.setUTCDate(
    Math.min(originalDay, lastDay)
  );

  return new Date(
    shiftedDate.getTime() -
      IST_OFFSET_MS
  );
};

// ================= VALIDATE AMOUNT =================

const validateAmount = (
  amount,
  field,
  allowZero = false
) => {
  if (
    !Number.isSafeInteger(amount) ||
    amount < (allowZero ? 0 : 1)
  ) {
    fail(
      400,
      `${field} must be a valid integer amount in paise`
    );
  }

  return amount;
};

// ================= PAGINATION =================

const getPagination = (
  page = 1,
  limit = 20
) => {
  const currentPage = Number(page);
  const pageLimit = Number(limit);

  if (
    !Number.isSafeInteger(currentPage) ||
    currentPage < 1
  ) {
    fail(400, "Invalid page number");
  }

  if (
    !Number.isSafeInteger(pageLimit) ||
    pageLimit < 1 ||
    pageLimit > 100
  ) {
    fail(400, "Limit must be between 1 and 100");
  }

  const skip =
    (currentPage - 1) * pageLimit;

  if (!Number.isSafeInteger(skip)) {
    fail(400, "Page number is too large");
  }

  return {
    page: currentPage,
    limit: pageLimit,
    skip,
  };
};

// ================= FIND RTO RECORD =================

const findRTO = async (rtoId) => {
  validateId(rtoId, "RTO ID");

  const record = await rtoModel.findById(
    rtoId
  );

  if (!record) {
    fail(404, "RTO record not found");
  }

  return record;
};

// ================= GET APPLICATION =================

const getApplication = (
  record,
  applicationType
) => {
  if (applicationType === "ll") {
    return record.learnerLicence;
  }

  if (applicationType === "dl") {
    return record.drivingLicence;
  }

  fail(
    400,
    "Application type must be ll or dl"
  );
};

// ================= VALIDATE APPLICATION STATUS =================

const requireApplicationStatus = (
  application,
  allowedStatuses
) => {
  if (
    !allowedStatuses.includes(
      application.status
    )
  ) {
    fail(
      409,
      `Action is not allowed while application status is ${application.status}`
    );
  }
};

// ================= ADD AUDIT HISTORY =================

const addHistory = (
  record,
  {
    applicationType = "general",
    action,
    previousStatus = null,
    newStatus = null,
    note,
    user,
  }
) => {
  record.statusHistory.push({
    applicationType,
    action,
    previousStatus,
    newStatus,
    note,
    performedBy: user.id,
    performedAt: new Date(),
  });

  record.lastUpdatedBy = user.id;
};

// ================= SAVE RTO RECORD =================

const saveRTO = async (record) => {
  try {
    return await record.save();

  } catch (error) {
    if (error.code === 11000) {
      fail(
        409,
        "Duplicate RTO record or unique reference"
      );
    }

    if (error.name === "VersionError") {
      fail(
        409,
        "RTO record was updated by another user. Please retry"
      );
    }

    throw error;
  }
};

// ================= POPULATE RTO RECORD =================

const populateRTO = async (record) => {
  await record.populate([
    {
      path: "learner",
      select: "name email phone",
    },
    {
      path: "enrollment",
      select:
        "status courseSnapshot practicalCredits",
    },
    {
      path: "createdBy",
      select: "name role",
    },
    {
      path: "lastUpdatedBy",
      select: "name role",
    },
  ]);

  return record;
};

// ================= VALIDATE LICENCE CLASS =================

const validateLicenceClass = (
  vehicleType,
  licenceClass
) => {
  if (!LICENCE_CLASSES.includes(licenceClass)) {
    fail(400, "Invalid licence class");
  }

  if (
    vehicleType === "car" &&
    licenceClass !== "LMV"
  ) {
    fail(
      400,
      "Car enrollment requires LMV licence class"
    );
  }

  if (
    vehicleType === "scooter" &&
    !["MCWOG", "MCWG"].includes(licenceClass)
  ) {
    fail(
      400,
      "Invalid licence class for scooter"
    );
  }
};

// ================= VALIDATE DOCUMENT URL =================

const validateDocumentUrl = (value) => {
  const documentUrl = validateText(
    value,
    "Document URL",
    2000
  );

  // Empty URL is allowed for offline documents.

  if (!documentUrl) {
    return "";
  }

  let parsed;

  try {
    parsed = new URL(documentUrl);
  } catch {
    fail(400, "Invalid document URL");
  }

  if (
    parsed.protocol !== "https:" ||
    parsed.username ||
    parsed.password
  ) {
    fail(
      400,
      "Document URL must be a valid HTTPS URL"
    );
  }

  return documentUrl;
};

// ================= GET DOCUMENT CHECKLIST =================

const getDocumentChecklist = (
  record,
  applicationType
) => {
  const requiredDocuments =
    REQUIRED_DOCUMENTS[applicationType];

  if (!requiredDocuments) {
    fail(400, "Invalid application type");
  }

  const checklist = requiredDocuments.map(
    (documentType) => {
      const document = record.documents.find(
        (item) =>
          item.documentType === documentType
      );

      return {
        documentType,

        documentId:
          document?._id || null,

        status:
          document?.status || "missing",

        isVerified:
          document?.status === "verified",
      };
    }
  );

  const pendingDocuments = checklist
    .filter((item) => !item.isVerified)
    .map((item) => item.documentType);

  return {
    checklist,

    totalRequired: checklist.length,

    totalVerified:
      checklist.length -
      pendingDocuments.length,

    pendingDocuments,

    allVerified:
      pendingDocuments.length === 0,
  };
};

// ================= CHECK REQUIRED DOCUMENTS =================

const requireVerifiedDocuments = (
  record,
  applicationType
) => {
  const result = getDocumentChecklist(
    record,
    applicationType
  );

  if (!result.allVerified) {
    fail(
      409,
      `Required documents are not verified: ${result.pendingDocuments.join(", ")}`
    );
  }
};

// ================= SYNC DOCUMENT STATUS =================

const syncDocumentStatus = (
  record,
  applicationType,
  user
) => {
  const application = getApplication(
    record,
    applicationType
  );

  const documentStatuses = [
    "not_started",
    "documents_pending",
    "documents_under_review",
    "documents_verified",
  ];

  if (
    !documentStatuses.includes(
      application.status
    )
  ) {
    return;
  }

  // Do not automatically start DL workflow
  // before learner licence issuance.

  if (
    applicationType === "dl" &&
    record.learnerLicence.status !==
      "licence_issued"
  ) {
    return;
  }

  const result = getDocumentChecklist(
    record,
    applicationType
  );

  const previousStatus = application.status;

  if (result.allVerified) {
    application.status =
      "documents_verified";

  } else if (
    result.checklist.some(
      (item) =>
        ["missing", "pending", "rejected"]
          .includes(item.status)
    )
  ) {
    application.status =
      "documents_pending";

  } else {
    application.status =
      "documents_under_review";
  }

  if (previousStatus !== application.status) {
    addHistory(record, {
      applicationType,

      action: "status_updated",

      previousStatus,

      newStatus: application.status,

      note: "Application document status updated",

      user,
    });
  }
};

// ================= VALIDATE LL FOR DL =================

const requireValidLearnerLicence = (
  record,
  targetDate = new Date(),
  requireWaitingPeriod = true
) => {
  const ll = record.learnerLicence;

  if (
    ll.status !== "licence_issued" ||
    !ll.issueDate ||
    !ll.expiryDate
  ) {
    fail(
      409,
      "A valid learner licence is required"
    );
  }

  const targetDay =
    getISTDayStart(targetDate);

  const issueDay =
    getISTDayStart(ll.issueDate);

  const expiryDay =
    getISTDayStart(ll.expiryDate);

  if (targetDay < issueDay) {
    fail(
      400,
      "Date cannot precede learner licence issuance"
    );
  }

  if (targetDay > expiryDay) {
    fail(
      409,
      "Learner licence is expired for the selected date"
    );
  }

  const eligibilityDay =
    issueDay + 30 * DAY_MS;

  if (
    requireWaitingPeriod &&
    targetDay < eligibilityDay
  ) {
    fail(
      409,
      "Minimum 30-day learner licence waiting period is not completed"
    );
  }
};

// ================= CHECK APPLICATION NUMBER =================

const checkApplicationNumber = async ({
  record,
  applicationType,
  applicationNumber,
}) => {
  const field =
    applicationType === "ll"
      ? "learnerLicence.applicationNumber"
      : "drivingLicence.applicationNumber";

  const existing = await rtoModel.exists({
    _id: {
      $ne: record._id,
    },

    [field]: applicationNumber,
  });

  if (existing) {
    fail(
      409,
      "Application number is already registered"
    );
  }
};

// ================= CHECK LICENCE NUMBER =================

const checkLicenceNumber = async ({
  record,
  applicationType,
  licenceNumber,
}) => {
  const field =
    applicationType === "ll"
      ? "learnerLicence.licenceNumber"
      : "drivingLicence.licenceNumber";

  const existing = await rtoModel.exists({
    _id: {
      $ne: record._id,
    },

    [field]: licenceNumber,

    learner: {
      $ne: record.learner,
    },
  });

  if (existing) {
    fail(
      409,
      "Licence number belongs to another learner"
    );
  }
};

// ================= GET RTO OPTIONS =================

export const getRTOOptions = async ({
  user,
}) => {
  validateUser(user);

  if (
    !isStaff(user) &&
    user.role !== "learner"
  ) {
    fail(403, "Access denied");
  }

  return {
    documentTypes: RTO_DOCUMENT_TYPES,

    applicationStatuses:
      RTO_APPLICATION_STATUSES,

    licenceClasses: LICENCE_CLASSES,

    serviceTypes: SERVICE_TYPES,

    feeTypes: FEE_TYPES,

    paymentMethods: PAYMENT_METHODS,

    requiredDocuments:
      REQUIRED_DOCUMENTS,

    learnerLicenceWaitingDays: 30,

    estimatedLearnerLicenceValidityMonths: 6,
  };
};

// ================= CREATE RTO RECORD =================

export const createRTORecord = async ({
  enrollmentId,
  licenceClass,
  rtoOffice,
  rtoCode,
  serviceType = "school_assisted",
  estimatedGovernmentFeePaise = 0,
  remarks = "",
  user,
}) => {
  requireStaff(user);

  validateId(enrollmentId, "enrollment ID");

  const enrollment =
    await enrollmentModel.findById(
      enrollmentId
    );

  if (!enrollment) {
    fail(404, "Enrollment not found");
  }

  if (
    !["active", "completed"].includes(
      enrollment.status
    )
  ) {
    fail(
      409,
      "RTO tracking requires an active or completed enrollment"
    );
  }

  const vehicleType =
    enrollment.courseSnapshot?.vehicleType;

  if (
    !["car", "scooter"].includes(vehicleType)
  ) {
    fail(
      409,
      "Enrollment vehicle type is unavailable"
    );
  }

  validateLicenceClass(
    vehicleType,
    licenceClass
  );

  if (!SERVICE_TYPES.includes(serviceType)) {
    fail(400, "Invalid RTO service type");
  }

  const existing = await rtoModel.exists({
    enrollment: enrollment._id,
  });

  if (existing) {
    fail(
      409,
      "RTO record already exists for this enrollment"
    );
  }

  const record = new rtoModel({
    enrollment: enrollment._id,

    learner: enrollment.learner,

    vehicleType,

    licenceClass,

    rtoOffice: validateText(
      rtoOffice,
      "RTO office",
      200,
      true
    ),

    rtoCode: validateText(
      rtoCode,
      "RTO code",
      20,
      true
    ).toUpperCase(),

    serviceType,

    estimatedGovernmentFeePaise:
      validateAmount(
        estimatedGovernmentFeePaise,
        "Estimated government fee",
        true
      ),

    learnerLicence: {
      status: "documents_pending",
    },

    drivingLicence: {
      status: "not_started",
    },

    documents: REQUIRED_DOCUMENTS.ll.map(
      (documentType) => ({
        documentType,

        documentName:
          documentType.replace(/_/g, " "),

        status: "pending",
      })
    ),

    remarks: validateText(
      remarks,
      "Remarks",
      1500
    ),

    createdBy: user.id,
  });

  addHistory(record, {
    action: "record_created",

    applicationType: "general",

    note: "RTO tracking record created",

    user,
  });

  await saveRTO(record);

  return await populateRTO(record);
};

// ================= GET RTO RECORD BY ID =================

export const getRTOById = async ({
  rtoId,
  user,
}) => {
  const record = await findRTO(rtoId);

  checkAccess(record, user);

  return await populateRTO(record);
};

// ================= GET RTO BY ENROLLMENT =================

export const getRTOByEnrollment = async ({
  enrollmentId,
  user,
}) => {
  validateUser(user);

  validateId(enrollmentId, "enrollment ID");

  const filter = {
    enrollment: enrollmentId,
  };

  if (user.role === "learner") {
    filter.learner = user.id;

  } else if (!isStaff(user)) {
    fail(403, "Access denied");
  }

  const record = await rtoModel.findOne(
    filter
  );

  if (!record) {
    fail(404, "RTO record not found");
  }

  return await populateRTO(record);
};

// ================= GET ALL RTO RECORDS =================

export const getAllRTORecords = async ({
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
  user,
}) => {
  requireStaff(user);

  const filter = {};

  if (learnerId !== undefined) {
    validateId(learnerId, "learner ID");

    filter.learner = learnerId;
  }

  if (enrollmentId !== undefined) {
    validateId(enrollmentId, "enrollment ID");

    filter.enrollment = enrollmentId;
  }

  if (vehicleType !== undefined) {
    if (
      !["car", "scooter"].includes(vehicleType)
    ) {
      fail(400, "Invalid vehicle type");
    }

    filter.vehicleType = vehicleType;
  }

  if (licenceClass !== undefined) {
    if (!LICENCE_CLASSES.includes(licenceClass)) {
      fail(400, "Invalid licence class");
    }

    filter.licenceClass = licenceClass;
  }

  if (serviceType !== undefined) {
    if (!SERVICE_TYPES.includes(serviceType)) {
      fail(400, "Invalid service type");
    }

    filter.serviceType = serviceType;
  }

  if (llStatus !== undefined) {
    if (
      !RTO_APPLICATION_STATUSES.includes(llStatus)
    ) {
      fail(400, "Invalid learner licence status");
    }

    filter["learnerLicence.status"] =
      llStatus;
  }

  if (dlStatus !== undefined) {
    if (
      !RTO_APPLICATION_STATUSES.includes(dlStatus)
    ) {
      fail(400, "Invalid driving licence status");
    }

    filter["drivingLicence.status"] =
      dlStatus;
  }

  if (rtoCode !== undefined) {
    filter.rtoCode = validateText(
      rtoCode,
      "RTO code",
      20,
      true
    ).toUpperCase();
  }

  const pagination = getPagination(
    page,
    limit
  );

  const [records, total] =
    await Promise.all([
      rtoModel
        .find(filter)
        .select("-statusHistory -documents.documentUrl")
        .populate("learner", "name email phone")
        .populate(
          "enrollment",
          "status courseSnapshot"
        )
        .sort({
          createdAt: -1,
          _id: -1,
        })
        .skip(pagination.skip)
        .limit(pagination.limit),

      rtoModel.countDocuments(filter),
    ]);

  return {
    records,

    pagination: {
      page: pagination.page,

      limit: pagination.limit,

      total,

      totalPages: Math.ceil(
        total / pagination.limit
      ),
    },
  };
};

// ================= GET MY RTO RECORDS =================

export const getMyRTORecords = async ({
  page = 1,
  limit = 20,
  user,
}) => {
  validateUser(user);

  if (user.role !== "learner") {
    fail(403, "Only learners can access this endpoint");
  }

  const pagination = getPagination(
    page,
    limit
  );

  const filter = {
    learner: user.id,
  };

  const [records, total] =
    await Promise.all([
      rtoModel
        .find(filter)
        .select("-statusHistory")
        .populate(
          "enrollment",
          "status courseSnapshot"
        )
        .sort({
          createdAt: -1,
          _id: -1,
        })
        .skip(pagination.skip)
        .limit(pagination.limit),

      rtoModel.countDocuments(filter),
    ]);

  return {
    records,

    pagination: {
      page: pagination.page,

      limit: pagination.limit,

      total,

      totalPages: Math.ceil(
        total / pagination.limit
      ),
    },
  };
};

// ================= SUBMIT DOCUMENT =================

export const submitRTODocument = async ({
  rtoId,
  documentType,
  documentName,
  documentUrl = "",
  remarks = "",
  user,
}) => {
  const record = await findRTO(rtoId);

  checkAccess(record, user);

  if (
    TERMINAL_STATUSES.includes(
      record.drivingLicence.status
    )
  ) {
    fail(
      409,
      "RTO document submission is closed"
    );
  }

  if (
    !RTO_DOCUMENT_TYPES.includes(documentType)
  ) {
    fail(400, "Invalid document type");
  }

  const validName = validateText(
    documentName,
    "Document name",
    150,
    true
  );

  const validUrl =
    validateDocumentUrl(documentUrl);

  const validRemarks = validateText(
    remarks,
    "Document remarks",
    500
  );

  let document = record.documents.find(
    (item) =>
      item.documentType === documentType &&
      documentType !== "other"
  );

  if (document?.status === "verified") {
    fail(
      409,
      "Verified document cannot be replaced directly"
    );
  }

  const documentData = {
    documentType,

    documentName: validName,

    documentUrl: validUrl,

    status: "submitted",

    submittedBy: user.id,

    submittedAt: new Date(),

    verifiedBy: null,

    verifiedAt: null,

    rejectionReason: "",

    remarks: validRemarks,
  };

  if (document) {
    document.set(documentData);

  } else {
    record.documents.push(documentData);

    document =
      record.documents[
        record.documents.length - 1
      ];
  }

  addHistory(record, {
    action: "document_submitted",

    note: `Document submitted: ${documentType}`,

    user,
  });

  syncDocumentStatus(record, "ll", user);

  syncDocumentStatus(record, "dl", user);

  await saveRTO(record);

  return {
    rtoId: record._id,

    document,

    documentSummary:
      record.documentSummary,

    llStatus:
      record.learnerLicence.status,

    dlStatus:
      record.drivingLicence.status,
  };
};

// ================= REVIEW DOCUMENT =================

export const reviewRTODocument = async ({
  rtoId,
  documentId,
  approved,
  rejectionReason = "",
  remarks = "",
  user,
}) => {
  requireStaff(user);

  validateId(documentId, "document ID");

  if (typeof approved !== "boolean") {
    fail(400, "Approved must be a boolean");
  }

  const record = await findRTO(rtoId);

  const document =
    record.documents.id(documentId);

  if (!document) {
    fail(404, "Document not found");
  }

  if (document.status !== "submitted") {
    fail(
      409,
      "Only submitted documents can be reviewed"
    );
  }

  const validReason = validateText(
    rejectionReason,
    "Rejection reason",
    500,
    !approved
  );

  document.status = approved
    ? "verified"
    : "rejected";

  document.verifiedBy = user.id;

  document.verifiedAt = new Date();

  document.rejectionReason = approved
    ? ""
    : validReason;

  document.remarks = validateText(
    remarks,
    "Review remarks",
    500
  );

  addHistory(record, {
    action: approved
      ? "document_verified"
      : "document_rejected",

    note: approved
      ? `Document verified: ${document.documentType}`
      : `Document rejected: ${document.documentType}. ${validReason}`,

    user,
  });

  syncDocumentStatus(record, "ll", user);

  syncDocumentStatus(record, "dl", user);

  await saveRTO(record);

  return {
    rtoId: record._id,

    document,

    documentSummary:
      record.documentSummary,

    llStatus:
      record.learnerLicence.status,

    dlStatus:
      record.drivingLicence.status,
  };
};

// ================= GET DOCUMENT STATUS =================

export const getRTODocuments = async ({
  rtoId,
  user,
}) => {
  const record = await findRTO(rtoId);

  checkAccess(record, user);

  return {
    rtoId: record._id,

    documents: record.documents,

    summary: record.documentSummary,

    llChecklist: getDocumentChecklist(
      record,
      "ll"
    ),

    dlChecklist: getDocumentChecklist(
      record,
      "dl"
    ),
  };
};

// ================= SUBMIT LICENCE APPLICATION =================

export const submitLicenceApplication = async ({
  rtoId,
  applicationType,
  applicationNumber,
  applicationDate = new Date(),
  remarks = "",
  user,
}) => {
  requireStaff(user);

  const record = await findRTO(rtoId);

  const application = getApplication(
    record,
    applicationType
  );

  requireApplicationStatus(
    application,
    ["documents_verified"]
  );

  requireVerifiedDocuments(
    record,
    applicationType
  );

  const validApplicationNumber =
    validateText(
      applicationNumber,
      "Application number",
      100,
      true
    ).toUpperCase();

  const validApplicationDate =
    validatePastDate(
      applicationDate,
      "Application date"
    );

  if (applicationType === "dl") {
    requireValidLearnerLicence(
      record,
      new Date(),
      true
    );

    requireValidLearnerLicence(
      record,
      validApplicationDate,
      true
    );
  }

  await checkApplicationNumber({
    record,
    applicationType,

    applicationNumber:
      validApplicationNumber,
  });

  const previousStatus =
    application.status;

  application.applicationNumber =
    validApplicationNumber;

  application.applicationDate =
    validApplicationDate;

  application.status =
    "application_submitted";

  application.remarks = validateText(
    remarks,
    "Application remarks",
    1000
  );

  addHistory(record, {
    applicationType,

    action: "application_submitted",

    previousStatus,

    newStatus: application.status,

    note: `${applicationType.toUpperCase()} application submitted`,

    user,
  });

  await saveRTO(record);

  return await populateRTO(record);
};

// ================= REGISTER EXISTING LEARNER LICENCE =================

export const registerExistingLearnerLicence =
  async ({
    rtoId,
    applicationNumber,
    applicationDate,
    licenceNumber,
    issueDate,
    expiryDate,
    remarks = "",
    user,
  }) => {
    requireStaff(user);

    const record = await findRTO(rtoId);

    const ll = record.learnerLicence;

    requireApplicationStatus(ll, [
      "not_started",
      "documents_pending",
      "documents_under_review",
      "documents_verified",
    ]);

    if (
      record.drivingLicence.status !==
        "not_started"
    ) {
      fail(
        409,
        "Driving licence workflow has already started"
      );
    }

    const validApplicationNumber =
      validateText(
        applicationNumber,
        "Application number",
        100,
        true
      ).toUpperCase();

    const validLicenceNumber =
      validateText(
        licenceNumber,
        "Learner licence number",
        100,
        true
      ).toUpperCase();

    const validApplicationDate =
      validatePastDate(
        applicationDate,
        "Application date"
      );

    const validIssueDate =
      validatePastDate(
        issueDate,
        "Learner licence issue date"
      );

    const validExpiryDate =
      validateDate(
        expiryDate,
        "Learner licence expiry date"
      );

    if (
      validIssueDate <
      validApplicationDate
    ) {
      fail(
        400,
        "Licence issue date cannot precede application date"
      );
    }

    if (
      validExpiryDate <= validIssueDate
    ) {
      fail(
        400,
        "Expiry date must be after issue date"
      );
    }

    if (
      getISTDayStart(validExpiryDate) <
      getISTDayStart(new Date())
    ) {
      fail(
        409,
        "Existing learner licence has expired"
      );
    }

    await checkApplicationNumber({
      record,

      applicationType: "ll",

      applicationNumber:
        validApplicationNumber,
    });

    await checkLicenceNumber({
      record,

      applicationType: "ll",

      licenceNumber:
        validLicenceNumber,
    });

    const previousStatus = ll.status;

    record.hasExistingLearnerLicence =
      true;

    ll.applicationNumber =
      validApplicationNumber;

    ll.applicationDate =
      validApplicationDate;

    ll.licenceNumber =
      validLicenceNumber;

    ll.issueDate = validIssueDate;

    ll.expiryDate = validExpiryDate;

    ll.status = "licence_issued";

    ll.remarks = validateText(
      remarks,
      "Licence remarks",
      1000
    );

    addHistory(record, {
      applicationType: "ll",

      action: "existing_ll_registered",

      previousStatus,

      newStatus: ll.status,

      note: "Existing learner licence registered by staff",

      user,
    });

    syncDocumentStatus(
      record,
      "dl",
      user
    );

    await saveRTO(record);

    return await populateRTO(record);
  };

// ================= CHECK APPOINTMENT CONFLICT =================

const checkAppointmentConflict = async ({
  record,
  appointmentDate,
}) => {
  const conflict = await rtoModel.exists({
    learner: record.learner,

    _id: {
      $ne: record._id,
    },

    $or: [
      {
        "learnerLicence.testAttempts": {
          $elemMatch: {
            appointmentDate,
            status: "scheduled",
          },
        },
      },
      {
        "drivingLicence.testAttempts": {
          $elemMatch: {
            appointmentDate,
            status: "scheduled",
          },
        },
      },
    ],
  });

  if (conflict) {
    fail(
      409,
      "Learner already has an RTO appointment at this time"
    );
  }

  const attempts = [
    ...record.learnerLicence.testAttempts,
    ...record.drivingLicence.testAttempts,
  ];

  const sameRecordConflict = attempts.some(
    (attempt) =>
      attempt.status === "scheduled" &&
      attempt.appointmentDate.getTime() ===
        appointmentDate.getTime()
  );

  if (sameRecordConflict) {
    fail(
      409,
      "An appointment already exists at this time"
    );
  }
};

// ================= SCHEDULE RTO APPOINTMENT =================

export const scheduleRTOAppointment = async ({
  rtoId,
  applicationType,
  appointmentDate,
  appointmentReference = "",
  rtoOffice,
  user,
}) => {
  requireStaff(user);

  const record = await findRTO(rtoId);

  const application = getApplication(
    record,
    applicationType
  );

  requireApplicationStatus(
    application,
    [
      "application_submitted",
      "test_failed",
    ]
  );

  if (
    typeof appointmentDate === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(appointmentDate)
  ) {
    fail(
      400,
      "Appointment must include date, time and timezone"
    );
  }

  const validAppointmentDate =
    validateDate(
      appointmentDate,
      "Appointment date"
    );

  if (
    validAppointmentDate <= new Date()
  ) {
    fail(
      400,
      "Appointment must be scheduled in the future"
    );
  }

  if (
    application.applicationDate &&
    validAppointmentDate <
      application.applicationDate
  ) {
    fail(
      400,
      "Appointment cannot precede application date"
    );
  }

  if (applicationType === "dl") {
    requireValidLearnerLicence(
      record,
      new Date(),
      true
    );

    requireValidLearnerLicence(
      record,
      validAppointmentDate,
      true
    );
  }

  await checkAppointmentConflict({
    record,

    appointmentDate:
      validAppointmentDate,
  });

  const activeAppointment =
    application.testAttempts.some(
      (attempt) =>
        attempt.status === "scheduled"
    );

  if (activeAppointment) {
    fail(
      409,
      "Application already has an active appointment"
    );
  }

  const attemptNumber =
    application.testAttempts.reduce(
      (max, attempt) =>
        Math.max(
          max,
          attempt.attemptNumber
        ),
      0
    ) + 1;

  const previousStatus =
    application.status;

  application.testAttempts.push({
    attemptNumber,

    appointmentDate:
      validAppointmentDate,

    appointmentReference:
      validateText(
        appointmentReference,
        "Appointment reference",
        150
      ),

    rtoOffice: validateText(
      rtoOffice === undefined
        ? record.rtoOffice
        : rtoOffice,

      "RTO office",
      200,
      true
    ),

    status: "scheduled",

    scheduledBy: user.id,
  });

  application.status =
    "test_scheduled";

  addHistory(record, {
    applicationType,

    action: "appointment_scheduled",

    previousStatus,

    newStatus: application.status,

    note: `Test appointment ${attemptNumber} scheduled`,

    user,
  });

  await saveRTO(record);

  return {
    rtoId: record._id,

    applicationType,

    applicationStatus:
      application.status,

    appointment:
      application.testAttempts[
        application.testAttempts.length - 1
      ],
  };
};

// ================= CANCEL RTO APPOINTMENT =================

export const cancelRTOAppointment = async ({
  rtoId,
  applicationType,
  attemptId,
  reason,
  user,
}) => {
  requireStaff(user);

  validateId(attemptId, "test attempt ID");

  const record = await findRTO(rtoId);

  const application = getApplication(
    record,
    applicationType
  );

  requireApplicationStatus(
    application,
    ["test_scheduled"]
  );

  const attempt =
    application.testAttempts.id(
      attemptId
    );

  if (!attempt) {
    fail(404, "Test appointment not found");
  }

  if (attempt.status !== "scheduled") {
    fail(
      409,
      "Only scheduled appointments can be cancelled"
    );
  }

  const validReason = validateText(
    reason,
    "Cancellation reason",
    500,
    true
  );

  const previousStatus =
    application.status;

  attempt.status = "cancelled";

  attempt.cancellationReason =
    validReason;

  const hasFailedAttempt =
    application.testAttempts.some(
      (item) =>
        ["failed", "absent"].includes(
          item.status
        )
    );

  application.status = hasFailedAttempt
    ? "test_failed"
    : "application_submitted";

  addHistory(record, {
    applicationType,

    action: "appointment_cancelled",

    previousStatus,

    newStatus: application.status,

    note: `Appointment cancelled: ${validReason}`,

    user,
  });

  await saveRTO(record);

  return {
    rtoId: record._id,

    applicationType,

    applicationStatus:
      application.status,

    appointment: attempt,
  };
};

// ================= RECORD TEST RESULT =================

export const recordRTOTestResult = async ({
  rtoId,
  applicationType,
  attemptId,
  result,
  resultDate = new Date(),
  remarks = "",
  user,
}) => {
  requireStaff(user);

  validateId(attemptId, "test attempt ID");

  if (
    !["passed", "failed", "absent"]
      .includes(result)
  ) {
    fail(400, "Invalid test result");
  }

  const record = await findRTO(rtoId);

  const application = getApplication(
    record,
    applicationType
  );

  requireApplicationStatus(
    application,
    ["test_scheduled"]
  );

  const attempt =
    application.testAttempts.id(
      attemptId
    );

  if (!attempt) {
    fail(404, "Test appointment not found");
  }

  if (attempt.status !== "scheduled") {
    fail(
      409,
      "Test result has already been recorded"
    );
  }

  const validResultDate =
    validatePastDate(
      resultDate,
      "Result date"
    );

  if (
    validResultDate <
    attempt.appointmentDate
  ) {
    fail(
      400,
      "Result cannot be recorded before the appointment"
    );
  }

  const previousStatus =
    application.status;

  attempt.status = result;

  attempt.resultDate =
    validResultDate;

  attempt.resultRecordedBy =
    user.id;

  attempt.resultRemarks =
    validateText(
      remarks,
      "Result remarks",
      1000
    );

  application.status =
    result === "passed"
      ? "test_passed"
      : "test_failed";

  addHistory(record, {
    applicationType,

    action: "test_result_recorded",

    previousStatus,

    newStatus: application.status,

    note: `Test attempt ${attempt.attemptNumber}: ${result}`,

    user,
  });

  await saveRTO(record);

  return {
    rtoId: record._id,

    applicationType,

    applicationStatus:
      application.status,

    attempt,
  };
};

// ================= ISSUE LICENCE =================

export const recordLicenceIssuance = async ({
  rtoId,
  applicationType,
  licenceNumber,
  issueDate,
  expiryDate,
  remarks = "",
  user,
}) => {
  requireStaff(user);

  const record = await findRTO(rtoId);

  const application = getApplication(
    record,
    applicationType
  );

  requireApplicationStatus(
    application,
    ["test_passed"]
  );

  const validLicenceNumber =
    validateText(
      licenceNumber,
      "Licence number",
      100,
      true
    ).toUpperCase();

  const validIssueDate =
    validatePastDate(
      issueDate,
      "Licence issue date"
    );

  const validExpiryDate =
    validateDate(
      expiryDate,
      "Licence expiry date"
    );

  if (
    validExpiryDate <= validIssueDate
  ) {
    fail(
      400,
      "Expiry date must be after issue date"
    );
  }

  const passedAttempt =
    application.testAttempts.find(
      (attempt) =>
        attempt.status === "passed"
    );

  if (!passedAttempt) {
    fail(
      409,
      "A passed test attempt is required"
    );
  }

  if (
    getISTDayStart(validIssueDate) <
    getISTDayStart(
      passedAttempt.resultDate
    )
  ) {
    fail(
      400,
      "Licence issue date cannot precede the passed test result"
    );
  }

  await checkLicenceNumber({
    record,
    applicationType,

    licenceNumber:
      validLicenceNumber,
  });

  const previousStatus =
    application.status;

  application.licenceNumber =
    validLicenceNumber;

  application.issueDate =
    validIssueDate;

  application.expiryDate =
    validExpiryDate;

  application.status =
    "licence_issued";

  application.remarks = validateText(
    remarks,
    "Licence remarks",
    1000
  );

  addHistory(record, {
    applicationType,

    action: "licence_issued",

    previousStatus,

    newStatus: application.status,

    note: `${applicationType.toUpperCase()} issuance recorded`,

    user,
  });

  if (applicationType === "ll") {
    syncDocumentStatus(
      record,
      "dl",
      user
    );
  }

  await saveRTO(record);

  return await populateRTO(record);
};

// ================= RECORD GOVERNMENT FEE =================

export const recordGovernmentFee = async ({
  rtoId,
  feeType,
  amountPaise,
  paymentMethod,
  transactionReference = "",
  receiptNumber = "",
  paidAt = new Date(),
  remarks = "",
  user,
}) => {
  requireStaff(user);

  const record = await findRTO(rtoId);

  if (!FEE_TYPES.includes(feeType)) {
    fail(400, "Invalid government fee type");
  }

  if (
    !PAYMENT_METHODS.includes(paymentMethod)
  ) {
    fail(400, "Invalid payment method");
  }

  const validAmount = validateAmount(
    amountPaise,
    "Government fee amount"
  );

  const referenceRequired = [
    "upi",
    "card",
    "bank_transfer",
    "government_portal",
  ].includes(paymentMethod);

  const validReference = validateText(
    transactionReference,
    "Transaction reference",
    200,
    referenceRequired
  );

  const validReceipt = validateText(
    receiptNumber,
    "Receipt number",
    150
  );

  if (
    validReference &&
    record.governmentFeePayments.some(
      (payment) =>
        payment.transactionReference ===
          validReference
    )
  ) {
    fail(
      409,
      "Government fee transaction already recorded"
    );
  }

  if (
    validReceipt &&
    record.governmentFeePayments.some(
      (payment) =>
        payment.receiptNumber ===
          validReceipt
    )
  ) {
    fail(
      409,
      "Government fee receipt already recorded"
    );
  }

  if (
    !Number.isSafeInteger(
      record.totalGovernmentFeePaidPaise +
        validAmount
    )
  ) {
    fail(
      400,
      "Total government fee amount is too large"
    );
  }

  record.governmentFeePayments.push({
    feeType,

    amountPaise: validAmount,

    paymentMethod,

    transactionReference:
      validReference,

    receiptNumber:
      validReceipt,

    paidAt: validatePastDate(
      paidAt,
      "Payment date"
    ),

    recordedBy: user.id,

    remarks: validateText(
      remarks,
      "Payment remarks",
      500
    ),
  });

  addHistory(record, {
    action: "fee_recorded",

    note: `Government fee recorded: ${feeType}, ${validAmount} paise`,

    user,
  });

  await saveRTO(record);

  return {
    rtoId: record._id,

    payment:
      record.governmentFeePayments[
        record.governmentFeePayments.length - 1
      ],

    estimatedGovernmentFeePaise:
      record.estimatedGovernmentFeePaise,

    totalGovernmentFeePaidPaise:
      record.totalGovernmentFeePaidPaise,

    estimatedFeeBalancePaise:
      record.estimatedFeeBalancePaise,
  };
};

// ================= GET GOVERNMENT FEE DETAILS =================

export const getGovernmentFees = async ({
  rtoId,
  user,
}) => {
  const record = await findRTO(rtoId);

  checkAccess(record, user);

  return {
    rtoId: record._id,

    estimatedGovernmentFeePaise:
      record.estimatedGovernmentFeePaise,

    totalGovernmentFeePaidPaise:
      record.totalGovernmentFeePaidPaise,

    estimatedFeeBalancePaise:
      record.estimatedFeeBalancePaise,

    totalPayments:
      record.governmentFeePayments.length,

    payments:
      record.governmentFeePayments,
  };
};

// ================= CLOSE APPLICATION =================

const closeApplication = async ({
  rtoId,
  applicationType,
  targetStatus,
  reason,
  user,
}) => {
  requireStaff(user);

  const record = await findRTO(rtoId);

  const application = getApplication(
    record,
    applicationType
  );

  if (
    TERMINAL_STATUSES.includes(
      application.status
    )
  ) {
    fail(
      409,
      "Application is already closed"
    );
  }

  if (
    application.status === "not_started"
  ) {
    fail(
      409,
      "Application has not started"
    );
  }

  const validReason = validateText(
    reason,
    "Reason",
    500,
    true
  );

  const previousStatus =
    application.status;

  // Close any active appointment.

  for (
    const attempt of
    application.testAttempts
  ) {
    if (attempt.status === "scheduled") {
      attempt.status = "cancelled";

      attempt.cancellationReason =
        validReason;

      addHistory(record, {
        applicationType,

        action: "appointment_cancelled",

        note: `Appointment cancelled because application was ${targetStatus}`,

        user,
      });
    }
  }

  application.status = targetStatus;

  if (targetStatus === "rejected") {
    application.rejectionReason =
      validReason;

  } else {
    application.cancellationReason =
      validReason;
  }

  addHistory(record, {
    applicationType,

    action:
      targetStatus === "rejected"
        ? "application_rejected"
        : "application_cancelled",

    previousStatus,

    newStatus: application.status,

    note: validReason,

    user,
  });

  await saveRTO(record);

  return await populateRTO(record);
};

// ================= REJECT APPLICATION =================

export const rejectLicenceApplication =
  async ({
    rtoId,
    applicationType,
    reason,
    user,
  }) => {
    return await closeApplication({
      rtoId,
      applicationType,

      targetStatus: "rejected",

      reason,
      user,
    });
  };

// ================= CANCEL APPLICATION =================

export const cancelLicenceApplication =
  async ({
    rtoId,
    applicationType,
    reason,
    user,
  }) => {
    return await closeApplication({
      rtoId,
      applicationType,

      targetStatus: "cancelled",

      reason,
      user,
    });
  };

// ================= UPDATE RTO DETAILS =================

export const updateRTODetails = async ({
  rtoId,
  rtoOffice,
  rtoCode,
  estimatedGovernmentFeePaise,
  remarks,
  user,
}) => {
  requireStaff(user);

  const record = await findRTO(rtoId);

  const fields = {
    rtoOffice,
    rtoCode,
    estimatedGovernmentFeePaise,
    remarks,
  };

  if (
    !Object.values(fields).some(
      (value) => value !== undefined
    )
  ) {
    fail(400, "No update fields provided");
  }

  if (rtoOffice !== undefined) {
    record.rtoOffice = validateText(
      rtoOffice,
      "RTO office",
      200,
      true
    );
  }

  if (rtoCode !== undefined) {
    record.rtoCode = validateText(
      rtoCode,
      "RTO code",
      20,
      true
    ).toUpperCase();
  }

  if (
    estimatedGovernmentFeePaise !== undefined
  ) {
    record.estimatedGovernmentFeePaise =
      validateAmount(
        estimatedGovernmentFeePaise,
        "Estimated government fee",
        true
      );
  }

  if (remarks !== undefined) {
    record.remarks = validateText(
      remarks,
      "Remarks",
      1500
    );
  }

  addHistory(record, {
    action: "remarks_updated",

    note: "RTO administrative details updated",

    user,
  });

  await saveRTO(record);

  return await populateRTO(record);
};

// ================= GET RTO ELIGIBILITY =================

export const getRTOEligibility = async ({
  rtoId,
  user,
}) => {
  const record = await findRTO(rtoId);

  checkAccess(record, user);

  const latestAssessment =
    await progressModel
      .findOne({
        enrollment: record.enrollment,
      })
      .select(
        "overallScore performanceLevel readinessRecommendation safetyConcern lessonDate nextLessonFocus"
      )
      .sort({
        lessonDate: -1,
        _id: -1,
      });

  const ll = record.learnerLicence;

  const dl = record.drivingLicence;

  const reasons = [];

  if (ll.status !== "licence_issued") {
    reasons.push(
      "Learner licence has not been issued"
    );

  } else {
    if (record.isLearnerLicenceExpired) {
      reasons.push(
        "Learner licence has expired"
      );
    }

    if (
      record.daysUntilDLEligibility > 0
    ) {
      reasons.push(
        `Waiting period remaining: ${record.daysUntilDLEligibility} days`
      );
    }
  }

  if (dl.status === "licence_issued") {
    reasons.push(
      "Driving licence is already issued"
    );
  }

  if (
    ["rejected", "cancelled"].includes(
      dl.status
    )
  ) {
    reasons.push(
      `Driving licence application is ${dl.status}`
    );
  }

  const documentChecklist =
    getDocumentChecklist(
      record,
      "dl"
    );

  if (!documentChecklist.allVerified) {
    reasons.push(
      "Required driving licence documents are not verified"
    );
  }

  const canSubmitDLApplication =
    record.isEligibleForDLTest &&
    documentChecklist.allVerified &&
    dl.status === "documents_verified";

  const canScheduleDLTest =
    record.isEligibleForDLTest &&
    [
      "application_submitted",
      "test_failed",
    ].includes(dl.status);

  return {
    rtoId: record._id,

    learnerLicence: {
      status: ll.status,

      licenceNumber:
        ll.licenceNumber,

      issueDate:
        ll.issueDate,

      expiryDate:
        ll.expiryDate,

      estimatedSixMonthExpiryDate:
        ll.issueDate
          ? addCalendarMonths(
              ll.issueDate,
              6
            )
          : null,

      isExpired:
        record.isLearnerLicenceExpired,

      daysRemaining:
        record.learnerLicenceDaysRemaining,
    },

    drivingLicence: {
      status: dl.status,

      eligibilityDate:
        record.dlEligibilityDate,

      daysUntilEligibility:
        record.daysUntilDLEligibility,

      meetsDateEligibility:
        record.isEligibleForDLTest,

      canSubmitDLApplication,

      canScheduleDLTest,
    },

    documentChecklist,

    trainingReadiness: latestAssessment
      ? {
          overallScore:
            latestAssessment.overallScore,

          performanceLevel:
            latestAssessment.performanceLevel,

          recommendation:
            latestAssessment.readinessRecommendation,

          safetyConcern:
            latestAssessment.safetyConcern,

          lastAssessmentDate:
            latestAssessment.lessonDate,

          nextLessonFocus:
            latestAssessment.nextLessonFocus,
        }
      : null,

    reasons,

    nextAppointment:
      record.nextAppointment,
  };
};

// ================= GET UPCOMING APPOINTMENTS =================

export const getUpcomingRTOAppointments =
  async ({
    days = 7,
    page = 1,
    limit = 20,
    user,
  }) => {
    validateUser(user);

    if (
      !isStaff(user) &&
      user.role !== "learner"
    ) {
      fail(403, "Access denied");
    }

    const upcomingDays = Number(days);

    if (
      !Number.isInteger(upcomingDays) ||
      upcomingDays < 1 ||
      upcomingDays > 365
    ) {
      fail(400, "Days must be between 1 and 365");
    }

    const pagination = getPagination(
      page,
      limit
    );

    const now = new Date();

    const endDate = new Date(
      now.getTime() +
        upcomingDays * DAY_MS
    );

    const filter = {};

    if (user.role === "learner") {
      filter.learner =
        new mongoose.Types.ObjectId(
          user.id
        );
    }

    const [result] =
      await rtoModel.aggregate([
        {
          $match: filter,
        },
        {
          $project: {
            learner: 1,
            enrollment: 1,
            licenceClass: 1,
            rtoCode: 1,

            applications: [
              {
                applicationType: "ll",

                attempts:
                  "$learnerLicence.testAttempts",
              },
              {
                applicationType: "dl",

                attempts:
                  "$drivingLicence.testAttempts",
              },
            ],
          },
        },
        {
          $unwind: "$applications",
        },
        {
          $unwind: "$applications.attempts",
        },
        {
          $match: {
            "applications.attempts.status":
              "scheduled",

            "applications.attempts.appointmentDate": {
              $gte: now,
              $lte: endDate,
            },
          },
        },
        {
          $project: {
            _id: 0,

            rtoId: "$_id",

            learner: 1,

            enrollment: 1,

            licenceClass: 1,

            rtoCode: 1,

            applicationType:
              "$applications.applicationType",

            appointment:
              "$applications.attempts",
          },
        },
        {
          $facet: {
            appointments: [
              {
                $sort: {
                  "appointment.appointmentDate": 1,

                  "appointment._id": 1,
                },
              },
              {
                $skip: pagination.skip,
              },
              {
                $limit: pagination.limit,
              },
            ],

            total: [
              {
                $count: "count",
              },
            ],
          },
        },
      ]);

    const appointments =
      result?.appointments || [];

    await rtoModel.populate(
      appointments,
      {
        path: "learner",
        select: "name phone",
      }
    );

    const total =
      result?.total?.[0]?.count || 0;

    return {
      from: now,

      to: endDate,

      appointments,

      pagination: {
        page: pagination.page,

        limit: pagination.limit,

        total,

        totalPages: Math.ceil(
          total / pagination.limit
        ),
      },
    };
  };

// ================= GET EXPIRING LEARNER LICENCES =================

export const getExpiringLearnerLicences =
  async ({
    days = 30,
    page = 1,
    limit = 20,
    user,
  }) => {
    requireStaff(user);

    const expiryDays = Number(days);

    if (
      !Number.isInteger(expiryDays) ||
      expiryDays < 1 ||
      expiryDays > 365
    ) {
      fail(400, "Days must be between 1 and 365");
    }

    const pagination = getPagination(
      page,
      limit
    );

    const today =
      getISTDayStart(new Date());

    const endDate = new Date(
      today +
        (expiryDays + 1) * DAY_MS
    );

    const filter = {
      "learnerLicence.status":
        "licence_issued",

      "learnerLicence.expiryDate": {
        $gte: new Date(today),
        $lt: endDate,
      },

      "drivingLicence.status": {
        $ne: "licence_issued",
      },
    };

    const [records, total] =
      await Promise.all([
        rtoModel
          .find(filter)
          .select(
            "learner enrollment licenceClass learnerLicence.status learnerLicence.issueDate learnerLicence.expiryDate drivingLicence.status"
          )
          .populate(
            "learner",
            "name phone email"
          )
          .sort({
            "learnerLicence.expiryDate": 1,
            _id: 1,
          })
          .skip(pagination.skip)
          .limit(pagination.limit),

        rtoModel.countDocuments(filter),
      ]);

    const licences = records.map(
      (record) => ({
        rtoId: record._id,

        learner: record.learner,

        enrollment: record.enrollment,

        licenceClass: record.licenceClass,

        issueDate:
          record.learnerLicence.issueDate,

        expiryDate:
          record.learnerLicence.expiryDate,

        daysRemaining: Math.max(
          0,
          Math.round(
            (
              getISTDayStart(
                record.learnerLicence.expiryDate
              ) - today
            ) / DAY_MS
          )
        ),

        dlStatus:
          record.drivingLicence.status,
      })
    );

    return {
      licences,

      pagination: {
        page: pagination.page,

        limit: pagination.limit,

        total,

        totalPages: Math.ceil(
          total / pagination.limit
        ),
      },
    };
  };

// ================= GET RTO STATUS HISTORY =================

export const getRTOHistory = async ({
  rtoId,
  user,
}) => {
  const record = await findRTO(rtoId);

  checkAccess(record, user);

  await record.populate({
    path: "statusHistory.performedBy",
    select: "name role",
  });

  const history = [
    ...record.statusHistory,
  ].sort(
    (a, b) =>
      new Date(b.performedAt) -
      new Date(a.performedAt)
  );

  return {
    rtoId: record._id,

    totalEvents: history.length,

    history,
  };
};

// ================= GET RTO STATISTICS =================

export const getRTOStats = async ({
  user,
}) => {
  requireStaff(user);

  const today = new Date(
    getISTDayStart(new Date())
  );

  const expiryLimit = new Date(
    today.getTime() +
      31 * DAY_MS
  );

  const now = new Date();

  const upcomingLimit = new Date(
    now.getTime() +
      7 * DAY_MS
  );

  const [
    totalRecords,
    learnerLicencesIssued,
    drivingLicencesIssued,
    expiredLearnerLicences,
    expiringLearnerLicences,
    result,
  ] = await Promise.all([
    rtoModel.countDocuments(),

    rtoModel.countDocuments({
      "learnerLicence.status":
        "licence_issued",
    }),

    rtoModel.countDocuments({
      "drivingLicence.status":
        "licence_issued",
    }),

    rtoModel.countDocuments({
      "learnerLicence.status":
        "licence_issued",

      "learnerLicence.expiryDate": {
        $lt: today,
      },

      "drivingLicence.status": {
        $ne: "licence_issued",
      },
    }),

    rtoModel.countDocuments({
      "learnerLicence.status":
        "licence_issued",

      "learnerLicence.expiryDate": {
        $gte: today,
        $lt: expiryLimit,
      },

      "drivingLicence.status": {
        $ne: "licence_issued",
      },
    }),

    rtoModel.aggregate([
      {
        $facet: {
          byLLStatus: [
            {
              $group: {
                _id: "$learnerLicence.status",

                count: {
                  $sum: 1,
                },
              },
            },
          ],

          byDLStatus: [
            {
              $group: {
                _id: "$drivingLicence.status",

                count: {
                  $sum: 1,
                },
              },
            },
          ],

          byLicenceClass: [
            {
              $group: {
                _id: "$licenceClass",

                count: {
                  $sum: 1,
                },
              },
            },
          ],

          fees: [
            {
              $project: {
                estimated:
                  "$estimatedGovernmentFeePaise",

                paid: {
                  $sum:
                    "$governmentFeePayments.amountPaise",
                },
              },
            },
            {
              $group: {
                _id: null,

                totalEstimatedFeePaise: {
                  $sum: "$estimated",
                },

                totalPaidFeePaise: {
                  $sum: "$paid",
                },

                totalEstimatedBalancePaise: {
                  $sum: {
                    $max: [
                      0,
                      {
                        $subtract: [
                          "$estimated",
                          "$paid",
                        ],
                      },
                    ],
                  },
                },
              },
            },
            {
              $project: {
                _id: 0,
              },
            },
          ],

          testResults: [
            {
              $project: {
                attempts: {
                  $concatArrays: [
                    "$learnerLicence.testAttempts",
                    "$drivingLicence.testAttempts",
                  ],
                },
              },
            },
            {
              $unwind: "$attempts",
            },
            {
              $group: {
                _id: "$attempts.status",

                count: {
                  $sum: 1,
                },
              },
            },
          ],

          upcomingAppointments: [
            {
              $project: {
                attempts: {
                  $concatArrays: [
                    "$learnerLicence.testAttempts",
                    "$drivingLicence.testAttempts",
                  ],
                },
              },
            },
            {
              $unwind: "$attempts",
            },
            {
              $match: {
                "attempts.status":
                  "scheduled",

                "attempts.appointmentDate": {
                  $gte: now,
                  $lte: upcomingLimit,
                },
              },
            },
            {
              $count: "count",
            },
          ],
        },
      },
    ]),
  ]);

  const stats = result[0] || {};

  const testResults =
    stats.testResults || [];

  const passed =
    testResults.find(
      (item) => item._id === "passed"
    )?.count || 0;

  const failed =
    testResults.find(
      (item) => item._id === "failed"
    )?.count || 0;

  const evaluatedAttempts =
    passed + failed;

  const passPercentage =
    evaluatedAttempts > 0
      ? Number(
          (
            (passed / evaluatedAttempts) *
            100
          ).toFixed(2)
        )
      : null;

  return {
    totalRecords,

    learnerLicencesIssued,

    drivingLicencesIssued,

    expiredLearnerLicences,

    expiringWithin30Days:
      expiringLearnerLicences,

    upcomingAppointmentsWithin7Days:
      stats.upcomingAppointments?.[0]?.count ||
      0,

    byLLStatus:
      stats.byLLStatus || [],

    byDLStatus:
      stats.byDLStatus || [],

    byLicenceClass:
      stats.byLicenceClass || [],

    testResults,

    testPerformance: {
      passed,

      failed,

      evaluatedAttempts,

      passPercentage,
    },

    governmentFees:
      stats.fees?.[0] || {
        totalEstimatedFeePaise: 0,

        totalPaidFeePaise: 0,

        totalEstimatedBalancePaise: 0,
      },
  };
};
