import {
  useMemo,
  useState,
} from "react";

import {
  motion as Motion,
  useReducedMotion,
} from "motion/react";

import {
  BookOpen,
  CalendarDays,
  GraduationCap,
  Monitor,
  Plus,
  RefreshCw,
  Search,
  UsersRound,
  Wrench,
} from "lucide-react";

import {
  getInstructors,
} from "../services/fleetManagementApi.js";

import {
  recordId,
  labelOf,
  dateTimeIST,
  dateInputIST,
  formatPaise,
  toPaise,
  toISO,
  getTrainingOptions,
  getSimulators,
  getSimulatorStats,
  getTrainingSessions,
  getTrainingStats,
  getActiveEnrollments,
  getTrainingMachinesAvailable,
  saveSimulator,
  simulatorAction,
  createTrainingSession,
  trainingAction,
} from "../services/trainingManagementApi.js";

import {
  ManagementPage,
  ManagementStat,
  ManagementBadge,
  ManagementDialog,
  useManagementData,
  LoadingState,
  ErrorState,
  EmptyState,
  SuccessMessage,
  primaryButton,
  secondaryButton,
  inputClass,
  cardClass,
} from "../components/ManagementUI.jsx";

// ========================================
// PAGE DATA
// ========================================

async function loadTrainingPage(signal) {
  const [
    options,
    simulators,
    simulatorStats,
    sessions,
    trainingStats,
    instructors,
    enrollments,
  ] = await Promise.all([
    getTrainingOptions(signal),
    getSimulators(signal),
    getSimulatorStats(signal),
    getTrainingSessions(signal),
    getTrainingStats(signal),
    getInstructors(signal),
    getActiveEnrollments(signal),
  ]);

  return {
    options,
    simulators,
    simulatorStats,
    sessions,
    trainingStats,
    instructors,
    enrollments,
  };
}

const SCORE_FIELDS = [
  "vehicleControlScore",
  "steeringScore",
  "brakingScore",
  "accelerationScore",
  "gearShiftingScore",
  "parkingScore",
  "trafficRulesScore",
  "hazardPerceptionScore",
];

function text(name, label, required = true) {
  return { name, label, required };
}

function select(name, label, options) {
  return {
    name,
    label,
    options,
    type: "select",
  };
}

function number(name, label, min, max) {
  return {
    name,
    label,
    type: "number",
    min,
    max,
    step: 1,
  };
}

function reason(name = "reason", label = "Reason") {
  return {
    name,
    label,
    type: "textarea",
    maxLength: 500,
  };
}

function instructorName(instructor) {
  return (
    instructor?.user?.name ||
    instructor?.name ||
    instructor?.employeeId ||
    "Unknown instructor"
  );
}

function enrollmentName(enrollment) {
  return (
    enrollment?.learner?.name ||
    enrollment?.learnerName ||
    recordId(enrollment?.learner)
  );
}

// ========================================
// SIMULATOR CARD
// ========================================

