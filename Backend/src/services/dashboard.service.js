import { DateTime } from "luxon";

import userModel from "../models/user.model.js";
import leadModel from "../models/lead.model.js";
import courseModel from "../models/course.model.js";
import enrollmentModel from "../models/enrollment.model.js";
import lessonModel from "../models/lesson.model.js";
import instructorModel from "../models/instructor.model.js";
import vehicleModel from "../models/vehicle.model.js";
import paymentModel from "../models/payment.model.js";
import payrollModel from "../models/payroll.model.js";
import rtoModel from "../models/rto.model.js";
import disruptionModel from "../models/disruption.model.js";
import challanModel from "../models/challan.model.js";
import simulatorModel from "../models/simulator.model.js";
import trainingSessionModel from "../models/trainingSession.model.js";

import { ApiError } from "../utils/ApiError.js";

// ================= TIMEZONE =================

const TIMEZONE = "Asia/Kolkata";

// ================= DATE RANGE =================

const getDateRange = (period) => {
  const now = DateTime.now().setZone(TIMEZONE);

  let start;
  let end;

  switch (period) {
    case "today":
      start = now.startOf("day");
      end = start.plus({ days: 1 });
      break;

    case "week":
      start = now.startOf("week");
      end = start.plus({ weeks: 1 });
      break;

    case "month":
      start = now.startOf("month");
      end = start.plus({ months: 1 });
      break;

    default:
      throw new ApiError(400, "Period must be today, week or month");
  }

  return {
    start: start.toJSDate(),
    end: end.toJSDate(),
  };
};

// ================= PERCENTAGE =================

const calculatePercentage = (value, total) => {
  if (!total) return 0;

  return Number(((value / total) * 100).toFixed(2));
};

// ================= DATE CHECK =================

const isWithinRange = (date, start, end) => {
  if (!date) return false;

  const time = new Date(date).getTime();

  return time >= start.getTime() && time < end.getTime();
};

// ================= GROUP COUNTS =================

const countBy = (records, field) => {
  const result = Object.create(null);

  for (const record of records) {
    const value = record[field] || "unknown";

    result[value] = (result[value] || 0) + 1;
  }

  return result;
};

// ================= SUM AMOUNT =================

const sumBy = (records, field) => {
  return records.reduce((total, record) => total + (record[field] || 0), 0);
};

// ================= DASHBOARD SUMMARY =================

