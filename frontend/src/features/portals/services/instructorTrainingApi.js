import {
  getAllRecords,
  trainingAction,
} from "../../dashboard/services/trainingManagementApi.js";

// ========================================
// ASSIGNED TRAINING SESSIONS
// ========================================

export function getInstructorTrainingSessions(signal) {
  return getAllRecords(
    "/simulators/sessions",
    "records",
    {},
    signal
  );
}

// ========================================
// START TRAINING
// ========================================

export function startInstructorTraining(sessionId) {
  return trainingAction(
    sessionId,
    "start",
    {}
  );
}

// ========================================
// ATTENDANCE
// ========================================

export function markTrainingAttendance(
  sessionId,
  learnerId,
  form
) {
  if (
    !["present", "late", "absent"].includes(
      form.attendanceStatus
    )
  ) {
    throw new Error("Invalid attendance status.");
  }

  return trainingAction(
    sessionId,
    `attendance/${encodeURIComponent(learnerId)}`,
    {
      attendanceStatus: form.attendanceStatus,

      remarks: String(
        form.remarks || ""
      ).trim(),
    }
  );
}

// ========================================
// SIMULATOR ASSESSMENT
// ========================================

export const SIMULATOR_SCORE_FIELDS = [
  {
    name: "vehicleControlScore",
    label: "Vehicle control",
  },
  {
    name: "steeringScore",
    label: "Steering",
  },
  {
    name: "brakingScore",
    label: "Braking",
  },
  {
    name: "accelerationScore",
    label: "Acceleration",
  },
  {
    name: "gearShiftingScore",
    label: "Gear shifting",
  },
  {
    name: "parkingScore",
    label: "Parking",
  },
  {
    name: "trafficRulesScore",
    label: "Traffic rules",
  },
  {
    name: "hazardPerceptionScore",
    label: "Hazard perception",
  },
];

function splitFeedback(value) {
  return String(value || "")
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function saveSimulatorAssessment(
  sessionId,
  learnerId,
  form
) {
  const scores = {};

  SIMULATOR_SCORE_FIELDS.forEach(({ name, label }) => {
    const input = form[name];

    if (
      input === "" ||
      input === null ||
      input === undefined
    ) {
      return;
    }

    const value = Number(input);

    if (
      !Number.isFinite(value) ||
      value < 0 ||
      value > 100
    ) {
      throw new Error(
        `${label} must be between 0 and 100.`
      );
    }

    scores[name] = value;
  });

  if (!Object.keys(scores).length) {
    throw new Error(
      "Enter at least one skill score."
    );
  }

  if (
    !["passed", "failed", "needs_practice"].includes(
      form.result
    )
  ) {
    throw new Error(
      "Select a valid assessment result."
    );
  }

  const metrics = {};

  [
    "reactionTimeMs",
    "collisionCount",
    "trafficViolationCount",
    "engineStallCount",
  ].forEach((name) => {
    const input = form[name];

    if (
      input === "" ||
      input === null ||
      input === undefined
    ) {
      return;
    }

    const value = Number(input);

    if (
      !Number.isFinite(value) ||
      value < 0 ||
      (
        name !== "reactionTimeMs" &&
        !Number.isSafeInteger(value)
      )
    ) {
      throw new Error(
        "Performance metrics must be valid non-negative numbers."
      );
    }

    metrics[name] = value;
  });

  return trainingAction(
    sessionId,
    `assessments/${encodeURIComponent(learnerId)}/simulator`,
    {
      ...scores,

      ...metrics,

      result: form.result,

      strengths: splitFeedback(form.strengths),

      improvementAreas: splitFeedback(
        form.improvementAreas
      ),

      remarks: String(
        form.remarks || ""
      ).trim(),
    },
    "PUT"
  );
}

// ========================================
// THEORY ASSESSMENT
// ========================================

export function saveTheoryAssessment(
  sessionId,
  learnerId,
  form
) {
  const totalMarks = Number(form.totalMarks);

  const obtainedMarks = Number(
    form.obtainedMarks
  );

  const passingPercentage = Number(
    form.passingPercentage
  );

  if (
    !Number.isSafeInteger(totalMarks) ||
    totalMarks < 1
  ) {
    throw new Error(
      "Total marks must be a positive integer."
    );
  }

  if (
    form.obtainedMarks === "" ||
    form.obtainedMarks === undefined ||
    !Number.isSafeInteger(obtainedMarks) ||
    obtainedMarks < 0 ||
    obtainedMarks > totalMarks
  ) {
    throw new Error(
      "Obtained marks must be between zero and total marks."
    );
  }

  if (
    !Number.isInteger(passingPercentage) ||
    passingPercentage < 1 ||
    passingPercentage > 100
  ) {
    throw new Error(
      "Passing percentage must be between 1 and 100."
    );
  }

  return trainingAction(
    sessionId,
    `assessments/${encodeURIComponent(learnerId)}/theory`,
    {
      totalMarks,
      obtainedMarks,
      passingPercentage,

      remarks: String(
        form.remarks || ""
      ).trim(),
    },
    "PUT"
  );
}

// ========================================
// COMPLETE TRAINING
// ========================================

export function completeInstructorTraining(
  sessionId,
  remarks
) {
  return trainingAction(
    sessionId,
    "complete",
    {
      instructorRemarks: String(
        remarks || ""
      ).trim(),
    }
  );
}