function SimulatorCard({
  machine,
  options,
  onAction,
}) {
  const reducedMotion = useReducedMotion();

  const id = recordId(machine);
  const retired = machine.status === "retired";

  function makeAction(
    title,
    endpoint,
    fields,
    defaults = {},
    method = "PATCH"
  ) {
    onAction({
      title,
      fields,
      defaults,
      submit: (form) =>
        simulatorAction(id, endpoint, form, method),
    });
  }

  return (
    <Motion.article
      whileHover={
        reducedMotion ? undefined : { y: -3 }
      }
      transition={{ duration: 0.18 }}
      className={cardClass}
    >
      <div className="flex items-start gap-4">
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#16181D] text-[#FFB800]">
          <Monitor size={27} />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="font-heading font-bold">
            {machine.name}
          </h3>

          <p className="mt-1 text-xs text-gray-500">
            {machine.simulatorCode}
          </p>

          <div className="mt-2">
            <ManagementBadge value={machine.status} />
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-gray-50 p-3">
          <p className="text-xs text-gray-500">Type</p>
          <p className="mt-1 text-sm font-semibold">
            {labelOf(machine.simulatorType)}
          </p>
        </div>

        <div className="rounded-xl bg-gray-50 p-3">
          <p className="text-xs text-gray-500">Duration</p>
          <p className="mt-1 text-sm font-semibold">
            {machine.defaultSessionDurationMinutes} min
          </p>
        </div>
      </div>

      <p className="mt-4 text-sm text-gray-600">
        {machine.location}
        {machine.roomNumber && ` · ${machine.roomNumber}`}
      </p>

      <p className="mt-2 text-xs text-gray-500">
        Next maintenance: {dateTimeIST(machine.nextMaintenanceDate)}
      </p>

      {!retired && (
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            className={secondaryButton}
            onClick={() =>
              makeAction(
                "Update simulator status",
                "status",
                [
                  select(
                    "status",
                    "Operational status",
                    ["available", "maintenance", "out_of_service"].filter(
                      (value) => value !== machine.status
                    )
                  ),
                  reason(),
                ]
              )
            }
          >
            Change status
          </button>

          <button
            className={secondaryButton}
            onClick={() =>
              onAction({
                title: "Edit simulator",

                defaults: {
                  name: machine.name,
                  simulatorType: machine.simulatorType,
                  manufacturer: machine.manufacturer || "",
                  modelName: machine.modelName || "",
                  location: machine.location,
                  roomNumber: machine.roomNumber || "",
                  supportedScenarios: machine.supportedScenarios || [],
                  defaultSessionDurationMinutes: machine.defaultSessionDurationMinutes,
                  bufferMinutes: machine.bufferMinutes,
                },

                fields: simulatorFields(options, true),

                submit: (form) => saveSimulator(form, id),
              })
            }
          >
            Edit
          </button>

          <button
            className={primaryButton}
            onClick={() =>
              onAction({
                title: "Schedule simulator maintenance",

                defaults: { type: "routine" },

                fields: [
                  select("type", "Maintenance type", [
                    "routine",
                    "repair",
                    "inspection",
                    "software_update",
                    "hardware_upgrade",
                  ]),
                  reason("description", "Description"),
                  {
                    name: "scheduledAt",
                    label: "Scheduled date (IST)",
                    type: "datetime-local",
                  },
                  text("technicianName", "Technician", false),
                ],

                submit: (form) =>
                  simulatorAction(
                    id,
                    "maintenance",
                    {
                      ...form,
                      scheduledAt: toISO(form.scheduledAt),
                    },
                    "POST"
                  ),
              })
            }
          >
            <Wrench size={16} />
            Maintenance
          </button>

          <button
            className={`${secondaryButton} text-[#E5484D]`}
            onClick={() =>
              makeAction(
                "Retire simulator",
                "retire",
                [reason()]
              )
            }
          >
            Retire
          </button>
        </div>
      )}

      <details className="mt-5 border-t border-gray-100 pt-4">
        <summary className="cursor-pointer text-sm font-semibold">
          Maintenance history
        </summary>

        <div className="mt-3 space-y-3">
          {machine.maintenanceHistory?.length ? (
            machine.maintenanceHistory.map((item) => {
              const endpoint =
                `maintenance/${recordId(item)}`;

              return (
                <div
                  key={recordId(item)}
                  className="rounded-xl bg-gray-50 p-3"
                >
                  <div className="flex justify-between gap-2">
                    <p className="text-sm font-semibold">
                      {labelOf(item.type)}
                    </p>

                    <ManagementBadge value={item.status} />
                  </div>

                  <p className="mt-2 text-xs text-gray-500">
                    {dateTimeIST(item.scheduledAt)}
                  </p>

                  <p className="mt-1 text-sm">
                    {item.description}
                  </p>

                  {item.status === "completed" && (
                    <p className="mt-2 text-sm font-semibold">
                      {formatPaise(item.costPaise)}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.status === "scheduled" && (
                      <button
                        className={secondaryButton}
                        onClick={() =>
                          makeAction(
                            "Start maintenance",
                            `${endpoint}/start`,
                            []
                          )
                        }
                      >
                        Start
                      </button>
                    )}

                    {item.status === "in_progress" && (
                      <button
                        className={secondaryButton}
                        onClick={() =>
                          onAction({
                            title: "Complete maintenance",

                            defaults: {
                              cost: "0",
                              operational: true,
                            },

                            fields: [
                              {
                                name: "cost",
                                label: "Maintenance cost (Rs)",
                                type: "number",
                                min: 0,
                                step: "0.01",
                              },
                              {
                                name: "nextMaintenanceDate",
                                label: "Next maintenance date",
                                type: "date",
                                required: false,
                              },
                              {
                                name: "operational",
                                label: "Simulator is operational",
                                type: "checkbox",
                              },
                            ],

                            submit: (form) =>
                              simulatorAction(
                                id,
                                `${endpoint}/complete`,
                                {
                                  costPaise: toPaise(form.cost, true),
                                  nextMaintenanceDate:
                                    form.nextMaintenanceDate || null,
                                  operational: Boolean(form.operational),
                                }
                              ),
                          })
                        }
                      >
                        Complete
                      </button>
                    )}

                    {["scheduled", "in_progress"].includes(item.status) && (
                      <button
                        className={secondaryButton}
                        onClick={() =>
                          makeAction(
                            "Cancel maintenance",
                            `${endpoint}/cancel`,
                            [reason()]
                          )
                        }
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <p className="text-sm text-gray-500">
              No maintenance records.
            </p>
          )}
        </div>
      </details>
    </Motion.article>
  );
}

// ========================================
// SIMULATOR FORM
// ========================================

function simulatorFields(options, editing = false) {
  return [
    text("name", "Simulator name"),

    ...(!editing
      ? [text("simulatorCode", "Simulator code")]
      : []),

    select("simulatorType", "Simulator type", options.simulatorTypes),

    text("manufacturer", "Manufacturer", false),
    text("modelName", "Model name", false),
    text("location", "Training centre"),
    text("roomNumber", "Room number", false),

    number(
      "defaultSessionDurationMinutes",
      "Session duration (minutes)",
      15,
      180
    ),

    number("bufferMinutes", "Buffer minutes", 0, 60),

    {
      name: "supportedScenarios",
      label: "Supported scenarios",
      type: "multi",
      options: options.simulatorScenarios,
    },
  ];
}

// ========================================
// SESSION CARD
// ========================================

function SessionCard({
  session,
  data,
  onAction,
}) {
  const reducedMotion = useReducedMotion();

  const id = recordId(session);

  const scheduled = session.status === "scheduled";
  const inProgress = session.status === "in_progress";

  const participants = session.participants || [];

  const booked = participants.filter(
    (item) => item.bookingStatus === "booked"
  );

  const capacity = session.capacity || 1;

  const progress = Math.min(
    100,
    (booked.length / capacity) * 100
  );

  const instructor = data.instructors.find(
    (item) => recordId(item) === recordId(session.instructor)
  );

  function makeAction(
    title,
    endpoint,
    fields,
    defaults = {},
    method = "PATCH"
  ) {
    onAction({
      title,
      fields,
      defaults,
      submit: (form) =>
        trainingAction(id, endpoint, form, method),
    });
  }

  function getLearnerName(participant) {
    const enrollment = data.enrollments.find(
      (item) =>
        recordId(item) === recordId(participant.enrollment)
    );

    return enrollment
      ? enrollmentName(enrollment)
      : participant.learner?.name ||
          recordId(participant.learner);
  }

  function openAssessment(participant) {
    const learnerId = recordId(participant.learner);

    const isTheory = session.sessionType === "theory";

    const existing = isTheory
      ? participant.theoryAssessment
      : participant.simulatorAssessment;

    if (isTheory) {
      onAction({
        title: "Record theory assessment",

        defaults: {
          totalMarks: existing?.totalMarks ?? 100,
          obtainedMarks: existing?.obtainedMarks ?? "",
          passingPercentage: existing?.passingPercentage ?? 60,
          remarks: existing?.remarks || "",
        },

        fields: [
          number("totalMarks", "Total marks", 1, 10000),
          number("obtainedMarks", "Obtained marks", 0, 10000),
          number("passingPercentage", "Passing percentage", 1, 100),
          text("remarks", "Remarks", false),
        ],

        submit: (form) => {
          if (
            Number(form.obtainedMarks) >
            Number(form.totalMarks)
          ) {
            throw new Error(
              "Obtained marks cannot exceed total marks."
            );
          }

          return trainingAction(
            id,
            `assessments/${learnerId}/theory`,
            {
              totalMarks: Number(form.totalMarks),
              obtainedMarks: Number(form.obtainedMarks),
              passingPercentage: Number(form.passingPercentage),
              remarks: form.remarks || "",
            },
            "PUT"
          );
        },
      });

      return;
    }

    onAction({
      title: "Record simulator assessment",

      defaults: {
        ...Object.fromEntries(
          SCORE_FIELDS.map((key) => [
            key,
            existing?.[key] ?? "",
          ])
        ),

        result: existing?.result || "needs_practice",
        remarks: existing?.remarks || "",
      },

      fields: [
        ...SCORE_FIELDS.map((key) => ({
          ...number(
            key,
            labelOf(key.replace(/([A-Z])/g, " $1")),
            0,
            100
          ),
          required: false,
        })),

        select("result", "Assessment result", [
          "passed",
          "failed",
          "needs_practice",
        ]),

        text("remarks", "Remarks", false),
      ],

      submit: (form) => {
        const scores = {};

        SCORE_FIELDS.forEach((key) => {
          if (
            form[key] !== "" &&
            form[key] !== undefined
          ) {
            scores[key] = Number(form[key]);
          }
        });

        if (!Object.keys(scores).length) {
          throw new Error("Enter at least one skill score.");
        }

        return trainingAction(
          id,
          `assessments/${learnerId}/simulator`,
          {
            ...scores,
            result: form.result,
            remarks: form.remarks || "",
          },
          "PUT"
        );
      },
    });
  }

  return (
    <Motion.article
      whileHover={
        reducedMotion ? undefined : { y: -2 }
      }
      transition={{ duration: 0.18 }}
      className={cardClass}
    >
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-[#16181D] p-3 text-[#FFB800]">
          {session.sessionType === "simulator" ? (
            <Monitor size={23} />
          ) : (
            <BookOpen size={23} />
          )}
        </div>

        <div className="flex-1">
          <h3 className="font-heading font-bold">
            {session.title}
          </h3>

          <p className="mt-1 text-xs text-gray-500">
            {labelOf(session.sessionType)} · {labelOf(session.sessionMode)}
          </p>
        </div>

        <ManagementBadge value={session.status} />
      </div>

      <div className="mt-5 space-y-2 text-sm text-gray-600">
        <p>{dateTimeIST(session.startTime)}</p>
        <p>Ends: {dateTimeIST(session.endTime)}</p>
        <p>Instructor: {instructorName(instructor)}</p>
        <p>{session.location}</p>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex justify-between text-xs">
          <span className="text-gray-500">Booked seats</span>
          <strong>{booked.length} / {capacity}</strong>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-gray-100">
          <Motion.div
            initial={false}
            animate={{ width: `${progress}%` }}
            transition={{
              duration: reducedMotion ? 0 : 0.25,
            }}
            className="h-full rounded-full bg-[#FFB800]"
          />
        </div>
      </div>

      {scheduled && (
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            className={primaryButton}
            disabled={booked.length >= capacity}
            onClick={() =>
              makeAction(
                "Book learner",
                "bookings",
                [
                  select(
                    "enrollmentId",
                    "Active enrollment",
                    data.enrollments
                      .filter(
                        (enrollment) =>
                          !booked.some(
                            (participant) =>
                              recordId(participant.learner) ===
                              recordId(enrollment.learner)
                          )
                      )
                      .map((enrollment) => ({
                        value: recordId(enrollment),
                        label: `${enrollmentName(enrollment)} — ${enrollment.courseSnapshot?.name || "Enrollment"}${
                          session.sessionType === "simulator"
                            ? ` · Credits: ${enrollment.simulatorCredits?.available ?? "Unknown"}`
                            : ""
                        }`,
                      }))
                  ),
                ],
                {},
                "POST"
              )
            }
          >
            Book learner
          </button>

          <button
            className={secondaryButton}
            disabled={!booked.length}
            onClick={() =>
              makeAction("Start training session", "start", [])
            }
          >
            Start
          </button>

          <button
            className={secondaryButton}
            onClick={() =>
              onAction({
                title: "Reschedule training",

                defaults: {
                  startTime: dateInputIST(session.startTime),
                  endTime: dateInputIST(session.endTime),
                },

                fields: [
                  {
                    name: "startTime",
                    label: "New start (IST)",
                    type: "datetime-local",
                    step: 300,
                  },
                  {
                    name: "endTime",
                    label: "New end (IST)",
                    type: "datetime-local",
                    step: 300,
                  },
                  reason(),
                ],

                submit: (form) =>
                  trainingAction(id, "reschedule", {
                    startTime: toISO(form.startTime),
                    endTime: toISO(form.endTime),
                    reason: form.reason,
                  }),
              })
            }
          >
            Reschedule
          </button>

          <button
            className={`${secondaryButton} text-[#E5484D]`}
            onClick={() =>
              makeAction(
                "Cancel training session",
                "cancel",
                [reason()]
              )
            }
          >
            Cancel session
          </button>
        </div>
      )}

      {inProgress && (
        <button
          className={`${primaryButton} mt-5`}
          disabled={booked.some(
            (item) => item.attendanceStatus === "pending"
          )}
          onClick={() =>
            makeAction(
              "Complete training session",
              "complete",
              [text("instructorRemarks", "Instructor remarks", false)]
            )
          }
        >
          Complete session
        </button>
      )}

      <details className="mt-5 border-t border-gray-100 pt-4">
        <summary className="cursor-pointer text-sm font-semibold">
          Learners and assessments
        </summary>

        <div className="mt-4 space-y-3">
          {participants.length ? (
            participants.map((participant) => {
              const learnerId = recordId(participant.learner);

              const assessment =
                session.sessionType === "theory"
                  ? participant.theoryAssessment
                  : participant.simulatorAssessment;

              return (
                <div
                  key={
                    recordId(participant._id) ||
                    `${learnerId}-${participant.bookedAt}`
                  }
                  className="rounded-xl bg-gray-50 p-3"
                >
                  <p className="break-words text-sm font-semibold">
                    {getLearnerName(participant)}
                  </p>

                  <div className="mt-2 flex flex-wrap gap-2">
                    <ManagementBadge value={participant.bookingStatus} />
                    <ManagementBadge value={participant.attendanceStatus} />

                    {session.sessionType === "simulator" && (
                      <ManagementBadge value={participant.creditStatus} />
                    )}
                  </div>

                  {assessment && (
                    <div className="mt-3">
                      <p className="text-sm font-medium">
                        Score: {
                          session.sessionType === "theory"
                            ? `${assessment.percentage ?? "—"}%`
                            : `${assessment.overallScore ?? "—"}/100`
                        }
                      </p>

                      <ManagementBadge value={assessment.result} />
                    </div>
                  )}

                  {participant.bookingStatus === "booked" && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {scheduled && (
                        <button
                          className={secondaryButton}
                          onClick={() =>
                            onAction({
                              title: "Cancel learner booking",
                              fields: [reason()],

                              submit: (form) =>
                                trainingAction(
                                  id,
                                  "bookings/cancel",
                                  {
                                    learnerId,
                                    reason: form.reason,
                                  }
                                ),
                            })
                          }
                        >
                          Cancel booking
                        </button>
                      )}

                      {inProgress && (
                        <button
                          className={secondaryButton}
                          onClick={() =>
                            makeAction(
                              "Mark learner attendance",
                              `attendance/${learnerId}`,
                              [
                                select(
                                  "attendanceStatus",
                                  "Attendance",
                                  ["present", "late", "absent"]
                                ),
                                text("remarks", "Remarks", false),
                              ],
                              {
                                attendanceStatus:
                                  participant.attendanceStatus === "pending"
                                    ? "present"
                                    : participant.attendanceStatus,
                              }
                            )
                          }
                        >
                          Attendance
                        </button>
                      )}

                      {["in_progress", "completed"].includes(session.status) &&
                        ["present", "late"].includes(participant.attendanceStatus) && (
                          <button
                            className={secondaryButton}
                            onClick={() => openAssessment(participant)}
                          >
                            Assess learner
                          </button>
                        )}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <p className="text-sm text-gray-500">
              No learners booked.
            </p>
          )}
        </div>
      </details>
    </Motion.article>
  );
}

// ========================================
// MAIN TRAINING MANAGEMENT PAGE
// ========================================

export default function TrainingManagement() {
  const [tab, setTab] = useState("simulators");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [revision, setRevision] = useState(0);
  const [action, setAction] = useState(null);
  const [message, setMessage] = useState("");

  const resource = useManagementData(
    loadTrainingPage,
    revision
  );

  const data = resource.data;

  function refresh() {
    setRevision((value) => value + 1);
  }

  const records = useMemo(() => {
    if (!data) return [];

    let items =
      tab === "simulators"
        ? data.simulators
        : data.sessions.filter(
            (item) =>
              tab === "all_sessions" ||
              item.sessionType === tab
          );

    const keyword = search.toLowerCase().trim();

    return items.filter((item) => {
      return (
        [
          item.name,
          item.title,
          item.simulatorCode,
          item.location,
        ]
          .join(" ")
          .toLowerCase()
          .includes(keyword) &&
        (!status || item.status === status)
      );
    });
  }, [data, tab, search, status]);

  function openSimulator() {
    setAction({
      title: "Register new simulator",

      defaults: {
        simulatorType: "car",
        defaultSessionDurationMinutes: 30,
        bufferMinutes: 5,
        supportedScenarios: [],
      },

      fields: simulatorFields(data.options),

      submit: (form) => saveSimulator(form),

      success: "Simulator registered successfully.",
    });
  }

  function openSession() {
    setAction({
      title: "Schedule training session",

      defaults: {
        sessionType: tab === "theory" ? "theory" : "simulator",
        sessionMode: "individual",
        vehicleType: "car",
        capacity: 1,
        allowLearnerBooking: true,
        simulatorScenarios: [],
        theoryTopics: [],
      },

      fields: (form) => {
        const simulator = data.simulators.find(
          (item) =>
            recordId(item) === form.simulator
        );

        const vehicleTypes =
          form.vehicleType === "both"
            ? ["car", "scooter"]
            : [form.vehicleType];

        const instructors = data.instructors.filter(
          (item) =>
            item.status === "active" &&
            vehicleTypes.every(
              (type) => item.vehicleTypes?.includes(type)
            ) &&
            (
              form.sessionType !== "simulator" ||
              item.canTeachSimulator
            )
        );

        return [
          text("title", "Session title"),

          select(
            "sessionType",
            "Session type",
            data.options.sessionTypes
          ),

          select(
            "sessionMode",
            "Session mode",
            data.options.sessionModes
          ),

          select(
            "vehicleType",
            "Vehicle type",
            ["car", "scooter", "both"]
          ),

          select(
            "instructor",
            "Instructor",
            instructors.map((item) => ({
              value: recordId(item),
              label: instructorName(item),
            }))
          ),

          {
            name: "startTime",
            label: "Start time (IST)",
            type: "datetime-local",
            step: 300,
          },

          {
            name: "endTime",
            label: "End time (IST)",
            type: "datetime-local",
            step: 300,
          },

          ...(form.sessionMode === "group"
            ? [number("capacity", "Group capacity", 2, 100)]
            : []),

          ...(form.sessionType === "simulator"
            ? [
                select(
                  "simulator",
                  "Simulator",
                  data.simulators
                    .filter(
                      (item) =>
                        item.status === "available" &&
                        (
                          item.simulatorType === "multi_vehicle" ||
                          item.simulatorType === form.vehicleType
                        )
                    )
                    .map((item) => ({
                      value: recordId(item),
                      label: `${item.name} — ${item.simulatorCode}`,
                    }))
                ),
                {
                  name: "simulatorScenarios",
                  label: "Simulator scenarios",
                  type: "multi",
                  options: simulator?.supportedScenarios || [],
                },
              ]
            : [
                text("location", "Training centre"),
                text("roomNumber", "Classroom number"),
                {
                  name: "theoryTopics",
                  label: "Theory topics",
                  type: "multi",
                  options: data.options.theoryTopics,
                },
              ]),

          {
            name: "allowLearnerBooking",
            label: "Allow learner self-booking",
            type: "checkbox",
          },
        ];
      },

      preview: async (form) => {
        if (form.sessionType !== "simulator") {
          return {
            theory: true,
          };
        }

        return {
          machines: await getTrainingMachinesAvailable(form),
        };
      },

      renderPreview: (result) => (
        <div className="rounded-xl bg-gray-50 p-4 text-sm">
          {result.theory ? (
            <p>
              Classroom and instructor conflicts are checked when the session is submitted.
            </p>
          ) : (
            <>
              <p className="font-semibold">
                Available machines for selected time
              </p>

              {result.machines.length ? (
                result.machines.map((machine) => (
                  <p
                    key={recordId(machine)}
                    className="mt-2 text-[#1FA971]"
                  >
                    {machine.name}
                  </p>
                ))
              ) : (
                <p className="mt-2 text-[#E5484D]">
                  No simulators available for this slot.
                </p>
              )}
            </>
          )}
        </div>
      ),

      submit: createTrainingSession,

      success: "Training session scheduled successfully.",
    });
  }

  return (
    <ManagementPage>
      <header className="flex flex-wrap justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#16181D] md:text-3xl">
            Training Management
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Manage driving simulators, theory classes and learner assessments.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={refresh}
            className={secondaryButton}
            aria-label="Refresh training data"
          >
            <RefreshCw size={18} />
          </button>

          <button
            onClick={openSimulator}
            disabled={!data}
            className={secondaryButton}
          >
            <Plus size={18} />
            Add simulator
          </button>

          <button
            onClick={openSession}
            disabled={!data}
            className={primaryButton}
          >
            <Plus size={18} />
            Schedule session
          </button>
        </div>
      </header>

      <SuccessMessage message={message} />

      {resource.loading ? (
        <LoadingState />
      ) : resource.error ? (
        <ErrorState
          message={resource.error}
          onRetry={refresh}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <ManagementStat
              title="Available simulators"
              value={data.simulatorStats.availableCount}
              icon={Monitor}
              tone="success"
            />

            <ManagementStat
              title="Scheduled sessions"
              value={data.trainingStats.scheduledSessions}
              icon={CalendarDays}
              tone="accent"
            />

            <ManagementStat
              title="Completed training"
              value={data.trainingStats.completedSessions}
              icon={GraduationCap}
              tone="success"
            />

            <ManagementStat
              title="Attendance"
              value={`${data.trainingStats.attendancePercentage}%`}
              icon={UsersRound}
            />
          </div>

          <nav
            aria-label="Training categories"
            className="flex flex-wrap gap-2 rounded-2xl border border-gray-200 bg-white p-2"
          >
            {[
              ["simulators", "Simulator machines"],
              ["simulator", "Simulator sessions"],
              ["theory", "Theory classes"],
              ["all_sessions", "All sessions"],
            ].map(([value, label]) => (
              <button
                key={value}
                onClick={() => {
                  setTab(value);
                  setStatus("");
                }}
                className={`relative isolate rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
                  tab === value
                    ? "text-white"
                    : "text-gray-500 hover:bg-gray-50"
                }`}
              >
                {tab === value && (
                  <Motion.span
                    layoutId="training-active-tab"
                    className="absolute inset-0 -z-10 rounded-xl bg-[#16181D]"
                    transition={{ duration: 0.18 }}
                  />
                )}

                {label}
              </button>
            ))}
          </nav>

          <section className={`${cardClass} flex flex-wrap gap-3`}>
            <div className="relative min-w-56 flex-1">
              <Search
                size={18}
                className="absolute left-3 top-3.5 text-gray-400"
              />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className={`${inputClass} pl-10`}
                placeholder="Search training records..."
              />
            </div>

            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className={`${inputClass} !w-auto`}
            >
              <option value="">All statuses</option>

              {(tab === "simulators"
                ? data.options.simulatorStatuses
                : data.options.sessionStatuses
              ).map((value) => (
                <option key={value} value={value}>
                  {labelOf(value)}
                </option>
              ))}
            </select>
          </section>

          {records.length ? (
            <div className="grid items-start gap-5 lg:grid-cols-2 2xl:grid-cols-3">
              {records.map((record) =>
                tab === "simulators" ? (
                  <SimulatorCard
                    key={recordId(record)}
                    machine={record}
                    options={data.options}
                    onAction={setAction}
                  />
                ) : (
                  <SessionCard
                    key={recordId(record)}
                    session={record}
                    data={data}
                    onAction={setAction}
                  />
                )
              )}
            </div>
          ) : (
            <EmptyState title="No matching training records." />
          )}
        </>
      )}

      {action && (
        <ManagementDialog
          action={action}
          onClose={() => setAction(null)}
          onSuccess={(success) => {
            setMessage(success);
            setAction(null);
            refresh();
          }}
        />
      )}
    </ManagementPage>
  );
}