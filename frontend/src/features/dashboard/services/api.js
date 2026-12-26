import {
  courses,
  learners,
  lessons,
  licences,
  vehicles,
  payments,
  enquiries,
  instructors,
  TODAY,
  DEMO_TIME,
  dateOffset,
  daysUntil,
  timeToMinutes,
  minutesToTime,
} from "../../../data/mock.js";

export {
  TODAY,
  dateOffset,
  timeToMinutes,
  minutesToTime,
};

// =====================================
// LOCAL BOOKING STORAGE
// =====================================

// TODO: Replace local storage with Odoo.
// TODO: Validate conflicts on the backend
// before saving lesson bookings.

const STORAGE_KEY = `firstgear-bookings-${TODAY}`;

function readSavedBookings() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    const parsed = stored
      ? JSON.parse(stored)
      : [];

    return Array.isArray(parsed)
      ? parsed
      : [];

  } catch {
    return [];
  }
}

let savedBookings = readSavedBookings();

function saveBookings() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(savedBookings)
    );
  } catch {
    // Continue using in-memory booking data.
  }
}

function getAllLessons() {
  return lessons.concat(savedBookings);
}

// =====================================
// OWNER DASHBOARD
// =====================================

export function getOwnerDashboard(period = "month") {

  // TODO: Fetch dashboard data from Odoo.

  const todayLessons = getAllLessons().filter(
    (lesson) =>
      lesson.date === TODAY &&
      lesson.status !== "cancelled"
  );

  const completedLessons = todayLessons.filter(
    (lesson) => lesson.status === "completed"
  ).length;

  const pendingPayments = payments.reduce(
    (total, payment) => total + payment.balance,
    0
  );

  const pendingLearners = new Set(
    payments
      .filter((payment) => payment.balance > 0)
      .map((payment) => payment.learnerId)
  ).size;

  const activeLicences = licences.filter(
    (licence) =>
      licence.stage !== "passed" &&
      licence.expiresOn !== null
  );

  const expiringLicences = activeLicences.filter(
    (licence) => {
      const days = daysUntil(licence.expiresOn);

      return days >= 0 && days <= 15;
    }
  );

  const expiredLicences = activeLicences.filter(
    (licence) =>
      daysUntil(licence.expiresOn) < 0
  );

  const cars = vehicles.filter(
    (vehicle) => vehicle.type === "car"
  );

  const now = timeToMinutes(DEMO_TIME);

  const occupiedVehicleIds = new Set(
    todayLessons
      .filter(
        (lesson) =>
          lesson.status !== "completed" &&
          timeToMinutes(lesson.startTime) <= now &&
          now < timeToMinutes(lesson.endTime)
      )
      .map((lesson) => lesson.vehicleId)
  );

  const freeCars = cars.filter(
    (car) =>
      car.status === "available" &&
      !occupiedVehicleIds.has(car.id)
  );

  const unavailableCars = cars.filter(
    (car) => car.status !== "available"
  );

  const startDate =
    period === "today"
      ? TODAY
      : period === "week"
        ? dateOffset(-6)
        : dateOffset(-29);

  const filteredPayments = payments.filter(
    (payment) =>
      payment.date >= startDate &&
      payment.date <= TODAY
  );

  const income = courses.map((course) => {

    const courseLearnerIds = new Set(
      learners
        .filter(
          (learner) => learner.courseId === course.id
        )
        .map((learner) => learner.id)
    );

    const amount = filteredPayments
      .filter(
        (payment) =>
          courseLearnerIds.has(payment.learnerId)
      )
      .reduce(
        (total, payment) => total + payment.amount,
        0
      );

    return {
      id: course.id,
      name: course.name,
      amount,
    };
  });

  const totalIncome = income.reduce(
    (total, course) => total + course.amount,
    0
  );

  const recentEnquiries = enquiries
    .slice()
    .sort(
      (a, b) => b.date.localeCompare(a.date)
    )
    .map((enquiry) => ({
      ...enquiry,
      courseName:
        courses.find(
          (course) => course.id === enquiry.courseId
        )?.name ?? "Unknown course",
    }));

  return {
    date: TODAY,
    snapshotTime: DEMO_TIME,

    todayLessons: todayLessons.length,
    completedLessons,

    pendingPayments,
    pendingLearners,

    expiringLicences: expiringLicences.length,
    expiredLicences: expiredLicences.length,

    freeCars: freeCars.length,
    totalCars: cars.length,
    unavailableCars: unavailableCars.length,

    income,
    totalIncome,
    recentEnquiries,
  };
}

// =====================================
// TIMETABLE DATA
// =====================================

