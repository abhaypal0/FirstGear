import {
  apiRequest,
} from "../../../services/api.js";

import {
  getInstructors,
} from "./fleetManagementApi.js";

// ========================================
// HELPERS
// ========================================

export function payrollId(record) {
  if (typeof record === "string") {
    return record;
  }

  return record?._id || record?.id || "";
}

export function formatPayrollMoney(paise) {
  if (
    paise === undefined ||
    paise === null ||
    !Number.isFinite(Number(paise))
  ) {
    return "—";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(paise) / 100);
}

export function payrollLabel(value) {
  return String(value || "Unknown")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
}

export function payrollPeriod(month, year) {
  if (!month || !year) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(
    new Date(
      Date.UTC(year, month - 1, 1)
    )
  );
}

export function payrollDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function currentPayrollMonth() {
  const parts = new Intl.DateTimeFormat(
    "en-GB",
    {
      year: "numeric",
      month: "2-digit",
      timeZone: "Asia/Kolkata",
    }
  ).formatToParts(new Date());

  const year = parts.find(
    (part) => part.type === "year"
  )?.value;

  const month = parts.find(
    (part) => part.type === "month"
  )?.value;

  return `${year}-${month}`;
}

export function parsePayrollMonth(value) {
  if (
    !/^\d{4}-\d{2}$/.test(value)
  ) {
    throw new Error(
      "Select a valid payroll month."
    );
  }

  const [year, month] =
    value.split("-").map(Number);

  if (
    year < 2000 ||
    month < 1 ||
    month > 12
  ) {
    throw new Error(
      "Invalid payroll period."
    );
  }

  return {
    month,
    year,
  };
}

export function rupeesToPaise(value) {
  const amount =
    String(value).trim();

  if (
    !/^\d+(\.\d{1,2})?$/.test(amount)
  ) {
    throw new Error(
      "Enter a valid amount with up to two decimal places."
    );
  }

  const paise =
    Math.round(
      Number(amount) * 100
    );

  if (
    !Number.isSafeInteger(paise) ||
    paise <= 0
  ) {
    throw new Error(
      "Amount must be greater than zero."
    );
  }

  return paise;
}

function queryString(params) {
  return new URLSearchParams(
    Object.entries(params).filter(
      ([, value]) =>
        value !== "" &&
        value !== undefined &&
        value !== null
    )
  ).toString();
}

// ========================================
// PAYROLL CONFIGURATION
// ========================================

export async function getPayrollOptions(signal) {
  const response =
    await apiRequest(
      "/payroll/options",
      {
        signal,
      }
    );

  return response.options;
}

export function getPayrollInstructors(signal) {
  return getInstructors(signal);
}

// ========================================
// STAFF PAYROLL RECORDS
// ========================================

export function getPayrollRecords({
  month,
  year,
  status,
  instructorId,
  page = 1,
  limit = 20,
}, signal) {
  const query =
    queryString({
      month,
      year,
      status,
      instructorId,
      page,
      limit,
    });

  return apiRequest(
    `/payroll?${query}`,
    {
      signal,
    }
  );
}

export async function getPayrollStats(
  month,
  year,
  signal
) {
  const response =
    await apiRequest(
      `/payroll/stats?${queryString({
        month,
        year,
      })}`,
      {
        signal,
      }
    );

  return response.stats;
}

export async function getPayrollDetails(
  id,
  signal
) {
  const response =
    await apiRequest(
      `/payroll/${id}`,
      {
        signal,
      }
    );

  return response.payroll;
}

// ========================================
// GENERATE PAYROLL
// ========================================

export function generatePayroll(payload) {
  return apiRequest(
    "/payroll",
    {
      method: "POST",
      body: payload,
    }
  );
}

export async function generateBulkPayroll(
  payload
) {
  try {
    return await apiRequest(
      "/payroll/bulk",
      {
        method: "POST",
        body: payload,
      }
    );
  } catch (error) {
    // The backend returns HTTP 200 with
    // success:false when some bulk records fail.
    // Preserve actual generated and failed results.

    if (
      error.status === 200 &&
      Array.isArray(
        error.details?.generated
      ) &&
      Array.isArray(
        error.details?.failed
      )
    ) {
      return error.details;
    }

    throw error;
  }
}

// ========================================
// EDIT DRAFT PAYROLL
// ========================================

export function updatePayroll(id, payload) {
  return apiRequest(
    `/payroll/${id}`,
    {
      method: "PATCH",
      body: payload,
    }
  );
}

export function recalculatePayroll(id) {
  return apiRequest(
    `/payroll/${id}/recalculate`,
    {
      method: "PATCH",
      body: {},
    }
  );
}

export function updatePayrollAttendance(
  id,
  payload
) {
  return apiRequest(
    `/payroll/${id}/attendance`,
    {
      method: "PATCH",
      body: payload,
    }
  );
}

// ========================================
// BONUS / INCENTIVE / DEDUCTION
// ========================================

export function addPayrollAdjustment(
  id,
  payload
) {
  return apiRequest(
    `/payroll/${id}/adjustments`,
    {
      method: "POST",
      body: payload,
    }
  );
}

export function removePayrollAdjustment(
  id,
  adjustmentId
) {
  return apiRequest(
    `/payroll/${id}/adjustments/${adjustmentId}`,
    {
      method: "DELETE",
    }
  );
}

// ========================================
// APPROVAL AND PAYMENT
// ========================================

export function approvePayroll(id) {
  return apiRequest(
    `/payroll/${id}/approve`,
    {
      method: "PATCH",
    }
  );
}

export function reopenPayroll(
  id,
  reason
) {
  return apiRequest(
    `/payroll/${id}/reopen`,
    {
      method: "PATCH",

      body: {
        reason,
      },
    }
  );
}

export function recordSalaryPayment(
  id,
  payload
) {
  return apiRequest(
    `/payroll/${id}/payment`,
    {
      method: "POST",
      body: payload,
    }
  );
}

export function getSalaryPayment(
  id,
  signal
) {
  return apiRequest(
    `/payroll/${id}/payment`,
    {
      signal,
    }
  );
}

// ========================================
// CANCEL AND RESTORE
// ========================================

export function cancelPayroll(
  id,
  reason
) {
  return apiRequest(
    `/payroll/${id}/cancel`,
    {
      method: "PATCH",

      body: {
        reason,
      },
    }
  );
}

export function restorePayroll(id) {
  return apiRequest(
    `/payroll/${id}/restore`,
    {
      method: "PATCH",
    }
  );
}

// ========================================
// INSTRUCTOR PERSONAL PAYROLL
// ========================================

export function getMyPayrollRecords(
  page = 1,
  signal
) {
  return apiRequest(
    `/payroll/me?page=${page}&limit=20`,
    {
      signal,
    }
  );
}

export async function getMyPayrollDashboard(
  signal
) {
  const response =
    await apiRequest(
      "/payroll/me/dashboard",
      {
        signal,
      }
    );

  return response.dashboard;
}