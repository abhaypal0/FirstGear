import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

import enrollmentModel from "../models/enrollment.model.js";
import paymentModel from "../models/payment.model.js";
import courseModel from "../models/course.model.js";
import leadModel from "../models/lead.model.js";
import userModel from "../models/user.model.js";

// ================= HELPERS =================

const generateNumber = (prefix) =>
  `${prefix}-${randomUUID().toUpperCase()}`;

const createCredits = (total) => ({
  total,
  available: total,
  reserved: 0,
  completed: 0,
  forfeited: 0,
});

const isStaff = (user) =>
  ["owner", "admin"].includes(user.role);

const validId = (id) =>
  typeof id === "string" &&
  mongoose.isValidObjectId(id);

const paymentMethods = [
  "cash",
  "upi",
  "card",
  "bank_transfer",
];

const fail = (status, message) => {
  const error = new Error(message);
  error.status = status;
  throw error;
};

const handleError = (res, error) => {
  console.error("Enrollment Error:", error.message);

  if (error.status) {
    return res.status(error.status).json({
      message: error.message,
      success: false,
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      message: "Duplicate enrollment or transaction",
      success: false,
    });
  }

  if (
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    return res.status(400).json({
      message: error.message,
      success: false,
    });
  }

  return res.status(500).json({
    message: "Enrollment operation failed",
    success: false,
  });
};

const toPaise = (amount) => {
  if (
    typeof amount !== "number" ||
    !Number.isFinite(amount) ||
    amount < 0
  ) {
    fail(400, "Invalid monetary amount");
  }

  const paise = Math.round(amount * 100);

  if (
    !Number.isSafeInteger(paise) ||
    Math.abs(amount * 100 - paise) > 0.00001
  ) {
    fail(400, "Invalid monetary precision");
  }

  return paise;
};


// ================= PAYMENT HELPER =================

const savePayment = async ({
  enrollment,
  amountPaise,
  paymentMethod,
  transactionId,
  remarks,
  receivedBy,
  paymentType = "course_fee",
  session,
}) => {
  if (
    !Number.isSafeInteger(amountPaise) ||
    amountPaise <= 0
  ) {
    fail(400, "Payment amount must be positive");
  }

  if (!paymentMethods.includes(paymentMethod)) {
    fail(400, "Invalid payment method");
  }

  if (
    paymentMethod !== "cash" &&
    (
      typeof transactionId !== "string" ||
      !transactionId.trim()
    )
  ) {
    fail(400, "Transaction ID is required");
  }

  const [payment] = await paymentModel.create(
    [
      {
        receiptNumber: generateNumber("FG-RCP"),
        enrollment: enrollment._id,
        learner: enrollment.learner,
        amountPaise,
        paymentMethod,
        paymentType,

        transactionId:
          typeof transactionId === "string"
            ? transactionId.trim() || undefined
            : undefined,

        remarks,
        status: "success",
        paidAt: new Date(),
        receivedBy,
      },
    ],
    { session }
  );

  return payment;
};


// ================= CREATE ENROLLMENT HELPER =================