export function getTimetable(date = TODAY) {

  // TODO: Fetch selected day's lessons from Odoo.

  const selectedLessons = getAllLessons()
    .filter(
      (lesson) =>
        lesson.date === date &&
        lesson.status !== "cancelled"
    )
    .sort(
      (a, b) =>
        a.startTime.localeCompare(b.startTime)
    );

  return {
    instructors,
    learners,
    vehicles,
    courses,
    lessons: selectedLessons,
  };
}

// =====================================
// CHECK TIME OVERLAP
// =====================================

export function hasTimeOverlap(
  firstStart,
  firstEnd,
  secondStart,
  secondEnd
) {

  const aStart = timeToMinutes(firstStart);
  const aEnd = timeToMinutes(firstEnd);

  const bStart = timeToMinutes(secondStart);
  const bEnd = timeToMinutes(secondEnd);

  return aStart < bEnd && aEnd > bStart;
}

// =====================================
// VALIDATE BOOKING
// =====================================

export function validateBooking(booking) {

  const errors = [];

  const learner = learners.find(
    (item) => item.id === booking.learnerId
  );

  const instructor = instructors.find(
    (item) => item.id === booking.instructorId
  );

  const vehicle = vehicles.find(
    (item) => item.id === booking.vehicleId
  );

  const course = courses.find(
    (item) => item.id === learner?.courseId
  );

  if (!learner) {
    errors.push("Please select a learner.");
  }

  if (!instructor) {
    errors.push("Please select an instructor.");
  }

  if (!vehicle) {
    errors.push("Please select a vehicle.");
  }

  if (!course) {
    errors.push("A valid course is required.");
  }

  if (
    typeof booking.date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(booking.date) ||
    Number.isNaN(
      Date.parse(booking.date + "T00:00:00Z")
    )
  ) {
    errors.push("Please select a valid date.");
  } else if (
    new Date(
      booking.date + "T00:00:00Z"
    ).toISOString().slice(0, 10) !== booking.date
  ) {
    errors.push("Please select a valid date.");
  } else if (booking.date < TODAY) {
    errors.push("Cannot book lessons on a past date.");
  }

  const validStartTime =
    typeof booking.startTime === "string" &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(
      booking.startTime
    );

  if (!validStartTime) {
    errors.push("Please select a valid start time.");
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      durationMinutes: course?.durationMinutes ?? 0,
      endTime: "",
    };
  }

  const durationMinutes = course.durationMinutes;

  const startMinutes = timeToMinutes(
    booking.startTime
  );

  const endMinutes =
    startMinutes + durationMinutes;

  const endTime = minutesToTime(endMinutes);

  if (
    startMinutes < timeToMinutes("06:00") ||
    endMinutes > timeToMinutes("20:00")
  ) {
    errors.push(
      "Lessons must be between 6 AM and 8 PM."
    );
  }

  if (startMinutes % 15 !== 0) {
    errors.push(
      "Bookings must start on a 15-minute interval."
    );
  }

  if (!instructor.available) {
    errors.push(
      `${instructor.name} is unavailable today.`
    );
  }

  if (
    startMinutes < timeToMinutes(
      instructor.startTime
    ) ||
    endMinutes > timeToMinutes(
      instructor.endTime
    )
  ) {
    errors.push(
      `${instructor.name} is not working during this time.`
    );
  }

  if (vehicle.status !== "available") {
    errors.push(
      `${vehicle.name} is unavailable due to ${vehicle.status}.`
    );
  }

  if (vehicle.type !== course.vehicleType) {
    errors.push(
      `This course requires a ${course.vehicleType}.`
    );
  }

  const overlappingLessons = getAllLessons()
    .filter(
      (lesson) =>
        lesson.date === booking.date &&
        lesson.status !== "cancelled" &&
        hasTimeOverlap(
          booking.startTime,
          endTime,
          lesson.startTime,
          lesson.endTime
        )
    );

  const instructorConflict =
    overlappingLessons.find(
      (lesson) =>
        lesson.instructorId === booking.instructorId
    );

  if (instructorConflict) {
    errors.push(
      `Instructor conflict: ${instructor.name} is already booked from ${instructorConflict.startTime} to ${instructorConflict.endTime}.`
    );
  }

  const vehicleConflict =
    overlappingLessons.find(
      (lesson) =>
        lesson.vehicleId === booking.vehicleId
    );

  if (vehicleConflict) {
    errors.push(
      `Vehicle conflict: ${vehicle.name} is already booked from ${vehicleConflict.startTime} to ${vehicleConflict.endTime}.`
    );
  }

  const learnerConflict =
    overlappingLessons.find(
      (lesson) =>
        lesson.learnerId === booking.learnerId
    );

  if (learnerConflict) {
    errors.push(
      `Learner conflict: ${learner.name} already has a lesson from ${learnerConflict.startTime} to ${learnerConflict.endTime}.`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    endTime,
    durationMinutes,
  };
}

