// =====================================
// DATE AND TIME UTILITIES
// =====================================

const parts = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).formatToParts(new Date());

const part = (type) =>
  parts.find((item) => item.type === type)?.value ?? "";

export const TODAY =
  `${part("year")}-${part("month")}-${part("day")}`;

export const DEMO_TIME = "07:30";

export function dateOffset(days, from = TODAY) {
  const date = new Date(from + "T00:00:00Z");

  date.setUTCDate(date.getUTCDate() + days);

  return date.toISOString().slice(0, 10);
}

export function daysUntil(date, from = TODAY) {
  return Math.round(
    (
      Date.parse(date + "T00:00:00Z") -
      Date.parse(from + "T00:00:00Z")
    ) / 86400000
  );
}

export function timeToMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);

  return hours * 60 + minutes;
}

export function minutesToTime(minutes) {
  const hours = String(
    Math.floor(minutes / 60)
  ).padStart(2, "0");

  const remaining = String(
    minutes % 60
  ).padStart(2, "0");

  return `${hours}:${remaining}`;
}

export function formatCurrency(amount) {
  return "Rs " + amount.toLocaleString("en-IN");
}

// =====================================
// COURSES
// =====================================

export const courses = [
  {
    id: "two-wheeler",
    name: "Two-Wheeler",
    price: 3500,
    lessonCount: 10,
    durationMinutes: 30,
    vehicleType: "scooter",
    description:
      "10 scooter lessons and road signs training.",
  },
  {
    id: "car-learner",
    name: "Car Learner",
    price: 7500,
    lessonCount: 20,
    durationMinutes: 45,
    vehicleType: "car",
    description:
      "20 car lessons, theory, home pick-up and simulator sessions.",
  },
  {
    id: "car-licence",
    name: "Car + Licence",
    price: 10500,
    lessonCount: 20,
    durationMinutes: 45,
    vehicleType: "car",
    description:
      "Car training plus licence paperwork and RTO test support.",
  },
  {
    id: "refresher",
    name: "Refresher",
    price: 700,
    lessonCount: 1,
    durationMinutes: 60,
    vehicleType: "car",
    description:
      "One-hour refresher for licence holders.",
  },
];

// =====================================
// INSTRUCTORS
// =====================================

export const instructors = [
  {
    id: "I01",
    name: "Rajesh Patil",
    gender: "man",
    shift: "morning",
    startTime: "06:00",
    endTime: "13:00",
    available: true,
  },
  {
    id: "I02",
    name: "Sneha Jadhav",
    gender: "woman",
    shift: "morning",
    startTime: "06:00",
    endTime: "13:00",
    available: true,
  },
  {
    id: "I03",
    name: "Amit Shinde",
    gender: "man",
    shift: "morning",
    startTime: "06:00",
    endTime: "13:00",
    available: true,
  },
  {
    id: "I04",
    name: "Pooja Kulkarni",
    gender: "woman",
    shift: "morning",
    startTime: "06:00",
    endTime: "13:00",
    available: true,
  },
  {
    id: "I05",
    name: "Sanjay More",
    gender: "man",
    shift: "morning",
    startTime: "06:00",
    endTime: "13:00",
    available: false,
  },
  {
    id: "I06",
    name: "Vikram Pawar",
    gender: "man",
    shift: "evening",
    startTime: "13:00",
    endTime: "20:00",
    available: true,
  },
  {
    id: "I07",
    name: "Neha Deshmukh",
    gender: "woman",
    shift: "evening",
    startTime: "13:00",
    endTime: "20:00",
    available: true,
  },
  {
    id: "I08",
    name: "Rahul Joshi",
    gender: "man",
    shift: "evening",
    startTime: "13:00",
    endTime: "20:00",
    available: true,
  },
  {
    id: "I09",
    name: "Kavita Bhosale",
    gender: "woman",
    shift: "evening",
    startTime: "13:00",
    endTime: "20:00",
    available: true,
  },
  {
    id: "I10",
    name: "Mahesh Kale",
    gender: "man",
    shift: "evening",
    startTime: "13:00",
    endTime: "20:00",
    available: true,
  },
];

// =====================================
// VEHICLES - 12 CARS + 6 SCOOTERS
// =====================================

const cars = Array.from(
  { length: 12 },
  (_, i) => ({
    id: `C${String(i + 1).padStart(2, "0")}`,
    name: `Car ${i + 1}`,
    model: [
      "Maruti Suzuki Swift",
      "Hyundai i10",
      "Maruti Suzuki Wagon R",
    ][i % 3],
    registration: `MH 12 FG ${1001 + i}`,
    type: "car",
    dualControl: true,
    status:
      i === 6
        ? "breakdown"
        : i === 9
          ? "maintenance"
          : "available",
    serviceDue: dateOffset(i === 4 ? 3 : 20 + i * 4),
    insuranceExpiry: dateOffset(50 + i * 8),
  })
);