const createEnrollmentRecord = async ({
  body,
  lead,
  createdBy,
  session,
}) => {
  const {
    learnerId,
    pickupAddress,
    emergencyContact,
    drivingLicenceVerified = false,
    discount = 0,
    initialPayment = 0,
    paymentMethod,
    transactionId,
    quantity = 1,
  } = body;

  const courseId =
    body.courseId ||
    lead?.interestedCourse?.toString();

  if (!validId(learnerId) || !validId(courseId)) {
    fail(400, "Valid learner and course IDs are required");
  }

  const learner = await userModel
    .findOne({
      _id: learnerId,
      role: "learner",
      status: "active",
      verified: true,
    })
    .session(session);

  if (!learner) {
    fail(404, "Active verified learner not found");
  }

  // Prevent linking an unrelated learner to a lead

  if (lead && lead.phone !== learner.phone) {
    fail(400, "Lead and learner phone numbers do not match");
  }

  const course = await courseModel
    .findOne({
      _id: courseId,
      isActive: true,
    })
    .session(session);

  if (!course) {
    fail(404, "Active course not found");
  }

  if (
    course.requiresDrivingLicence &&
    drivingLicenceVerified !== true
  ) {
    fail(400, "Driving licence verification is required");
  }

  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > 100
  ) {
    fail(400, "Invalid lesson quantity");
  }

  if (
    course.pricingType === "package" &&
    quantity !== 1
  ) {
    fail(400, "Package quantity must be one");
  }

  const multiplier =
    course.pricingType === "per_lesson"
      ? quantity
      : 1;

  const courseFeePaise =
    toPaise(course.price) * multiplier;

  const discountPaise = toPaise(discount);

  const paidAmountPaise = toPaise(initialPayment);

  if (
    !Number.isSafeInteger(courseFeePaise) ||
    discountPaise > courseFeePaise
  ) {
    fail(400, "Invalid course fee or discount");
  }

  const totalFeePaise =
    courseFeePaise - discountPaise;

  if (paidAmountPaise > totalFeePaise) {
    fail(400, "Payment exceeds total course fee");
  }

  // Save historical course configuration

  const courseSnapshot = {
    name: course.name,
    vehicleType: course.vehicleType,
    pricingType: course.pricingType,
    price: course.price,
    lessonCount: course.lessonCount,
    durationMins: course.durationMins,
    simulatorSessions: course.simulatorSessions,

    includesHomePickup:
      course.includesHomePickup,

    includesTheory:
      course.includesTheory,

    includesRoadSignsClass:
      course.includesRoadSignsClass,

    includesRtoAssistance:
      course.includesRtoAssistance,

    includesTestDayVehicle:
      course.includesTestDayVehicle,

    requiresDrivingLicence:
      course.requiresDrivingLicence,

    govtRtoFee: course.govtRtoFee,
    extraLessonRate: course.extraLessonRate,
  };

  // Activate after first payment or zero-fee admission

  const isActive =
    paidAmountPaise > 0 || totalFeePaise === 0;

  const [enrollment] = await enrollmentModel.create(
    [
      {
        enrollmentNumber: generateNumber("FG-ENR"),

        learner: learner._id,
        course: course._id,
        lead: lead?._id || null,

        courseSnapshot,

        practicalCredits: createCredits(
          course.lessonCount * multiplier
        ),

        simulatorCredits: createCredits(
          course.simulatorSessions * multiplier
        ),

        courseFeePaise,
        discountPaise,
        totalFeePaise,
        paidAmountPaise,

        pickupAddress,
        emergencyContact,

        drivingLicenceVerified:
          drivingLicenceVerified === true,

        status: isActive ? "active" : "pending",

        activatedAt: isActive ? new Date() : null,

        createdBy,
      },
    ],
    { session }
  );

  let payment = null;

  if (paidAmountPaise > 0) {
    payment = await savePayment({
      enrollment,
      amountPaise: paidAmountPaise,
      paymentMethod,
      transactionId,
      receivedBy: createdBy,
      remarks: "Initial admission payment",
      session,
    });
  }

  return { enrollment, payment };
};


// ================= SEARCH REGISTERED LEARNERS =================

