import slotLockModel from "../models/slotLock.model.js";

export const SLOT_MS = 15 * 60 * 1000;

export const fail = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.status = statusCode;
  throw error;
};

// ================= IST TIME =================

export const getISTParts = (date) => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
};

// ================= VALIDATE SLOT =================

export const validateSlot = (startTime, endTime) => {
  if (
    !Number.isFinite(startTime.getTime()) ||
    !Number.isFinite(endTime.getTime())
  ) {
    fail(400, "Invalid lesson timing");
  }

  if (startTime <= new Date() || endTime <= startTime) {
    fail(400, "Invalid lesson time range");
  }

  if (
    startTime.getTime() % SLOT_MS !== 0 ||
    endTime.getTime() % SLOT_MS !== 0
  ) {
    fail(400, "Lesson must follow 15-minute slots");
  }

  const start = getISTParts(startTime);
  const end = getISTParts(endTime);

  if (
    start.year !== end.year ||
    start.month !== end.month ||
    start.day !== end.day ||
    `${start.hour}:${start.minute}` < "06:00" ||
    `${end.hour}:${end.minute}` > "20:00"
  ) {
    fail(400, "School timing is 06:00 AM to 08:00 PM");
  }
};

// ================= GENERATE SLOT TIMES =================

export const generateSlots = (startTime, endTime) => {
  const slots = [];

  for (
    let time = startTime.getTime();
    time < endTime.getTime();
    time += SLOT_MS
  ) {
    slots.push(new Date(time));
  }

  return slots;
};

// ================= RESERVE SLOTS =================

export const reserveSlots = async (lesson, session) => {
  const slots = generateSlots(lesson.startTime, lesson.endTime);

  const resources = [
    {
      resourceType: "learner",
      resourceId: lesson.learner,
    },
    {
      resourceType: "instructor",
      resourceId: lesson.instructor,
    },
    {
      resourceType: "vehicle",
      resourceId: lesson.vehicle,
    },
  ];

  const locks = [];

  for (const slotStart of slots) {
    for (const resource of resources) {
      locks.push({
        ...resource,
        slotStart,
        lesson: lesson._id,
      });
    }
  }

  await slotLockModel.insertMany(locks, { session });
};

// ================= RELEASE SLOTS =================

export const releaseSlots = async (lessonId, session) => {
  await slotLockModel.deleteMany({ lesson: lessonId }, { session });
};

export const replaceSlotLocks = async (lesson, session) => {
  const oldLocks = await slotLockModel
    .find({ lesson: lesson._id })
    .session(session);

  const resources = [
    {
      resourceType: "learner",
      resourceId: lesson.learner,
    },
    {
      resourceType: "instructor",
      resourceId: lesson.instructor,
    },
    {
      resourceType: "vehicle",
      resourceId: lesson.vehicle,
    },
  ];

  const newLocks = [];

  for (
    let time = lesson.startTime.getTime();
    time < lesson.endTime.getTime();
    time += SLOT_MS
  ) {
    for (const resource of resources) {
      newLocks.push({
        ...resource,
        slotStart: new Date(time),
        lesson: lesson._id,
      });
    }
  }

  const getKey = (lock) =>
    `${lock.resourceType}:${lock.resourceId}:${lock.slotStart.getTime()}`;

  const oldKeys = new Set(oldLocks.map(getKey));
  const newKeys = new Set(newLocks.map(getKey));

  const locksToInsert = newLocks.filter(
    (lock) => !oldKeys.has(getKey(lock))
  );

  const locksToDelete = oldLocks
    .filter((lock) => !newKeys.has(getKey(lock)))
    .map((lock) => lock._id);

  if (locksToInsert.length) {
    await slotLockModel.insertMany(
      locksToInsert,
      { session }
    );
  }

  if (locksToDelete.length) {
    await slotLockModel.deleteMany(
      { _id: { $in: locksToDelete } },
      { session }
    );
  }
};