const scooters = Array.from(
  { length: 6 },
  (_, i) => ({
    id: `S${String(i + 1).padStart(2, "0")}`,
    name: `Scooter ${i + 1}`,
    model: [
      "Honda Activa",
      "TVS Jupiter",
    ][i % 2],
    registration: `MH 12 FG ${2001 + i}`,
    type: "scooter",
    dualControl: false,
    status: "available",
    serviceDue: dateOffset(18 + i * 6),
    insuranceExpiry: dateOffset(
      i === 2 ? 7 : 60 + i * 4
    ),
  })
);

export const vehicles = cars.concat(scooters);

// =====================================
// LEARNERS
// =====================================

const learnerSeeds = [
  [
    "L01", "Aarav Kulkarni", "Kothrud",
    "car-learner", "I01", "C01",
    12, 4, 2, 2, true, -25,
  ],
  [
    "L02", "Isha Patil", "Baner",
    "two-wheeler", "I02", "S01",
    4, 3, 0, 0, false, -10,
  ],
  [
    "L03", "Aditya Deshmukh", "Wakad",
    "car-licence", "I03", "C03",
    16, 5, 4, 3, true, -40,
  ],
  [
    "L04", "Ananya Joshi", "Aundh",
    "car-learner", "I04", "C04",
    7, 3, 2, 1, true, -18,
  ],
  [
    "L05", "Rohan Pawar", "Hinjawadi",
    "car-licence", "I06", "C05",
    18, 5, 4, 4, false, -42,
  ],
  [
    "L06", "Meera Shah", "Viman Nagar",
    "two-wheeler", "I07", "S02",
    6, 4, 0, 0, false, -15,
  ],
  [
    "L07", "Siddharth Rao", "Hadapsar",
    "refresher", "I08", "C06",
    0, 4, 3, 3, false, -1,
  ],
  [
    "L08", "Tanvi More", "Pashan",
    "car-licence", "I09", "C08",
    20, 5, 5, 5, false, -65,
  ],
  [
    "L09", "Omkar Jadhav", "Shivajinagar",
    "car-learner", "I10", "C09",
    3, 2, 1, 1, true, -8,
  ],
  [
    "L10", "Riya Shinde", "Kharadi",
    "car-learner", "I01", "C01",
    8, 4, 3, 2, true, -20,
  ],
  [
    "L11", "Nikhil Bhosale", "Dhanori",
    "two-wheeler", "I02", "S01",
    6, 5, 0, 0, false, -14,
  ],
  [
    "L12", "Sakshi Kale", "Kondhwa",
    "car-licence", "I03", "C03",
    10, 4, 3, 2, true, -24,
  ],
];

function requireCourse(id) {
  const course = courses.find(
    (item) => item.id === id
  );

  if (!course) {
    throw new Error("Unknown course: " + id);
  }

  return course;
}

export const learners = learnerSeeds.map(
  ([
    id,
    name,
    location,
    courseId,
    instructorId,
    vehicleId,
    completedLessons,
    steering,
    reverseParking,
    hillStart,
    pickupRequired,
    joined,
  ]) => ({
    id,
    name,
    location,
    courseId,
    instructorId,
    vehicleId,
    completedLessons,
    skills: {
      steering,
      reverseParking,
      hillStart,
    },
    fee: requireCourse(courseId).price,
    pickupRequired,
    joinedOn: dateOffset(joined),
  })
);

function requireLearner(id) {
  const learner = learners.find(
    (item) => item.id === id
  );

  if (!learner) {
    throw new Error("Unknown learner: " + id);
  }

  return learner;
}

// =====================================
// 25 LESSONS FOR TODAY
// =====================================

const lessonSeeds = [
  ["L01", "06:00"],
  ["L02", "06:00"],
  ["L11", "06:30"],
  ["L10", "06:45"],
  ["L03", "07:00"],
  ["L04", "07:15"],
  ["L12", "08:00"],
  ["L01", "09:00"],
  ["L02", "09:00"],
  ["L04", "09:00"],
  ["L11", "09:30"],
  ["L03", "10:00"],
  ["L10", "10:00"],
  ["L02", "11:00"],
  ["L04", "11:00"],
  ["L12", "11:00"],
  ["L10", "11:30"],
  ["L11", "11:30"],
  ["L05", "13:00"],
  ["L06", "13:30"],
  ["L09", "14:00"],
  ["L07", "15:00"],
  ["L05", "16:00"],
  ["L06", "17:00"],
  ["L09", "19:15"],
];

export const lessons = lessonSeeds.map(
  ([learnerId, startTime], i) => {
    const learner = requireLearner(learnerId);

    const durationMinutes =
      requireCourse(learner.courseId).durationMinutes;

    const endTime = minutesToTime(
      timeToMinutes(startTime) + durationMinutes
    );

    const status =
      endTime <= DEMO_TIME
        ? "completed"
        : startTime <= DEMO_TIME
          ? "in-progress"
          : "scheduled";

    return {
      id: `LS${String(i + 1).padStart(2, "0")}`,
      learnerId,
      instructorId: learner.instructorId,
      vehicleId: learner.vehicleId,
      date: TODAY,
      startTime,
      endTime,
      durationMinutes,
      status,
    };
  }
);