export const searchLearners = async (req, res) => {
  try {
    const { search = "", phone = "" } = req.query;

    if (typeof search !== "string" || typeof phone !== "string") {
      fail(400, "Invalid search parameters");
    }

    const term = search.trim();
    const phoneNumber = phone.trim();

    if (term.length > 80) {
      fail(400, "Search term is too long");
    }

    if (phoneNumber && !/^[6-9]\d{9}$/.test(phoneNumber)) {
      fail(400, "Invalid phone number");
    }

    if (!phoneNumber && term.length < 2) {
      fail(400, "Enter at least two search characters");
    }

    const filter = {
      role: "learner",
      verified: true,
      status: "active",
    };

    if (phoneNumber) {
      filter.phone = phoneNumber;
    }

    if (term) {
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { name: { $regex: escaped, $options: "i" } },
        { email: { $regex: escaped, $options: "i" } },
        { phone: { $regex: escaped } },
      ];
    }

    const learners = await userModel
      .find(filter)
      .select("_id name email phone")
      .sort({ name: 1, _id: 1 })
      .limit(20)
      .lean();

    res.set("Cache-Control", "no-store");

    return res.status(200).json({
      success: true,
      count: learners.length,
      learners,
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ================= DIRECT ENROLLMENT =================

export const createEnrollment = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      result = await createEnrollmentRecord({
        body: req.body,
        lead: null,
        createdBy: req.user.id,
        session,
      });
    });

    return res.status(201).json({
      message: "Enrollment created successfully",
      success: true,
      ...result,
    });

  } catch (error) {
    return handleError(res, error);

  } finally {
    await session.endSession();
  }
};


// ================= CONVERT LEAD =================

export const convertLead = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { leadId } = req.params;

    if (!validId(leadId)) {
      fail(400, "Invalid lead ID");
    }

    let result;

    await session.withTransaction(async () => {
      const lead = await leadModel
        .findById(leadId)
        .session(session);

      if (!lead) {
        fail(404, "Lead not found");
      }

      if (lead.status === "converted") {
        fail(409, "Lead is already converted");
      }

      if (lead.status === "lost") {
        fail(400, "Reopen the lost lead before conversion");
      }

      result = await createEnrollmentRecord({
        body: req.body,
        lead,
        createdBy: req.user.id,
        session,
      });

      lead.status = "converted";

      lead.convertedLearner =
        result.enrollment.learner;

      lead.convertedEnrollment =
        result.enrollment._id;

      lead.convertedAt = new Date();

      lead.nextFollowUp = null;

      await lead.save({ session });
    });

    return res.status(201).json({
      message: "Lead converted successfully",
      success: true,
      ...result,
    });

  } catch (error) {
    return handleError(res, error);

  } finally {
    await session.endSession();
  }
};


// ================= GET ALL ENROLLMENTS =================

export const getAllEnrollments = async (req, res) => {
  try {
    const {
      status,
      paymentStatus,
      courseId,
      learnerId,
    } = req.query;

    const filter = {};

    const statuses = [
      "pending",
      "active",
      "on_hold",
      "completed",
      "cancelled",
    ];

    if (status) {
      if (!statuses.includes(status)) {
        fail(400, "Invalid status");
      }

      filter.status = status;
    }

    if (paymentStatus) {
      if (
        !["unpaid", "partial", "paid"].includes(
          paymentStatus
        )
      ) {
        fail(400, "Invalid payment status");
      }

      filter.paymentStatus = paymentStatus;
    }

    if (courseId) {
      if (!validId(courseId)) {
        fail(400, "Invalid course ID");
      }

      filter.course = courseId;
    }

    if (learnerId) {
      if (!validId(learnerId)) {
        fail(400, "Invalid learner ID");
      }

      filter.learner = learnerId;
    }

    const page = Math.max(
      1,
      parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      100,
      Math.max(
        1,
        parseInt(req.query.limit, 10) || 10
      )
    );

    const [enrollments, total] = await Promise.all([
      enrollmentModel
        .find(filter)
        .populate("learner", "name email phone")
        .populate("course", "name vehicleType")
        .populate("createdBy", "name role")
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit),

      enrollmentModel.countDocuments(filter),
    ]);

    return res.status(200).json({
      message: "Enrollments fetched successfully",
      success: true,
      enrollments,

      pagination: {
        total,
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        limit,
      },
    });

  } catch (error) {
    return handleError(res, error);
  }
};


// ================= MY ENROLLMENTS =================

