
import mongoose from "mongoose";

// ================= DOCUMENT TYPES =================

export const DOCUMENT_TYPES = [
  "identity_proof",
  "address_proof",
  "age_proof",
  "passport_photo",
  "signature",
  "medical_certificate",
  "physical_fitness_declaration",
  "learner_licence",
  "other",
];

// ================= LICENCE CLASSES =================

export const LICENCE_CLASSES = [
  "MCWOG",
  "MCWG",
  "LMV",
];

// ================= APPLICATION STATUSES =================

export const RTO_STATUSES = [
  "documents_pending",
  "documents_under_review",
  "documents_verified",
  "ll_application_submitted",
  "ll_test_scheduled",
  "ll_test_failed",
  "ll_test_passed",
  "ll_issued",
  "ll_expired",
  "dl_application_submitted",
  "dl_test_scheduled",
  "dl_test_failed",
  "dl_test_passed",
  "dl_issued",
  "on_hold",
  "cancelled",
];

// ================= DOCUMENT SCHEMA =================

const documentSchema = new mongoose.Schema(
  {
    documentType: {
      type: String,
      enum: DOCUMENT_TYPES,
      required: true,
    },

    documentName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    // Store only masked references.
    // Do not store full Aadhaar numbers.

    documentReference: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    status: {
      type: String,
      enum: [
        "pending",
        "submitted",
        "verified",
        "rejected",
      ],
      default: "pending",
    },

    submittedAt: {
      type: Date,
      default: null,
    },

    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    verifiedAt: {
      type: Date,
      default: null,
    },

    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    remarks: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// ================= TEST APPOINTMENT SCHEMA =================

const appointmentSchema = new mongoose.Schema(
  {
    testType: {
      type: String,
      enum: ["LL", "DL"],
      required: true,
    },

    appointmentDate: {
      type: Date,
      required: true,
    },

    appointmentReference: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    rtoOffice: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    attemptNumber: {
      type: Number,
      required: true,
      min: 1,

      validate: {
        validator: Number.isSafeInteger,
        message: "Attempt number must be an integer",
      },
    },

    status: {
      type: String,
      enum: [
        "scheduled",
        "completed",
        "cancelled",
        "rescheduled",
        "no_show",
      ],
      default: "scheduled",
    },

    result: {
      type: String,
      enum: [
        "pending",
        "passed",
        "failed",
      ],
      default: "pending",
    },

    resultDate: {
      type: Date,
      default: null,
    },

    resultRecordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    remarks: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    scheduledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// ================= LEARNER LICENCE SCHEMA =================

const learnerLicenceSchema = new mongoose.Schema(
  {
    applicationNumber: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 100,
      default: "",
    },

    applicationDate: {
      type: Date,
      default: null,
    },

    licenceNumber: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 100,
      default: "",
    },

    issueDate: {
      type: Date,
      default: null,
    },

    expiryDate: {
      type: Date,
      default: null,
    },

    eligibleForDLFrom: {
      type: Date,
      default: null,
    },

    licenceClasses: {
      type: [
        {
          type: String,
          enum: LICENCE_CLASSES,
        },
      ],
      default: [],
    },

    issuedByRTO: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },

    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    verifiedAt: {
      type: Date,
      default: null,
    },
  },
  {
    _id: false,
  }
);

// ================= PERMANENT LICENCE SCHEMA =================

const drivingLicenceSchema = new mongoose.Schema(
  {
    applicationNumber: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 100,
      default: "",
    },

    applicationDate: {
      type: Date,
      default: null,
    },

    licenceNumber: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 100,
      default: "",
    },

    issueDate: {
      type: Date,
      default: null,
    },

    expiryDate: {
      type: Date,
      default: null,
    },

    licenceClasses: {
      type: [
        {
          type: String,
          enum: LICENCE_CLASSES,
        },
      ],
      default: [],
    },

    issuedByRTO: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },

    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    verifiedAt: {
      type: Date,
      default: null,
    },
  },
  {
    _id: false,
  }
);

// ================= PREVIOUS LEARNER LICENCE SCHEMA =================

const previousLearnerLicenceSchema =
  new mongoose.Schema(
    {
      licence: {
        type: learnerLicenceSchema,
        required: true,
      },

      reason: {
        type: String,
        required: true,
        trim: true,
        maxlength: 500,
      },

      archivedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },

      archivedAt: {
        type: Date,
        default: Date.now,
      },
    }
  );