// =====================================
// CREATE BOOKING
// =====================================

export function createBooking(booking) {

  const validation = validateBooking(booking);

  if (!validation.valid) {
    return {
      success: false,
      errors: validation.errors,
    };
  }

  // TODO: Submit booking to Odoo.

  const newLesson = {
    id: `LS-${crypto.randomUUID()}`,
    learnerId: booking.learnerId,
    instructorId: booking.instructorId,
    vehicleId: booking.vehicleId,
    date: booking.date,
    startTime: booking.startTime,
    endTime: validation.endTime,
    durationMinutes: validation.durationMinutes,
    status: "scheduled",
  };

  savedBookings = savedBookings.concat(newLesson);

  saveBookings();

  return {
    success: true,
    lesson: newLesson,
  };
}

// =====================================
// LEARNER DIRECTORY
// =====================================

export function getLearnerDirectory() {

  // TODO: Fetch learner records, lesson progress,
  // payments and licence records from Odoo.

  const allLessons = getAllLessons();

  const now = timeToMinutes(DEMO_TIME);

  const directory = learners.map((learner) => {

    // Find learner's course.

    const course = courses.find(
      (item) => item.id === learner.courseId
    );

    // Find assigned instructor.

    const instructor = instructors.find(
      (item) => item.id === learner.instructorId
    );

    // Find assigned vehicle.

    const vehicle = vehicles.find(
      (item) => item.id === learner.vehicleId
    );

    // Course progress.

    const totalLessons = course?.lessonCount ?? 0;

    const completedLessons = Math.max(
      0,
      Math.min(
        learner.completedLessons,
        totalLessons
      )
    );

    const remainingLessons =
      totalLessons - completedLessons;

    const progress =
      totalLessons > 0
        ? Math.round(
            (completedLessons / totalLessons) * 100
          )
        : 0;

    const gear =
      progress === 0
        ? 0
        : Math.min(
            5,
            Math.ceil(progress / 20)
          );

    // Payment summary.

    const learnerPayments = payments.filter(
      (item) => item.learnerId === learner.id
    );

    const paidAmount = learnerPayments.reduce(
      (total, payment) => total + payment.amount,
      0
    );

    const totalFee =
      learner.fee ?? course?.price ?? 0;

    const pendingAmount = Math.max(
      0,
      totalFee - paidAmount
    );

    const paymentStatus =
      pendingAmount === 0
        ? "paid"
        : paidAmount === 0
          ? "pending"
          : "partial";

    // Licence information.

    const licence = licences.find(
      (item) => item.learnerId === learner.id
    );

    const licenceDaysLeft =
      licence?.expiresOn &&
      licence.stage !== "passed"
        ? daysUntil(licence.expiresOn)
        : null;

    // Find next scheduled lesson.

    const nextLesson = allLessons
      .filter(
        (lesson) =>
          lesson.learnerId === learner.id &&
          lesson.status === "scheduled" &&
          (
            lesson.date > TODAY ||
            (
              lesson.date === TODAY &&
              timeToMinutes(lesson.startTime) >= now
            )
          )
      )
      .sort(
        (a, b) =>
          a.date.localeCompare(b.date) ||
          a.startTime.localeCompare(b.startTime)
      )[0] ?? null;

    const nextInstructor = nextLesson
      ? instructors.find(
          (item) =>
            item.id === nextLesson.instructorId
        )
      : null;

    const nextVehicle = nextLesson
      ? vehicles.find(
          (item) =>
            item.id === nextLesson.vehicleId
        )
      : null;

    return {
      ...learner,

      courseName:
        course?.name ?? "Unknown course",

      vehicleType:
        course?.vehicleType ?? "car",

      instructorName:
        instructor?.name ?? "Not assigned",

      vehicleName:
        vehicle?.name ?? "Not assigned",

      totalLessons,
      completedLessons,
      remainingLessons,
      progress,
      gear,

      totalFee,
      paidAmount,
      pendingAmount,
      paymentStatus,

      licence: licence ?? null,
      licenceDaysLeft,

      nextLesson: nextLesson
        ? {
            ...nextLesson,
            instructorName:
              nextInstructor?.name ?? "Not assigned",
            vehicleName:
              nextVehicle?.name ?? "Not assigned",
          }
        : null,
    };
  });

  return {
    learners: directory,
    courses: courses.slice(),
  };
}