export const getMyEnrollments = async (req, res) => {
  try {
    const enrollments = await enrollmentModel
      .find({
        learner: req.user.id,
      })
      .populate("course", "name vehicleType")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Enrollments fetched successfully",
      success: true,
      enrollments,
    });

  } catch (error) {
    return handleError(res, error);
  }
};


// ================= GET SINGLE ENROLLMENT =================

export const getEnrollmentById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!validId(id)) {
      fail(400, "Invalid enrollment ID");
    }

    const filter = { _id: id };

    // Learners can access only their own enrollments

    if (!isStaff(req.user)) {
      filter.learner = req.user.id;
    }

    const enrollment = await enrollmentModel
      .findOne(filter)
      .populate("learner", "name email phone")
      .populate("course", "name vehicleType")
      .populate("createdBy", "name role");

    if (!enrollment) {
      fail(404, "Enrollment not found");
    }

    return res.status(200).json({
      message: "Enrollment fetched successfully",
      success: true,
      enrollment,
    });

  } catch (error) {
    return handleError(res, error);
  }
};


// ================= RECORD INSTALLMENT =================

export const recordPayment = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { id } = req.params;

    const {
      amount,
      paymentMethod,
      transactionId,
      remarks,
    } = req.body;

    if (!validId(id)) {
      fail(400, "Invalid enrollment ID");
    }

    const amountPaise = toPaise(amount);

    if (amountPaise <= 0) {
      fail(400, "Payment must be greater than zero");
    }

    let enrollment;
    let payment;

    await session.withTransaction(async () => {
      enrollment = await enrollmentModel
        .findById(id)
        .session(session);

      if (!enrollment) {
        fail(404, "Enrollment not found");
      }

      if (enrollment.status === "cancelled") {
        fail(400, "Enrollment is cancelled");
      }

      const dueAmount =
        enrollment.totalFeePaise -
        enrollment.paidAmountPaise;

      if (amountPaise > dueAmount) {
        fail(400, "Payment exceeds remaining balance");
      }

      payment = await savePayment({
        enrollment,
        amountPaise,
        paymentMethod,
        transactionId,
        remarks,
        receivedBy: req.user.id,
        session,
      });

      enrollment.paidAmountPaise += amountPaise;

      if (enrollment.status === "pending") {
        enrollment.status = "active";
        enrollment.activatedAt = new Date();
      }

      // Model middleware calculates paymentStatus

      await enrollment.save({ session });
    });

    return res.status(201).json({
      message: "Payment recorded successfully",
      success: true,
      payment,
      enrollment,
    });

  } catch (error) {
    return handleError(res, error);

  } finally {
    await session.endSession();
  }
};


// ================= GET PAYMENT HISTORY =================

export const getPaymentHistory = async (req, res) => {
  try {
    const { id } = req.params;

    if (!validId(id)) {
      fail(400, "Invalid enrollment ID");
    }

    const filter = { _id: id };

    if (!isStaff(req.user)) {
      filter.learner = req.user.id;
    }

    const enrollment =
      await enrollmentModel.findOne(filter);

    if (!enrollment) {
      fail(404, "Enrollment not found");
    }

    const payments = await paymentModel
      .find({
        enrollment: enrollment._id,
      })
      .populate("receivedBy", "name role")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Payment history fetched successfully",
      success: true,

      summary: {
        totalFeePaise: enrollment.totalFeePaise,
        paidAmountPaise: enrollment.paidAmountPaise,
        dueAmountPaise: enrollment.dueAmountPaise,
        paymentStatus: enrollment.paymentStatus,
      },

      payments,
    });

  } catch (error) {
    return handleError(res, error);
  }
};


// ================= PURCHASE EXTRA LESSONS =================