// =====================================
// PAYMENTS
// =====================================

const paymentSeeds = [
  ["L01", 3750, "UPI", -12],
  ["L02", 3500, "Cash", -2],
  ["L03", 10500, "Card", 0],
  ["L04", 3750, "UPI", -3],
  ["L05", 5250, "Cash", -15],
  ["L06", 3500, "UPI", -1],
  ["L07", 0, null, 0],
  ["L08", 10500, "Card", -20],
  ["L09", 0, null, -4],
  ["L10", 7500, "UPI", -5],
  ["L11", 1750, "Cash", -2],
  ["L12", 5250, "UPI", -1],
];

export const payments = paymentSeeds.map(
  ([learnerId, amount, method, offset], i) => {
    const totalAmount =
      requireLearner(learnerId).fee;

    const balance = totalAmount - amount;

    return {
      id: `P${String(i + 1).padStart(2, "0")}`,
      learnerId,
      totalAmount,
      amount,
      balance,
      method,
      date: dateOffset(offset),
      status:
        balance === 0
          ? "paid"
          : amount === 0
            ? "pending"
            : "partial",
    };
  }
);

// =====================================
// LICENCE TRACKER
// =====================================

export const licences = [
  {
    id: "LL01",
    learnerId: "L01",
    stage: "waiting-30-days",
    issuedOn: dateOffset(-18),
    expiresOn: dateOffset(164),
    testDate: null,
  },
  {
    id: "LL02",
    learnerId: "L02",
    stage: "documents",
    issuedOn: null,
    expiresOn: null,
    testDate: null,
  },
  {
    id: "LL03",
    learnerId: "L03",
    stage: "test-booked",
    issuedOn: dateOffset(-173),
    expiresOn: dateOffset(9),
    testDate: dateOffset(4),
  },
  {
    id: "LL04",
    learnerId: "L04",
    stage: "learner-licence",
    issuedOn: dateOffset(-2),
    expiresOn: dateOffset(180),
    testDate: null,
  },
  {
    id: "LL05",
    learnerId: "L05",
    stage: "test-booked",
    issuedOn: dateOffset(-170),
    expiresOn: dateOffset(12),
    testDate: dateOffset(7),
  },
  {
    id: "LL06",
    learnerId: "L06",
    stage: "waiting-30-days",
    issuedOn: dateOffset(-12),
    expiresOn: dateOffset(170),
    testDate: null,
  },
  {
    id: "LL08",
    learnerId: "L08",
    stage: "passed",
    issuedOn: dateOffset(-90),
    expiresOn: dateOffset(92),
    testDate: dateOffset(-2),
  },
  {
    id: "LL09",
    learnerId: "L09",
    stage: "documents",
    issuedOn: null,
    expiresOn: null,
    testDate: null,
  },
  {
    id: "LL10",
    learnerId: "L10",
    stage: "waiting-30-days",
    issuedOn: dateOffset(-15),
    expiresOn: dateOffset(167),
    testDate: null,
  },
  {
    id: "LL11",
    learnerId: "L11",
    stage: "test-booked",
    issuedOn: dateOffset(-100),
    expiresOn: dateOffset(82),
    testDate: dateOffset(10),
  },
  {
    id: "LL12",
    learnerId: "L12",
    stage: "waiting-30-days",
    issuedOn: dateOffset(-23),
    expiresOn: dateOffset(159),
    testDate: null,
  },
];

// =====================================
// ENQUIRIES
// =====================================

export const enquiries = [
  {
    id: "E01",
    name: "Priya Nair",
    phone: "+91 XXXXX 1201",
    location: "Baner",
    courseId: "car-licence",
    source: "WhatsApp",
    status: "new",
    date: TODAY,
  },
  {
    id: "E02",
    name: "Arjun Mehta",
    phone: "+91 XXXXX 1202",
    location: "Kothrud",
    courseId: "car-learner",
    source: "Call",
    status: "trial-booked",
    date: TODAY,
  },
  {
    id: "E03",
    name: "Diya Jadhav",
    phone: "+91 XXXXX 1203",
    location: "Wakad",
    courseId: "two-wheeler",
    source: "Walk-in",
    status: "follow-up",
    date: TODAY,
  },
  {
    id: "E04",
    name: "Vivek Sharma",
    phone: "+91 XXXXX 1204",
    location: "Hinjawadi",
    courseId: "refresher",
    source: "WhatsApp",
    status: "new",
    date: dateOffset(-1),
  },
  {
    id: "E05",
    name: "Sakshi Kale",
    phone: "+91 XXXXX 1205",
    location: "Kondhwa",
    courseId: "car-licence",
    source: "Call",
    status: "enrolled",
    date: dateOffset(-2),
  },
];