export const getDashboardSummary = async ({ period = "today" } = {}) => {
  const { start, end } = getDateRange(period);

  const dateFilter = {
    $gte: start,
    $lt: end,
  };

  const now = DateTime.now().setZone(TIMEZONE);

  const alertDeadline = now.plus({ days: 30 }).endOf("day").toJSDate();

  // ================= FETCH DATABASE RECORDS =================

  const [
    totalLearners,
    activeLearners,
    activeEnrollments,
    totalCourses,
    leads,
    enrollments,
    lessons,
    instructors,
    vehicles,
    payments,
    pendingEnrollments,
    payrolls,
    rtoRecords,
    disruptions,
    openDisruptions,
    openChallans,
    simulators,
    trainingSessions,
  ] = await Promise.all([
    // Total registered learner accounts

    userModel.countDocuments({
      role: "learner",
    }),

    // Active verified learner accounts

    userModel.countDocuments({
      role: "learner",
      verified: true,
      status: "active",
    }),

    // Current active course enrollments

    enrollmentModel.countDocuments({
      status: "active",
    }),

    // Active courses

    courseModel.countDocuments({
      isActive: true,
    }),

    // Leads created in selected period

    leadModel
      .find({
        createdAt: dateFilter,
      })
      .select("status source")
      .lean(),

    // Enrollments during selected period

    enrollmentModel
      .find({
        enrolledAt: dateFilter,
      })
      .select("status courseSnapshot.name")
      .lean(),

    // Practical lessons in selected period

    lessonModel
      .find({
        startTime: dateFilter,
      })
      .select("status creditStatus durationMins vehicleType")
      .lean(),

    // Current instructor records

    instructorModel.find().select("status gender").lean(),

    // Current fleet records

    vehicleModel
      .find()
      .select(
        "registrationNumber vehicleType status " +
          "insurance.expiryDate puc.expiryDate " +
          "fitnessCertificate.expiryDate " +
          "maintenanceHistory",
      )
      .lean(),

    // Successful payments

    paymentModel
      .find({
        status: "success",
        paidAt: dateFilter,
      })
      .select("amountPaise paymentMethod paymentType " + "paidAt enrollment")
      .populate("enrollment", "courseSnapshot.name")
      .lean(),

    // Current outstanding enrollment balances

    enrollmentModel
      .find({
        status: {
          $ne: "cancelled",
        },
        paymentStatus: {
          $in: ["unpaid", "partial"],
        },
      })
      .select("totalFeePaise paidAmountPaise")
      .lean(),

    // Paid salaries in selected period
    // and currently approved unpaid salaries

    payrollModel
      .find({
        $or: [
          {
            status: "paid",
            "payment.paidAt": dateFilter,
          },
          {
            status: "approved",
          },
        ],
      })
      .select("status netSalaryPaise payment")
      .lean(),

    // RTO records

    rtoModel
      .find()
      .select("status learnerLicence.expiryDate " + "appointments feePayments")
      .lean(),

    // Disruption records for selected period

    disruptionModel
      .find({
        reportedAt: dateFilter,
      })
      .select("type status recoveryTier")
      .lean(),

    // Current unresolved disruptions

    disruptionModel.countDocuments({
      isOpen: true,
    }),

    // Unresolved traffic challans

    challanModel.countDocuments({
      status: {
        $in: ["open", "under_review", "disputed"],
      },
    }),

    // Simulator machines

    simulatorModel.find().select("status isActive").lean(),

    // Simulator and theory sessions

    trainingSessionModel
      .find({
        startTime: dateFilter,
      })
      .select("sessionType status capacity participants")
      .lean(),
  ]);

  // ================= LEAD ANALYTICS =================

  const convertedLeads = leads.filter(
    (lead) => lead.status === "converted",
  ).length;

  const leadAnalytics = {
    total: leads.length,

    converted: convertedLeads,

    conversionRate: calculatePercentage(convertedLeads, leads.length),

    byStatus: countBy(leads, "status"),

    bySource: countBy(leads, "source"),
  };

  // ================= ENROLLMENT ANALYTICS =================

  const enrollmentAnalytics = {
    total: enrollments.length,

    byStatus: countBy(enrollments, "status"),
  };

  // ================= LESSON ANALYTICS =================

  const completedLessons = lessons.filter(
    (lesson) => lesson.status === "completed",
  );

  const cancelledLessons = lessons.filter(
    (lesson) => lesson.status === "cancelled",
  );

  const penalizedLessons = cancelledLessons.filter(
    (lesson) => lesson.creditStatus === "forfeited",
  ).length;

  const completedMinutes = sumBy(completedLessons, "durationMins");

  const lessonAnalytics = {
    total: lessons.length,

    scheduled: lessons.filter((lesson) => lesson.status === "scheduled").length,

    completed: completedLessons.length,

    cancelled: cancelledLessons.length,

    penalized: penalizedLessons,

    completedLessonMinutes: completedMinutes,

    completedLessonHours: Number((completedMinutes / 60).toFixed(2)),

    byStatus: countBy(lessons, "status"),

    byVehicleType: countBy(lessons, "vehicleType"),
  };

  // ================= PAYMENT ANALYTICS =================

  const schoolPayments = payments.filter((payment) =>
    ["course_fee", "extra_lesson"].includes(payment.paymentType),
  );

  const collectedSchoolFeesPaise = sumBy(schoolPayments, "amountPaise");

  const paymentMethods = Object.create(null);

  const courseIncome = new Map();

  const dailyIncome = new Map();

  // Initialize each date in selected period

  let day = DateTime.fromJSDate(start, {
    zone: TIMEZONE,
  });

  while (day.toMillis() < end.getTime()) {
    dailyIncome.set(day.toISODate(), 0);

    day = day.plus({ days: 1 });
  }

  for (const payment of schoolPayments) {
    // Payment method breakdown

    const method = payment.paymentMethod;

    paymentMethods[method] =
      (paymentMethods[method] || 0) + payment.amountPaise;

    // Course-wise income

    const courseName =
      payment.enrollment?.courseSnapshot?.name || "Unknown Course";

    courseIncome.set(
      courseName,
      (courseIncome.get(courseName) || 0) + payment.amountPaise,
    );

    // Daily income chart

    const date = DateTime.fromJSDate(payment.paidAt, {
      zone: TIMEZONE,
    }).toISODate();

    dailyIncome.set(date, (dailyIncome.get(date) || 0) + payment.amountPaise);
  }

  // ================= PENDING DUES =================

  const pendingDuesPaise = pendingEnrollments.reduce(
    (total, enrollment) =>
      total +
      Math.max(0, enrollment.totalFeePaise - enrollment.paidAmountPaise),
    0,
  );

  // ================= PAYROLL ANALYTICS =================

  const paidPayrolls = payrolls.filter((payroll) => payroll.status === "paid");

  const pendingPayrolls = payrolls.filter(
    (payroll) => payroll.status === "approved",
  );

  const paidSalaryPaise = paidPayrolls.reduce(
    (total, payroll) => total + (payroll.payment?.amountPaise || 0),
    0,
  );

  const pendingSalaryPaise = sumBy(pendingPayrolls, "netSalaryPaise");

  // ================= FLEET ANALYTICS =================

  let maintenanceCostPaise = 0;

  const maintenanceByVehicle = [];

  const vehicleDocumentAlerts = [];

  for (const vehicle of vehicles) {
    let vehicleCostPaise = 0;

    for (const maintenance of vehicle.maintenanceHistory || []) {
      if (isWithinRange(maintenance.serviceDate, start, end)) {
        vehicleCostPaise += maintenance.costPaise || 0;
      }
    }

    maintenanceCostPaise += vehicleCostPaise;

    maintenanceByVehicle.push({
      vehicleId: vehicle._id,

      registrationNumber: vehicle.registrationNumber,

      costPaise: vehicleCostPaise,
    });

    // Ignore inactive vehicles for operational alerts

    if (vehicle.status === "inactive") {
      continue;
    }

    const documents = [
      {
        type: "insurance",
        expiryDate: vehicle.insurance?.expiryDate,
      },
      {
        type: "puc",
        expiryDate: vehicle.puc?.expiryDate,
      },
      {
        type: "fitness_certificate",
        expiryDate: vehicle.fitnessCertificate?.expiryDate,
      },
    ];

    for (const document of documents) {
      if (
        document.expiryDate &&
        new Date(document.expiryDate) <= alertDeadline
      ) {
        vehicleDocumentAlerts.push({
          vehicleId: vehicle._id,

          registrationNumber: vehicle.registrationNumber,

          documentType: document.type,

          expiryDate: document.expiryDate,

          status:
            new Date(document.expiryDate) < now.startOf("day").toJSDate()
              ? "expired"
              : "expiring_soon",
        });
      }
    }
  }

  // ================= RTO ANALYTICS =================

  let firstAttempts = 0;
  let firstAttemptPassed = 0;
  let governmentFeesPaidPaise = 0;

  const llExpiryAlerts = [];

  for (const record of rtoRecords) {
    // First evaluated DL test attempt
    // Excludes cancelled and no-show appointments

    const firstDLAttempt = (record.appointments || [])
      .filter(
        (appointment) =>
          appointment.testType === "DL" &&
          appointment.status === "completed" &&
          ["passed", "failed"].includes(appointment.result),
      )
      .sort((a, b) => a.attemptNumber - b.attemptNumber)[0];

    if (
      firstDLAttempt &&
      isWithinRange(firstDLAttempt.resultDate, start, end)
    ) {
      firstAttempts++;

      if (firstDLAttempt.result === "passed") {
        firstAttemptPassed++;
      }
    }

    // Government RTO fee records

    for (const fee of record.feePayments || []) {
      if (isWithinRange(fee.paidAt, start, end)) {
        governmentFeesPaidPaise += fee.amountPaise || 0;
      }
    }

    // Learner licence expiry alerts

    const expiryDate = record.learnerLicence?.expiryDate;

    if (
      expiryDate &&
      !["dl_issued", "cancelled"].includes(record.status) &&
      new Date(expiryDate) <= alertDeadline
    ) {
      llExpiryAlerts.push({
        rtoId: record._id,

        expiryDate,

        status:
          new Date(expiryDate) < now.startOf("day").toJSDate()
            ? "expired"
            : "expiring_soon",
      });
    }
  }

  // ================= SIMULATOR ANALYTICS =================

  const simulatorSessions = trainingSessions.filter(
    (session) => session.sessionType === "simulator",
  );

  const theorySessions = trainingSessions.filter(
    (session) => session.sessionType === "theory",
  );

  const completedSimulatorSessions = simulatorSessions.filter(
    (session) => session.status === "completed",
  ).length;

  // ================= FINAL DASHBOARD RESPONSE =================

  return {
    period,

    dateRange: {
      start,
      endExclusive: end,
      timezone: TIMEZONE,
    },

    currency: "INR",

    // All monetary values are in paise.

    overview: {
      totalLearners,
      activeLearners,
      activeEnrollments,
      totalCourses,

      totalInstructors: instructors.length,

      activeInstructors: instructors.filter(
        (instructor) => instructor.status === "active",
      ).length,

      totalVehicles: vehicles.length,

      activeVehicles: vehicles.filter((vehicle) => vehicle.status === "active")
        .length,
    },

    leads: leadAnalytics,

    enrollments: enrollmentAnalytics,

    lessons: lessonAnalytics,

    instructors: {
      total: instructors.length,

      byStatus: countBy(instructors, "status"),

      byGender: countBy(instructors, "gender"),
    },

    finance: {
      collectedSchoolFeesPaise,

      totalTransactions: schoolPayments.length,

      pendingDuesPaise,

      enrollmentsWithDues: pendingEnrollments.length,

      governmentFeesPaidPaise,

      recordedRtoReceiptPaise: sumBy(
        payments.filter((payment) => payment.paymentType === "rto_fee"),
        "amountPaise",
      ),

      paymentMethods,

      incomeByCourse: Array.from(courseIncome, ([course, amountPaise]) => ({
        course,
        amountPaise,
      })),

      dailyIncome: Array.from(dailyIncome, ([date, amountPaise]) => ({
        date,
        amountPaise,
      })),
    },

    fleet: {
      total: vehicles.length,

      byStatus: countBy(vehicles, "status"),

      byVehicleType: countBy(vehicles, "vehicleType"),

      maintenanceCostPaise,

      maintenanceByVehicle,

      documentAlerts: vehicleDocumentAlerts,
    },

    payroll: {
      paidRecords: paidPayrolls.length,

      paidSalaryPaise,

      pendingRecords: pendingPayrolls.length,

      pendingSalaryPaise,
    },

    rto: {
      totalApplications: rtoRecords.length,

      byStatus: countBy(rtoRecords, "status"),

      firstAttempts,

      firstAttemptPassed,

      firstAttemptPassRate: calculatePercentage(
        firstAttemptPassed,
        firstAttempts,
      ),

      llExpiryAlerts,
    },

    disruptions: {
      total: disruptions.length,

      open: openDisruptions,

      byType: countBy(disruptions, "type"),

      byStatus: countBy(disruptions, "status"),

      byRecoveryTier: countBy(disruptions, "recoveryTier"),
    },

    challans: {
      open: openChallans,
    },

    simulator: {
      totalMachines: simulators.length,

      availableMachines: simulators.filter(
        (simulator) => simulator.isActive && simulator.status === "available",
      ).length,

      machinesByStatus: countBy(simulators, "status"),

      simulatorSessions: simulatorSessions.length,

      completedSimulatorSessions,

      theorySessions: theorySessions.length,

      sessionsByStatus: countBy(trainingSessions, "status"),
    },

    alerts: {
      brokenDownVehicles: vehicles.filter(
        (vehicle) => vehicle.status === "breakdown",
      ).length,

      openDisruptions,

      openChallans,

      vehicleDocumentAlerts: vehicleDocumentAlerts.length,

      learnerLicenceAlerts: llExpiryAlerts.length,
    },
  };
};