// ================= RTO FEE PAYMENT SCHEMA =================

const feePaymentSchema = new mongoose.Schema(
  {
    amountPaise: {
      type: Number,
      required: true,
      min: 1,

      validate: {
        validator: Number.isSafeInteger,
        message: "Payment amount must be an integer",
      },
    },

    feeType: {
      type: String,
      enum: [
        "ll_application",
        "ll_test",
        "dl_application",
        "dl_test",
        "retest",
        "other",
      ],
      required: true,
    },

    paymentMethod: {
      type: String,
      enum: [
        "cash",
        "upi",
        "card",
        "bank_transfer",
        "government_portal",
        "other",
      ],
      required: true,
    },

    transactionReference: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },

    paidAt: {
      type: Date,
      default: Date.now,
    },

    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    remarks: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// ================= STATUS HISTORY SCHEMA =================

const statusHistorySchema = new mongoose.Schema(
  {
    previousStatus: {
      type: String,
      enum: [...RTO_STATUSES, null],
      default: null,
    },

    newStatus: {
      type: String,
      enum: RTO_STATUSES,
      required: true,
    },

    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    note: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },

    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    performedAt: {
      type: Date,
      default: Date.now,
    },
  }
);

// ================= MAIN RTO SCHEMA =================

const rtoSchema = new mongoose.Schema(
  {
    // ================= REFERENCES =================

    enrollment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Enrollment",
      required: true,
      unique: true,
    },

    learner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // ================= APPLICATION DETAILS =================

    applicationType: {
      type: String,
      enum: [
        "ll_and_dl",
        "dl_only",
        "ll_only",
      ],
      default: "ll_and_dl",
    },

    licenceClasses: {
      type: [
        {
          type: String,
          enum: LICENCE_CLASSES,
        },
      ],

      required: true,

      validate: {
        validator: function (classes) {
          return (
            Array.isArray(classes) &&
            classes.length > 0 &&
            new Set(classes).size === classes.length
          );
        },

        message:
          "At least one unique licence class is required",
      },
    },

    rtoOffice: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    rtoCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 20,
    },

    // ================= DOCUMENT MANAGEMENT =================

    documents: {
      type: [documentSchema],
      default: [],
    },

    // ================= LEARNER LICENCE =================

    learnerLicence: {
      type: learnerLicenceSchema,
      default: () => ({}),
    },

    previousLearnerLicences: {
      type: [previousLearnerLicenceSchema],
      default: [],
    },

    // ================= PERMANENT LICENCE =================

    drivingLicence: {
      type: drivingLicenceSchema,
      default: () => ({}),
    },

    // ================= TEST APPOINTMENTS =================

    appointments: {
      type: [appointmentSchema],
      default: [],
    },

    // ================= RTO FEES =================

    totalRtoFeePaise: {
      type: Number,
      required: true,
      min: 0,

      validate: {
        validator: Number.isSafeInteger,
        message: "RTO fee must be an integer",
      },
    },

    paidRtoFeePaise: {
      type: Number,
      min: 0,
      default: 0,

      validate: {
        validator: Number.isSafeInteger,
        message: "Paid RTO fee must be an integer",
      },
    },

    feePaymentStatus: {
      type: String,
      enum: [
        "pending",
        "partially_paid",
        "paid",
      ],
      default: "pending",
    },

    feePayments: {
      type: [feePaymentSchema],
      default: [],
    },

    // ================= APPLICATION STATUS =================

    status: {
      type: String,
      enum: RTO_STATUSES,
      default: "documents_pending",
    },

    previousStatus: {
      type: String,
      enum: [...RTO_STATUSES, null],
      default: null,
    },

    holdReason: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    // ================= COMPLETION DETAILS =================

    completedAt: {
      type: Date,
      default: null,
    },

    completedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // ================= CANCELLATION DETAILS =================

    cancelledAt: {
      type: Date,
      default: null,
    },

    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // ================= ADMIN NOTES =================

    remarks: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    // ================= AUDIT HISTORY =================

    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },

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
  }
);

// ================= DATE HELPERS =================

// Convert a date to the start of its
// calendar day in Asia/Kolkata.

