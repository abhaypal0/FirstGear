import {
  apiRequest,
} from "../../../services/api.js";

import {
  getAdmissions,
  normalizeId,
  formatMoney,
} from "./admissionsApi.js";

// =====================================
// CONSTANTS
// =====================================

export const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
  { value: "bank_transfer", label: "Bank transfer" },
];

export const ENROLLMENT_STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "active", label: "Active" },
  { value: "on_hold", label: "On hold" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

// =====================================
// HELPERS
// =====================================

export function formatPaise(value) {
  return formatMoney(Number(value || 0) / 100);
}

export function getDisplayLabel(value) {
  return String(value || "Unknown")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) =>
      character.toUpperCase()
    );
}

export function getLearnerName(enrollment) {
  return enrollment?.learner?.name || "Learner";
}

export function getCourseName(enrollment) {
  return (
    enrollment?.courseSnapshot?.name ||
    enrollment?.course?.name ||
    "Course"
  );
}

export function getDuePaise(enrollment) {
  const amount =
    enrollment.dueAmountPaise ??
    (
      Number(enrollment.totalFeePaise || 0) -
      Number(enrollment.paidAmountPaise || 0)
    );

  return Math.max(0, Number(amount));
}

export function normalizeEnrollment(enrollment) {
  return {
    ...enrollment,
    id: normalizeId(enrollment),
    learnerId: normalizeId(enrollment.learner),
    dueAmountPaise: getDuePaise(enrollment),
  };
}

// =====================================
// FETCH ALL ENROLLMENTS
// =====================================

export async function getEnrollmentDirectory(signal) {
  const records = new Map();

  let page = 1;
  let totalPages = 1;

  // Backend returns a paginated response.
  // Load every page so dashboard totals are not limited
  // to the first 10 or 100 enrollments.

  do {
    const response = await getAdmissions({
      page,
      limit: 100,
      signal,
    });

    response.enrollments.forEach((enrollment) => {
      const normalized = normalizeEnrollment(enrollment);

      records.set(normalized.id, normalized);
    });

    totalPages = Number(
      response.pagination?.totalPages || 0
    );

    page += 1;

  } while (page <= totalPages);

  return Array.from(records.values());
}

// =====================================
// SINGLE ENROLLMENT
// =====================================

export async function getEnrollmentDetails(
  enrollmentId,
  signal
) {
  const response = await apiRequest(
    `/enrollments/${encodeURIComponent(enrollmentId)}`,
    { signal }
  );

  return normalizeEnrollment(response.enrollment);
}

// =====================================
// LEARNER PROGRESS
// =====================================

export async function getLearnerProgress(
  enrollmentId,
  signal
) {
  const response = await apiRequest(
    `/progress/enrollment/${encodeURIComponent(enrollmentId)}`,
    { signal }
  );

  return response.summary;
}

// =====================================
// LICENCE DETAILS
// =====================================

export async function getLearnerLicence(
  enrollmentId,
  signal
) {
  try {
    const response = await apiRequest(
      `/rto/enrollment/${encodeURIComponent(enrollmentId)}`,
      { signal }
    );

    return response.record;

  } catch (error) {
    if (
      error.status === 404 &&
      /RTO record not found/i.test(error.message || "")
    ) {
      return null;
    }

    throw error;
  }
}

// =====================================
// PAYMENT HISTORY
// =====================================

export async function getEnrollmentPaymentHistory(
  enrollmentId,
  signal
) {
  const response = await apiRequest(
    `/enrollments/${encodeURIComponent(enrollmentId)}/payments`,
    { signal }
  );

  return {
    summary: response.summary,

    payments: response.payments.map((payment) => ({
      ...payment,
      id: normalizeId(payment),
    })),
  };
}

// =====================================
// ALL TRANSACTIONS
// =====================================

export async function getAllEnrollmentPayments(
  enrollments,
  signal
) {
  const transactions = [];

  // The backend provides payment history per enrollment,
  // not a global transaction endpoint.
  // Limit concurrent requests to avoid excessive load.

  const batchSize = 4;

  for (
    let index = 0;
    index < enrollments.length;
    index += batchSize
  ) {
    const batch = enrollments.slice(
      index,
      index + batchSize
    );

    const results = await Promise.all(
      batch.map(async (enrollment) => {
        const response =
          await getEnrollmentPaymentHistory(
            enrollment.id,
            signal
          );

        return response.payments.map((payment) => ({
          ...payment,

          learnerName: getLearnerName(enrollment),

          courseName: getCourseName(enrollment),

          enrollmentNumber: enrollment.enrollmentNumber,

          enrollmentId: enrollment.id,
        }));
      })
    );

    results.forEach((payments) => {
      transactions.push(...payments);
    });
  }

  return transactions.sort(
    (first, second) =>
      new Date(
        second.paidAt || second.createdAt
      ).getTime() -
      new Date(
        first.paidAt || first.createdAt
      ).getTime()
  );
}

// =====================================
// RECORD INSTALLMENT
// =====================================

export function recordInstallment(
  enrollment,
  form
) {
  if (!enrollment?.id) {
    throw new Error("Invalid enrollment.");
  }

  if (enrollment.status === "cancelled") {
    throw new Error(
      "Payments cannot be recorded for a cancelled enrollment."
    );
  }

  const amountText = String(form.amount).trim();

  if (!/^\d+(\.\d{1,2})?$/.test(amountText)) {
    throw new Error(
      "Enter a valid amount with up to two decimal places."
    );
  }

  const amount = Number(amountText);

  const amountPaise = Math.round(amount * 100);

  if (
    !Number.isSafeInteger(amountPaise) ||
    amountPaise <= 0
  ) {
    throw new Error(
      "Payment amount must be greater than zero."
    );
  }

  if (amountPaise > getDuePaise(enrollment)) {
    throw new Error(
      "Payment cannot exceed the outstanding balance."
    );
  }

  const paymentMethod = form.paymentMethod;

  if (
    !PAYMENT_METHODS.some(
      (item) => item.value === paymentMethod
    )
  ) {
    throw new Error("Select a valid payment method.");
  }

  const transactionId = form.transactionId.trim();

  if (paymentMethod !== "cash" && !transactionId) {
    throw new Error(
      "Transaction reference is required for non-cash payments."
    );
  }

  const body = {
    amount,
    paymentMethod,
    remarks: form.remarks.trim(),
  };

  if (paymentMethod !== "cash") {
    body.transactionId = transactionId;
  }

  return apiRequest(
    `/enrollments/${encodeURIComponent(enrollment.id)}/payments`,
    {
      method: "POST",
      body,
    }
  );
}

// =====================================
// FINANCIAL SUMMARY
// =====================================

export function calculatePaymentSummary(enrollments) {
  return enrollments.reduce(
    (summary, enrollment) => {
      const fee = Number(enrollment.totalFeePaise || 0);
      const paid = Number(enrollment.paidAmountPaise || 0);
      const due = getDuePaise(enrollment);

      summary.totalCollectedPaise += paid;

      if (enrollment.status !== "cancelled") {
        summary.totalFeesPaise += fee;
        summary.activeCollectedPaise += paid;
        summary.totalPendingPaise += due;

        if (enrollment.paymentStatus === "paid") {
          summary.fullyPaid += 1;
        }

        if (due > 0) {
          summary.pendingAccounts += 1;
        }
      }

      return summary;
    },
    {
      totalFeesPaise: 0,
      totalCollectedPaise: 0,
      activeCollectedPaise: 0,
      totalPendingPaise: 0,
      fullyPaid: 0,
      pendingAccounts: 0,
    }
  );
}