import { apiRequest } from "../../../services/api.js";

import {
  getInstructors,
  getVehicles,
} from "./fleetManagementApi.js";

import {
  getEnrollmentDirectory,
} from "./learnerPaymentsApi.js";

export const OPEN_MINUTE = 6 * 60;
export const CLOSE_MINUTE = 20 * 60;
export const SLOT_MINUTES = 15;

export function recordId(record) {
  if (!record) return "";

  if (typeof record === "string") {
    return record;
  }

  return String(record._id || record.id || "");
}

export function istDate(value = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(value));

  const result = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );

  return `${result.year}-${result.month}-${result.day}`;
}

export function istMinutes(value) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));

  const result = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );

  return Number(result.hour) * 60 + Number(result.minute);
}

export function minuteToClock(minutes) {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;

  return `${String(hour).padStart(2, "0")}:${String(
    minute
  ).padStart(2, "0")}`;
}

export function clockLabel(minutes) {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;

  return `${hour % 12 || 12}:${String(minute).padStart(
    2,
    "0"
  )} ${hour >= 12 ? "PM" : "AM"}`;
}

export function formatLessonTime(value) {
  return clockLabel(istMinutes(value));
}

export function slotStart(date, minutes) {
  return new Date(
    `${date}T${minuteToClock(minutes)}:00+05:30`
  ).toISOString();
}

export function formatStatus(value) {
  return String(value || "unknown")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) =>
      character.toUpperCase()
    );
}

export function instructorName(instructor) {
  return (
    instructor?.user?.name ||
    instructor?.name ||
    instructor?.employeeId ||
    "Instructor"
  );
}

export function vehicleName(vehicle) {
  return (
    [
      vehicle?.brand,
      vehicle?.model,
      vehicle?.registrationNumber,
    ]
      .filter(Boolean)
      .join(" · ") || "Vehicle"
  );
}

export function enrollmentName(enrollment) {
  return enrollment?.learner?.name || "Learner";
}

export function enrollmentCourse(enrollment) {
  return (
    enrollment?.courseSnapshot?.name ||
    enrollment?.course?.name ||
    "Course"
  );
}

export const TIME_SLOTS = Array.from(
  {
    length:
      (CLOSE_MINUTE - OPEN_MINUTE) / SLOT_MINUTES,
  },
  (_, index) =>
    OPEN_MINUTE + index * SLOT_MINUTES
);

export const LESSON_STYLES = {
  scheduled:
    "border-[#FFB800]/50 bg-[#FFF8E5] text-[#16181D]",

  in_progress:
    "border-[#16181D] bg-[#16181D] text-white",

  completed:
    "border-[#1FA971]/30 bg-[#E8F7F0] text-[#146C48]",

  cancelled:
    "border-[#E5E7EB] bg-[#F3F4F6] text-[#6B7280]",

  no_show:
    "border-[#E5484D]/30 bg-[#FFF0F0] text-[#E5484D]",
};

export async function getLessons(signal) {
  const response = await apiRequest("/lessons", {
    signal,
  });

  return response.lessons.map((lesson) => ({
    ...lesson,
    id: recordId(lesson),
  }));
}

export async function getTimetableData(signal) {
  const [
    lessons,
    instructors,
    vehicles,
    enrollments,
  ] = await Promise.all([
    getLessons(signal),
    getInstructors(signal),
    getVehicles(signal),
    getEnrollmentDirectory(signal),
  ]);

  return {
    lessons,
    instructors,
    vehicles,
    enrollments,
  };
}

export function getBookableEnrollments(enrollments) {
  return enrollments.filter(
    (enrollment) =>
      enrollment.status === "active" &&
      Number(
        enrollment.practicalCredits?.available
      ) > 0
  );
}

export function getEligibleVehicles(
  vehicles,
  vehicleType,
  endTime
) {
  const end = new Date(endTime).getTime();

  return vehicles.filter((vehicle) => {
    if (vehicle.status !== "active") return false;

    if (vehicle.vehicleType !== vehicleType) {
      return false;
    }

    if (
      vehicleType === "car" &&
      !vehicle.hasDualControls
    ) {
      return false;
    }

    function validExpiry(expiry) {
      return (
        Boolean(expiry) &&
        new Date(expiry).getTime() > end
      );
    }

    if (
      !validExpiry(vehicle.insurance?.expiryDate)
    ) {
      return false;
    }

    if (
      vehicle.fuelType !== "electric" &&
      !validExpiry(vehicle.puc?.expiryDate)
    ) {
      return false;
    }

    if (
      vehicle.fitnessCertificate?.expiryDate &&
      !validExpiry(
        vehicle.fitnessCertificate.expiryDate
      )
    ) {
      return false;
    }

    return true;
  });
}