const getISTDayStart = (date) => {
  const parts = new Intl.DateTimeFormat(
    "en-GB",
    {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }
  ).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [
      part.type,
      part.value,
    ])
  );

  return new Date(
    Date.UTC(
      Number(values.year),
      Number(values.month) - 1,
      Number(values.day)
    ) -
      330 * 60 * 1000
  );
};

const DAY_MS = 24 * 60 * 60 * 1000;

// ================= PRE VALIDATION =================

rtoSchema.pre("validate", function () {
  const now = new Date();

  const today = getISTDayStart(now);

  const ll = this.learnerLicence;

  const dl = this.drivingLicence;

  // ================= LEARNER LICENCE VALIDATION =================

  if (ll?.issueDate) {
    const issueDay = getISTDayStart(
      ll.issueDate
    );

    if (issueDay > today) {
      this.invalidate(
        "learnerLicence.issueDate",
        "Learner licence issue date cannot be in the future"
      );
    }

    // Calculate 30 calendar days in IST.

    ll.eligibleForDLFrom = new Date(
      issueDay.getTime() + 30 * DAY_MS
    );

    if (!ll.licenceNumber) {
      this.invalidate(
        "learnerLicence.licenceNumber",
        "Learner licence number is required"
      );
    }

    // Record actual expiry date from the licence.

    if (!ll.expiryDate) {
      this.invalidate(
        "learnerLicence.expiryDate",
        "Learner licence expiry date is required"
      );
    }

    if (
      ll.expiryDate &&
      getISTDayStart(ll.expiryDate) <= issueDay
    ) {
      this.invalidate(
        "learnerLicence.expiryDate",
        "Learner licence expiry must be after issue date"
      );
    }

    if (!ll.licenceClasses?.length) {
      this.invalidate(
        "learnerLicence.licenceClasses",
        "Learner licence classes are required"
      );
    }
  } else {
    ll.eligibleForDLFrom = null;

    if (ll.licenceNumber || ll.expiryDate) {
      this.invalidate(
        "learnerLicence.issueDate",
        "Learner licence issue date is required"
      );
    }
  }

  // ================= LL APPLICATION DATE =================

  if (
    ll.applicationDate &&
    ll.applicationDate > now
  ) {
    this.invalidate(
      "learnerLicence.applicationDate",
      "Application date cannot be in the future"
    );
  }

  if (
    ll.applicationDate &&
    ll.issueDate &&
    getISTDayStart(ll.applicationDate) >
      getISTDayStart(ll.issueDate)
  ) {
    this.invalidate(
      "learnerLicence.issueDate",
      "Licence issue date cannot precede application date"
    );
  }

  // ================= DRIVING LICENCE VALIDATION =================

  if (dl?.issueDate) {
    if (
      getISTDayStart(dl.issueDate) > today
    ) {
      this.invalidate(
        "drivingLicence.issueDate",
        "Driving licence issue date cannot be in the future"
      );
    }

    if (!dl.licenceNumber) {
      this.invalidate(
        "drivingLicence.licenceNumber",
        "Driving licence number is required"
      );
    }

    if (!dl.expiryDate) {
      this.invalidate(
        "drivingLicence.expiryDate",
        "Driving licence expiry date is required"
      );
    }

    if (
      dl.expiryDate &&
      getISTDayStart(dl.expiryDate) <=
        getISTDayStart(dl.issueDate)
    ) {
      this.invalidate(
        "drivingLicence.expiryDate",
        "Driving licence expiry must be after issue date"
      );
    }

    if (!dl.licenceClasses?.length) {
      this.invalidate(
        "drivingLicence.licenceClasses",
        "Driving licence classes are required"
      );
    }

    if (
      ll.eligibleForDLFrom &&
      getISTDayStart(dl.issueDate) <
        ll.eligibleForDLFrom
    ) {
      this.invalidate(
        "drivingLicence.issueDate",
        "Driving licence issue date precedes the eligibility date"
      );
    }
  } else if (
    dl.licenceNumber ||
    dl.expiryDate
  ) {
    this.invalidate(
      "drivingLicence.issueDate",
      "Driving licence issue date is required"
    );
  }

  // ================= DL APPLICATION DATE =================

  if (
    dl.applicationDate &&
    dl.applicationDate > now
  ) {
    this.invalidate(
      "drivingLicence.applicationDate",
      "Application date cannot be in the future"
    );
  }

  if (
    dl.applicationDate &&
    dl.issueDate &&
    getISTDayStart(dl.applicationDate) >
      getISTDayStart(dl.issueDate)
  ) {
    this.invalidate(
      "drivingLicence.issueDate",
      "Licence issue date cannot precede application date"
    );
  }

  // ================= LICENCE CLASS VALIDATION =================

  for (const licence of [ll, dl]) {
    const classes =
      licence.licenceClasses || [];

    if (
      new Set(classes).size !== classes.length
    ) {
      this.invalidate(
        "licenceClasses",
        "Duplicate licence classes are not allowed"
      );
    }
  }

  // ================= DOCUMENT VALIDATION =================

  const documentTypes = new Set();

  for (const document of this.documents || []) {
    if (
      document.documentType !== "other" &&
      documentTypes.has(document.documentType)
    ) {
      this.invalidate(
        "documents",
        `Duplicate document type: ${document.documentType}`
      );
    }

    documentTypes.add(
      document.documentType
    );

    if (
      ["submitted", "verified", "rejected"]
        .includes(document.status) &&
      (
        !document.submittedAt ||
        !document.submittedBy
      )
    ) {
      this.invalidate(
        "documents",
        "Document submission details are required"
      );
    }

    if (
      ["verified", "rejected"].includes(
        document.status
      ) &&
      (
        !document.verifiedBy ||
        !document.verifiedAt
      )
    ) {
      this.invalidate(
        "documents",
        "Document review details are required"
      );
    }

    if (
      document.status === "rejected" &&
      !document.rejectionReason?.trim()
    ) {
      this.invalidate(
        "documents",
        "Document rejection reason is required"
      );
    }
  }

  // ================= APPOINTMENT VALIDATION =================

  const activeAppointments = new Set();

  const attemptKeys = new Set();

  for (const appointment of
    this.appointments || []) {

    const attemptKey =
      `${appointment.testType}:${appointment.attemptNumber}`;

    if (attemptKeys.has(attemptKey)) {
      this.invalidate(
        "appointments",
        "Duplicate test attempt number"
      );
    }

    attemptKeys.add(attemptKey);

    // Only one active appointment per test type.

    if (appointment.status === "scheduled") {
      if (
        activeAppointments.has(
          appointment.testType
        )
      ) {
        this.invalidate(
          "appointments",
          "Only one active appointment per test type is allowed"
        );
      }

      activeAppointments.add(
        appointment.testType
      );
    }

    // ================= TEST RESULT VALIDATION =================

    if (
      appointment.status === "completed"
    ) {
      if (
        !["passed", "failed"].includes(
          appointment.result
        )
      ) {
        this.invalidate(
          "appointments",
          "Completed appointment requires a test result"
        );
      }

      if (
        !appointment.resultDate ||
        !appointment.resultRecordedBy
      ) {
        this.invalidate(
          "appointments",
          "Test result recording details are required"
        );
      }
    } else if (
      appointment.result !== "pending"
    ) {
      this.invalidate(
        "appointments",
        "Only completed appointments can have test results"
      );
    }

    if (
      appointment.resultDate &&
      (
        appointment.resultDate > now ||
        appointment.resultDate <
          appointment.appointmentDate
      )
    ) {
      this.invalidate(
        "appointments",
        "Invalid test result date"
      );
    }

    if (
      ["cancelled", "rescheduled"].includes(
        appointment.status
      ) &&
      !appointment.cancellationReason?.trim()
    ) {
      this.invalidate(
        "appointments",
        "Appointment cancellation or rescheduling reason is required"
      );
    }

    // ================= ACTIVE DL TEST ELIGIBILITY =================

    if (
      appointment.testType === "DL" &&
      appointment.status === "scheduled"
    ) {
      if (
        !ll.licenceNumber ||
        !ll.eligibleForDLFrom ||
        !ll.expiryDate
      ) {
        this.invalidate(
          "appointments",
          "Valid learner licence details are required"
        );

        continue;
      }

      const appointmentDay =
        getISTDayStart(
          appointment.appointmentDate
        );

      if (
        appointmentDay <
        ll.eligibleForDLFrom
      ) {
        this.invalidate(
          "appointments",
          "Driving test cannot be scheduled before the eligibility date"
        );
      }

      if (
        appointmentDay >
        getISTDayStart(ll.expiryDate)
      ) {
        this.invalidate(
          "appointments",
          "Driving test cannot be scheduled after learner licence expiry"
        );
      }
    }
  }

  // ================= PAYMENT VALIDATION =================

  const paymentTotal =
    (this.feePayments || []).reduce(
      (sum, payment) =>
        sum + payment.amountPaise,
      0
    );

  if (!Number.isSafeInteger(paymentTotal)) {
    this.invalidate(
      "feePayments",
      "Invalid total payment amount"
    );
  }

  if (
    paymentTotal !== this.paidRtoFeePaise
  ) {
    this.invalidate(
      "paidRtoFeePaise",
      "Paid amount must match payment history"
    );
  }

  if (
    this.paidRtoFeePaise >
    this.totalRtoFeePaise
  ) {
    this.invalidate(
      "paidRtoFeePaise",
      "Paid amount cannot exceed total RTO fee"
    );
  }

  for (const payment of
    this.feePayments || []) {

    if (
      payment.paidAt &&
      payment.paidAt > now
    ) {
      this.invalidate(
        "feePayments",
        "Payment date cannot be in the future"
      );
    }
  }

  // ================= AUTOMATIC PAYMENT STATUS =================

  if (
    this.paidRtoFeePaise ===
    this.totalRtoFeePaise
  ) {
    this.feePaymentStatus = "paid";

  } else if (
    this.paidRtoFeePaise > 0
  ) {
    this.feePaymentStatus =
      "partially_paid";

  } else {
    this.feePaymentStatus = "pending";
  }

  // ================= APPLICATION STATUS VALIDATION =================

  if (
    [
      "ll_issued",
      "dl_application_submitted",
      "dl_test_scheduled",
      "dl_test_failed",
      "dl_test_passed",
      "dl_issued",
    ].includes(this.status) &&
    (
      !ll.licenceNumber ||
      !ll.issueDate ||
      !ll.expiryDate
    )
  ) {
    this.invalidate(
      "learnerLicence",
      "Learner licence details are required"
    );
  }

  if (
    this.status === "ll_test_scheduled" &&
    !activeAppointments.has("LL")
  ) {
    this.invalidate(
      "appointments",
      "An active learner licence test is required"
    );
  }

  if (
    this.status === "dl_test_scheduled" &&
    !activeAppointments.has("DL")
  ) {
    this.invalidate(
      "appointments",
      "An active driving licence test is required"
    );
  }

  if (
    this.status === "dl_issued" &&
    (
      !dl.licenceNumber ||
      !dl.issueDate ||
      !dl.expiryDate
    )
  ) {
    this.invalidate(
      "drivingLicence",
      "Complete driving licence details are required"
    );
  }

  // ================= HOLD VALIDATION =================

  if (
    this.status === "on_hold" &&
    (
      !this.holdReason?.trim() ||
      !this.previousStatus ||
      [
        "on_hold",
        "cancelled",
        "dl_issued",
      ].includes(this.previousStatus)
    )
  ) {
    this.invalidate(
      "holdReason",
      "Hold reason and valid previous status are required"
    );
  }

  // ================= CANCELLATION VALIDATION =================

  if (this.status === "cancelled") {
    if (
      !this.cancellationReason?.trim() ||
      !this.cancelledBy ||
      !this.cancelledAt
    ) {
      this.invalidate(
        "cancellationReason",
        "Cancellation details are required"
      );
    }

    if (activeAppointments.size > 0) {
      this.invalidate(
        "appointments",
        "Active appointments must be cancelled first"
      );
    }
  }

  // ================= COMPLETION VALIDATION =================

  const isCompleted =
    this.status === "dl_issued" ||
    (
      this.applicationType === "ll_only" &&
      this.status === "ll_issued"
    );

  if (isCompleted) {
    if (
      !this.completedAt ||
      !this.completedBy
    ) {
      this.invalidate(
        "completedAt",
        "Application completion details are required"
      );
    }

    if (activeAppointments.size > 0) {
      this.invalidate(
        "appointments",
        "Completed application cannot have active appointments"
      );
    }
  }
});