export const purchaseExtraLessons = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { id } = req.params;

    const {
      quantity,
      paymentMethod,
      transactionId,
    } = req.body;

    if (!validId(id)) {
      fail(400, "Invalid enrollment ID");
    }

    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 100
    ) {
      fail(400, "Invalid lesson quantity");
    }

    let enrollment;
    let payment;

    await session.withTransaction(async () => {
      enrollment = await enrollmentModel
        .findById(id)
        .session(session);

      if (!enrollment) {
        fail(404, "Enrollment not found");
      }

      if (enrollment.status !== "active") {
        fail(400, "Enrollment must be active");
      }

      const amountPaise =
        toPaise(
          enrollment.courseSnapshot.extraLessonRate
        ) * quantity;

      payment = await savePayment({
        enrollment,
        amountPaise,
        paymentMethod,
        transactionId,
        paymentType: "extra_lesson",
        remarks: `${quantity} extra practical lessons`,
        receivedBy: req.user.id,
        session,
      });

      enrollment.practicalCredits.total += quantity;

      enrollment.practicalCredits.available += quantity;

      enrollment.totalFeePaise += amountPaise;

      enrollment.paidAmountPaise += amountPaise;

      await enrollment.save({ session });
    });

    return res.status(201).json({
      message: "Extra lessons purchased successfully",
      success: true,
      enrollment,
      payment,
    });

  } catch (error) {
    return handleError(res, error);

  } finally {
    await session.endSession();
  }
};


// ================= UPDATE ENROLLMENT STATUS =================

export const updateEnrollmentStatus = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { id } = req.params;

    const {
      status,
      cancellationReason,
    } = req.body;

    if (!validId(id)) {
      fail(400, "Invalid enrollment ID");
    }

    const transitions = {
      pending: ["active", "cancelled"],
      active: ["on_hold", "completed", "cancelled"],
      on_hold: ["active", "cancelled"],
      completed: [],
      cancelled: [],
    };

    let enrollment;

    await session.withTransaction(async () => {
      enrollment = await enrollmentModel
        .findById(id)
        .session(session);

      if (!enrollment) {
        fail(404, "Enrollment not found");
      }

      if (
        !transitions[enrollment.status].includes(status)
      ) {
        fail(400, "Invalid enrollment status transition");
      }

      const practical = enrollment.practicalCredits;
      const simulator = enrollment.simulatorCredits;

      if (
        ["completed", "cancelled", "on_hold"].includes(status) &&
        (practical.reserved > 0 || simulator.reserved > 0)
      ) {
        fail(409, "Resolve reserved lessons first");
      }

      if (status === "active") {
        if (
          enrollment.paidAmountPaise === 0 &&
          enrollment.totalFeePaise > 0
        ) {
          fail(400, "Initial payment is required");
        }

        enrollment.activatedAt =
          enrollment.activatedAt || new Date();
      }

      if (status === "completed") {
        if (
          practical.completed !== practical.total ||
          simulator.completed !== simulator.total
        ) {
          fail(400, "Required training is incomplete");
        }

        if (
          enrollment.courseSnapshot.includesTheory &&
          !enrollment.theoryCompleted
        ) {
          fail(400, "Theory class is incomplete");
        }

        if (
          enrollment.courseSnapshot.includesRoadSignsClass &&
          !enrollment.roadSignsCompleted
        ) {
          fail(400, "Road signs class is incomplete");
        }

        if (
          enrollment.paidAmountPaise !==
          enrollment.totalFeePaise
        ) {
          fail(400, "Outstanding payment is pending");
        }

        enrollment.completedAt = new Date();
      }

      if (status === "cancelled") {
        if (
          typeof cancellationReason !== "string" ||
          !cancellationReason.trim()
        ) {
          fail(400, "Cancellation reason is required");
        }

        enrollment.cancellationReason =
          cancellationReason.trim();

        enrollment.cancelledAt = new Date();
      }

      enrollment.status = status;

      await enrollment.save({ session });
    });

    return res.status(200).json({
      message: "Enrollment status updated successfully",
      success: true,
      enrollment,
    });

  } catch (error) {
    return handleError(res, error);

  } finally {
    await session.endSession();
  }
};
