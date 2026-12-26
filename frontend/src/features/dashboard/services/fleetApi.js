import {
  vehicles,
  TODAY,
  daysUntil,
} from "../../../data/mock.js";

import { getTimetable } from "./api.js";

const STORAGE_KEY = "firstgear-fleet-status";

const VALID_STATUSES = [
  "available",
  "maintenance",
  "breakdown",
];

// =====================================
// RESTORE SAVED VEHICLE STATUS
// =====================================

function readSavedStatuses() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "{}"
    );

    return saved &&
      typeof saved === "object" &&
      !Array.isArray(saved)
      ? saved
      : {};
  } catch {
    return {};
  }
}

const savedStatuses = readSavedStatuses();

vehicles.forEach((vehicle) => {
  const saved = savedStatuses[vehicle.id];

  if (VALID_STATUSES.includes(saved)) {
    vehicle.status = saved;
  }
});

// =====================================
// VEHICLE DATE INFORMATION
// =====================================

function getDaysRemaining(date) {
  if (!date) return null;

  const days = daysUntil(date, TODAY);

  return Number.isFinite(days) ? days : null;
}

// =====================================
// GET FLEET DATA
// =====================================

export function getFleet() {
  // TODO: Fetch fleet records from Odoo fleet.vehicle.

  const timetable = getTimetable(TODAY);

  const activeLessons = timetable.lessons.filter(
    (lesson) =>
      lesson.status === "scheduled" ||
      lesson.status === "in-progress"
  );

  return vehicles.map((vehicle) => {
    const serviceDays = getDaysRemaining(
      vehicle.serviceDue
    );

    const insuranceDays = getDaysRemaining(
      vehicle.insuranceExpiry
    );

    const assignedLessons = activeLessons
      .filter(
        (lesson) => lesson.vehicleId === vehicle.id
      )
      .map((lesson) => ({
        ...lesson,

        learnerName:
          timetable.learners.find(
            (learner) =>
              learner.id === lesson.learnerId
          )?.name || "Learner",

        instructorName:
          timetable.instructors.find(
            (instructor) =>
              instructor.id === lesson.instructorId
          )?.name || "Instructor",
      }));

    return {
      ...vehicle,

      serviceDays,
      insuranceDays,

      serviceAlert:
        serviceDays !== null && serviceDays <= 7,

      insuranceAlert:
        insuranceDays !== null && insuranceDays <= 15,

      assignedLessons,

      lessonCount: assignedLessons.length,
    };
  });
}

// =====================================
// FLEET STATISTICS
// =====================================

export function getFleetStats(fleet = getFleet()) {
  return {
    total: fleet.length,

    cars: fleet.filter(
      (vehicle) => vehicle.type === "car"
    ).length,

    scooters: fleet.filter(
      (vehicle) => vehicle.type === "scooter"
    ).length,

    available: fleet.filter(
      (vehicle) => vehicle.status === "available"
    ).length,

    maintenance: fleet.filter(
      (vehicle) => vehicle.status === "maintenance"
    ).length,

    breakdown: fleet.filter(
      (vehicle) => vehicle.status === "breakdown"
    ).length,

    serviceDue: fleet.filter(
      (vehicle) => vehicle.serviceAlert
    ).length,

    insuranceDue: fleet.filter(
      (vehicle) => vehicle.insuranceAlert
    ).length,
  };
}

// =====================================
// UPDATE VEHICLE STATUS
// =====================================

export function updateVehicleStatus(
  vehicleId,
  nextStatus
) {
  // TODO: Write vehicle status to Odoo.

  const vehicle = vehicles.find(
    (item) => item.id === vehicleId
  );

  if (!vehicle) {
    return {
      success: false,
      message: "Vehicle not found.",
    };
  }

  if (!VALID_STATUSES.includes(nextStatus)) {
    return {
      success: false,
      message: "Invalid vehicle status.",
    };
  }

  // Update the shared mock object immediately.
  // Existing timetable validation reads this status.

  vehicle.status = nextStatus;

  savedStatuses[vehicleId] = nextStatus;

  let persistent = true;

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(savedStatuses)
    );
  } catch {
    persistent = false;
  }

  const messages = {
    available: `${vehicle.name} is now available.`,

    maintenance:
      `${vehicle.name} marked for maintenance.`,

    breakdown:
      `${vehicle.name} marked unavailable due to breakdown.`,
  };

  return {
    success: true,
    persistent,

    message: persistent
      ? messages[nextStatus]
      : `${messages[nextStatus]} Changes could not be saved for the next refresh.`,
  };
}