// ================= VIRTUALS =================

// Remaining RTO fee.

rtoSchema.virtual("outstandingRtoFeePaise")
  .get(function () {
    return Math.max(
      0,
      this.totalRtoFeePaise -
        this.paidRtoFeePaise
    );
  });

// Learner licence expiry status.

rtoSchema.virtual("isLLExpired")
  .get(function () {
    if (!this.learnerLicence?.expiryDate) {
      return null;
    }

    return (
      getISTDayStart(new Date()) >
      getISTDayStart(
        this.learnerLicence.expiryDate
      )
    );
  });

// Days remaining before LL expiry.

rtoSchema.virtual("llDaysRemaining")
  .get(function () {
    if (!this.learnerLicence?.expiryDate) {
      return null;
    }

    const today = getISTDayStart(
      new Date()
    );

    const expiry = getISTDayStart(
      this.learnerLicence.expiryDate
    );

    return Math.max(
      0,
      Math.ceil(
        (expiry - today) / DAY_MS
      )
    );
  });

// Days remaining before DL eligibility.

rtoSchema.virtual("daysUntilDLEligibility")
  .get(function () {
    const eligibleDate =
      this.learnerLicence?.eligibleForDLFrom;

    if (!eligibleDate) {
      return null;
    }

    return Math.max(
      0,
      Math.ceil(
        (
          eligibleDate -
          getISTDayStart(new Date())
        ) / DAY_MS
      )
    );
  });

