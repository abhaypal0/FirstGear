import { apiRequest } from "../../../services/api.js";

export const LEAD_STATUSES = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "trial_scheduled", label: "Trial scheduled" },
  { value: "interested", label: "Interested" },
  { value: "converted", label: "Admitted" },
  { value: "lost", label: "Lost" },
];

export const LEAD_SOURCES = [
  { value: "walk_in", label: "Walk-in" },
  { value: "phone_call", label: "Phone call" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "website", label: "Website" },
  { value: "referral", label: "Referral" },
  { value: "other", label: "Other" },
];

export const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
  { value: "bank_transfer", label: "Bank transfer" },
];

// =====================================
// HELPERS
// =====================================

export function normalizeId(record) {
  if (typeof record === "string") {
    return record;
  }

  return String(record?._id || record?.id || "");
}

export function normalizePhone(value) {
  const digits = String(value || "").replace(/\D/g, "");

  return digits.length === 12 && digits.startsWith("91")
    ? digits.slice(2)
    : digits;
}

export function formatMoney(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

export function formatDate(value) {
  if (!value) return "Not scheduled";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

export function getLabel(options, value) {
  return (
    options.find((item) => item.value === value)?.label ||
    String(value || "Unknown").replace(/_/g, " ")
  );
}

function parseMoney(value, label) {
  const input = String(value ?? "").trim();

  if (!/^\d+(\.\d{1,2})?$/.test(input)) {
    throw new Error(`${label} must be a valid non-negative amount.`);
  }

  const amount = Number(input);

  if (!Number.isSafeInteger(Math.round(amount * 100))) {
    throw new Error(`${label} is too large.`);
  }

  return amount;
}

function normalizeCourse(course) {
  return {
    ...course,
    id: normalizeId(course),
    durationMinutes: course.durationMins,
  };
}

// =====================================
// COURSES
// =====================================

export async function getAvailableCourses(signal) {
  const response = await apiRequest("/courses", {
    signal,
  });

  return response.courses.map(normalizeCourse);
}

export async function getAdminCourses(signal) {
  const response = await apiRequest("/courses/admin/all", {
    signal,
  });

  return response.courses.map(normalizeCourse);
}

export function saveCourse(form, courseId = "") {
  const name = form.name.trim();

  const lessonCount = Number(form.lessonCount);
  const durationMins = Number(form.durationMins);
  const price = parseMoney(form.price, "Course price");

  if (!name) {
    throw new Error("Course name is required.");
  }

  if (!["car", "scooter"].includes(form.vehicleType)) {
    throw new Error("Select a valid vehicle type.");
  }

  if (!["package", "per_lesson"].includes(form.pricingType)) {
    throw new Error("Select a valid pricing type.");
  }

  if (!Number.isInteger(lessonCount) || lessonCount < 1) {
    throw new Error("Lesson count must be a positive integer.");
  }

  if (![30, 45, 60].includes(durationMins)) {
    throw new Error("Select a valid lesson duration.");
  }

  const body = {
    name,
    description: form.description.trim(),
    vehicleType: form.vehicleType,
    pricingType: form.pricingType,
    price,
    lessonCount,
    durationMins,
    includesHomePickup: Boolean(form.includesHomePickup),
    includesTheory: Boolean(form.includesTheory),
    includesRoadSignsClass: Boolean(form.includesRoadSignsClass),
    includesRtoAssistance: Boolean(form.includesRtoAssistance),
    includesTestDayVehicle: Boolean(form.includesTestDayVehicle),
    requiresDrivingLicence: Boolean(form.requiresDrivingLicence),
  };

  return apiRequest(
    courseId
      ? `/courses/${encodeURIComponent(courseId)}`
      : "/courses",
    {
      method: courseId ? "PATCH" : "POST",
      body,
    }
  );
}

export function updateCourseStatus(courseId, isActive) {
  return apiRequest(
    `/courses/${encodeURIComponent(courseId)}/status`,
    {
      method: "PATCH",
      body: {
        isActive: Boolean(isActive),
      },
    }
  );
}

// =====================================
// ENQUIRIES / CRM
// =====================================

export async function getLeads({
  search = "",
  status = "all",
  page = 1,
  limit = 12,
  signal,
} = {}) {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (search.trim()) {
    query.set("search", search.trim());
  }

  if (status !== "all") {
    query.set("status", status);
  }

  const response = await apiRequest(
    `/leads?${query.toString()}`,
    { signal }
  );

  return {
    leads: response.leads.map((lead) => ({
      ...lead,
      id: normalizeId(lead),
    })),
    pagination: response.pagination,
  };
}

export async function getLeadStats(signal) {
  const response = await apiRequest("/leads/stats", {
    signal,
  });

  return response.stats;
}

export function createLead(form) {
  const name = form.name.trim();
  const phone = normalizePhone(form.phone);

  if (!name) {
    throw new Error("Learner name is required.");
  }

  if (!/^[6-9]\d{9}$/.test(phone)) {
    throw new Error("Enter a valid 10-digit Indian mobile number.");
  }

  return apiRequest("/leads", {
    method: "POST",
    body: {
      name,
      phone,
      email: form.email.trim(),
      address: form.address.trim(),
      source: form.source,
      priority: "medium",
      interestedCourse: form.courseId || null,
    },
  });
}

export function updateLeadStatus(leadId, form) {
  const validStatuses = LEAD_STATUSES
    .filter((item) => item.value !== "converted")
    .map((item) => item.value);

  if (!validStatuses.includes(form.status)) {
    throw new Error("Select a valid enquiry stage.");
  }

  const body = {
    status: form.status,
  };

  if (form.status === "trial_scheduled") {
    if (!form.trialDate) {
      throw new Error("Select a trial date and time.");
    }

    // The form uses Indian Standard Time.
    const date = new Date(`${form.trialDate}:00+05:30`);

    if (
      Number.isNaN(date.getTime()) ||
      date.getTime() <= Date.now()
    ) {
      throw new Error("Trial date must be in the future.");
    }

    body.trialDate = date.toISOString();
  }

  if (form.status === "lost") {
    if (!form.lostReason.trim()) {
      throw new Error("Please enter the reason for closing this enquiry.");
    }

    body.lostReason = form.lostReason.trim();
  }

  return apiRequest(
    `/leads/${encodeURIComponent(leadId)}/status`,
    {
      method: "PATCH",
      body,
    }
  );
}

// =====================================
// ADMISSIONS
// =====================================

export async function getAdmissions({
  page = 1,
  limit = 12,
  signal,
} = {}) {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  const response = await apiRequest(
    `/enrollments?${query.toString()}`,
    { signal }
  );

  return {
    enrollments: response.enrollments.map((item) => ({
      ...item,
      id: normalizeId(item),
    })),
    pagination: response.pagination,
  };
}

export async function getLearnerOptions(phone, signal) {
  const query = new URLSearchParams({ phone });

  const response = await apiRequest(
    `/enrollments/learner-options?${query.toString()}`,
    { signal }
  );

  return response.learners;
}

export function convertLead(leadId, form, course) {
  const learnerId = form.learnerId.trim();

  if (!/^[a-fA-F0-9]{24}$/.test(learnerId)) {
    throw new Error("Enter a valid registered learner ID.");
  }

  if (!course?.id) {
    throw new Error("Please select an active course.");
  }

  const quantity =
    course.pricingType === "per_lesson"
      ? Number(form.quantity)
      : 1;

  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > 100
  ) {
    throw new Error("Lesson quantity must be between 1 and 100.");
  }

  const courseFeePaise =
    Math.round(Number(course.price) * 100) * quantity;

  const discount = parseMoney(form.discount, "Discount");
  const initialPayment = parseMoney(
    form.initialPayment,
    "Initial payment"
  );

  const discountPaise = Math.round(discount * 100);
  const paymentPaise = Math.round(initialPayment * 100);

  if (discountPaise > courseFeePaise) {
    throw new Error("Discount cannot exceed the course fee.");
  }

  if (paymentPaise > courseFeePaise - discountPaise) {
    throw new Error("Payment cannot exceed the final course fee.");
  }

  if (
    course.requiresDrivingLicence &&
    !form.drivingLicenceVerified
  ) {
    throw new Error("Driving licence verification is required.");
  }

  const body = {
    learnerId,
    courseId: course.id,
    quantity,
    discount,
    initialPayment,
    pickupAddress: form.pickupAddress.trim(),
    drivingLicenceVerified: Boolean(form.drivingLicenceVerified),
  };

  if (initialPayment > 0) {
    if (
      !PAYMENT_METHODS.some(
        (item) => item.value === form.paymentMethod
      )
    ) {
      throw new Error("Select a valid payment method.");
    }

    body.paymentMethod = form.paymentMethod;

    if (form.paymentMethod !== "cash") {
      const transactionId = form.transactionId.trim();

      if (!transactionId) {
        throw new Error("Transaction ID is required.");
      }

      body.transactionId = transactionId;
    }
  }

  return apiRequest(
    `/enrollments/convert/${encodeURIComponent(leadId)}`,
    {
      method: "POST",
      body,
    }
  );
}