export function validateBooking(booking) {
  const {
    enrollmentId,
    learnerId,
    instructorId,
    vehicleId,
    startTime,
    durationMins,
  } = booking;

  if (
    !enrollmentId ||
    !learnerId ||
    !instructorId ||
    !vehicleId
  ) {
    throw new Error(
      "Select an enrollment, instructor and vehicle."
    );
  }

  if (![30, 45, 60].includes(durationMins)) {
    throw new Error("Invalid course lesson duration.");
  }

  const start = new Date(startTime);

  if (
    !Number.isFinite(start.getTime()) ||
    start.getTime() <= Date.now()
  ) {
    throw new Error(
      "Lessons must be scheduled in the future."
    );
  }

  const minutes = istMinutes(start);

  if (
    minutes < OPEN_MINUTE ||
    minutes + durationMins > CLOSE_MINUTE ||
    start.getTime() % (15 * 60000) !== 0
  ) {
    throw new Error(
      "Choose a 15-minute slot between 6 AM and 8 PM."
    );
  }

  return new Date(
    start.getTime() + durationMins * 60000
  ).toISOString();
}

export async function checkBookingAvailability(
  booking,
  signal
) {
  const endTime = validateBooking(booking);

  const params = new URLSearchParams({
    startDate: booking.startTime,
    endDate: endTime,
    vehicleType: booking.vehicleType,
  });

  const [slots, eligible] = await Promise.all([
    apiRequest("/slots/check", {
      method: "POST",
      signal,
      body: {
        learnerId: booking.learnerId,
        instructorId: booking.instructorId,
        vehicleId: booking.vehicleId,
        startTime: booking.startTime,
        durationMins: booking.durationMins,
      },
    }),

    apiRequest(
      `/instructors/available?${params.toString()}`,
      { signal }
    ),
  ]);

  if (slots.conflictFree !== true) {
    const resources = (
      slots.conflictingResources || []
    )
      .map(formatStatus)
      .join(", ");

    throw new Error(
      resources
        ? `Booking conflict: ${resources} already reserved during this lesson.`
        : "The requested slot has a booking conflict."
    );
  }

  const instructorAvailable =
    eligible.instructors.some(
      (instructor) =>
        recordId(instructor) === booking.instructorId
    );

  if (!instructorAvailable) {
    throw new Error(
      "This instructor is unavailable for the selected course or timing. Check their shift, leave and driving licence."
    );
  }

  return {
    conflictFree: true,
    endTime,
  };
}

export async function bookLesson(booking) {
  // Recheck before sending the final booking request.
  await checkBookingAvailability(booking);

  // The backend transaction performs the final validation
  // and locks the learner, instructor and vehicle slots.
  const response = await apiRequest("/lessons", {
    method: "POST",

    body: {
      enrollmentId: booking.enrollmentId,
      instructorId: booking.instructorId,
      vehicleId: booking.vehicleId,
      startTime: booking.startTime,

      preferences: {
        instructorGender: "any",
        homePickup: false,
      },
    },
  });

  return response.lesson;
}

export async function startLesson(id) {
  return apiRequest(`/lessons/${id}/start`, {
    method: "PATCH",
  });
}

export async function completeLesson(
  id,
  instructorRemarks
) {
  return apiRequest(`/lessons/${id}/complete`, {
    method: "PATCH",

    body: {
      instructorRemarks,
    },
  });
}

export async function cancelLesson(
  id,
  reason,
  schoolCancellation
) {
  return apiRequest(`/lessons/${id}/cancel`, {
    method: "PATCH",

    body: {
      reason,
      schoolCancellation,
    },
  });
}

export async function markNoShow(id) {
  return apiRequest(`/lessons/${id}/no-show`, {
    method: "PATCH",
  });
}

export async function addLessonRemarks(id, remarks) {
  return apiRequest(`/lessons/${id}/remarks`, {
    method: "PATCH",
    body: { remarks },
  });
}

export async function rescheduleLesson(
  id,
  startTime,
  reason
) {
  return apiRequest(`/rescheduling/${id}`, {
    method: "PATCH",

    body: {
      startTime,
      reason,
    },
  });
}