// Date-based eligibility only.
// This does not represent official RTO approval.

rtoSchema.virtual("isDLDateEligible")
  .get(function () {
    const ll = this.learnerLicence;

    if (
      !ll?.licenceNumber ||
      !ll.issueDate ||
      !ll.eligibleForDLFrom ||
      !ll.expiryDate
    ) {
      return false;
    }

    const today = getISTDayStart(
      new Date()
    );

    return (
      today >= ll.eligibleForDLFrom &&
      today <= getISTDayStart(ll.expiryDate)
    );
  });

// Total verified documents.

rtoSchema.virtual("verifiedDocumentCount")
  .get(function () {
    return (this.documents || []).filter(
      (document) =>
        document.status === "verified"
    ).length;
  });

// Document verification percentage.

rtoSchema.virtual("documentVerificationPercentage")
  .get(function () {
    const documents = this.documents || [];

    if (!documents.length) {
      return 0;
    }

    const verified = documents.filter(
      (document) =>
        document.status === "verified"
    ).length;

    return Math.round(
      (verified / documents.length) * 100
    );
  });

// Next upcoming test appointment.

rtoSchema.virtual("nextAppointment")
  .get(function () {
    const now = new Date();

    const appointments =
      (this.appointments || [])
        .filter(
          (appointment) =>
            appointment.status === "scheduled" &&
            appointment.appointmentDate >= now
        )
        .sort(
          (a, b) =>
            a.appointmentDate -
            b.appointmentDate
        );

    return appointments[0] || null;
  });

// Completed application indicator.

rtoSchema.virtual("isCompleted")
  .get(function () {
    return (
      this.status === "dl_issued" ||
      (
        this.applicationType === "ll_only" &&
        this.status === "ll_issued"
      )
    );
  });

// ================= INDEXES =================

rtoSchema.index({
  learner: 1,
  createdAt: -1,
});

rtoSchema.index({
  status: 1,
  createdAt: -1,
});

rtoSchema.index({
  "learnerLicence.expiryDate": 1,
  status: 1,
});

rtoSchema.index({
  "learnerLicence.eligibleForDLFrom": 1,
  status: 1,
});

rtoSchema.index({
  "appointments.appointmentDate": 1,
  "appointments.status": 1,
});

rtoSchema.index({
  feePaymentStatus: 1,
  status: 1,
});

rtoSchema.index({
  "learnerLicence.applicationNumber": 1,
});

rtoSchema.index({
  "drivingLicence.applicationNumber": 1,
});

rtoSchema.index({
  "learnerLicence.licenceNumber": 1,
});

rtoSchema.index({
  "drivingLicence.licenceNumber": 1,
});

// ================= EXPORT MODEL =================

const rtoModel = mongoose.model(
  "RTO",
  rtoSchema
);

export default rtoModel;
