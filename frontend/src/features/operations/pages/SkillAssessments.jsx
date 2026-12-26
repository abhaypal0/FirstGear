import {
  useCallback,
  useState,
} from "react";

import {
  ClipboardCheck,
  ClipboardList,
  CarFront,
  CalendarDays,
  ShieldAlert,
  Save,
  X,
  Edit3,
  CheckCircle2,
} from "lucide-react";

import {
  motion,
  useReducedMotion,
} from "motion/react";

import {
  PortalCard,
  PortalStat,
  PortalBadge,
  PortalMessage,
  PortalLoading,
  PortalEmpty,
  PortalField,
  inputClass,
  primaryButton,
  secondaryButton,
} from "../../portals/components/PortalUI.jsx";

import {
  OperationsPage,
  AnimatedRecord,
  OperationsPagination,
  useOperationsResource,
} from "../components/OperationsUI.jsx";

import {
  getPendingAssessments,
  getAssessments,
  getSkillOptions,
  createAssessment,
  updateAssessment,
  recordId,
  displayLabel,
  formatDateTime,
} from "../services/operationsApi.js";

// ========================================
// FORM HELPERS
// ========================================

function textToList(value) {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function getInitialRatings(record) {
  return Object.fromEntries(
    (record.skills || []).map((skill) => [
      skill.skill,
      {
        rating: skill.rating,
        remarks: skill.remarks || "",
      },
    ])
  );
}

const readyRecommendations = [
  "ready_for_mock_test",
  "ready_for_driving_test",
];

// ========================================
// ASSESSMENT EDITOR
// ========================================

function AssessmentEditor({
  record,
  editing,
  onCancel,
  onSaved,
}) {
  const reducedMotion = useReducedMotion();

  const vehicleType = record.vehicleType;

  const transmission = editing
    ? record.transmission
    : record.vehicle?.transmission;

  const [ratings, setRatings] = useState(
    () => getInitialRatings(record)
  );

  const [form, setForm] = useState({
    feedback: record.feedback || "",

    strengths:
      (record.strengths || []).join("\n"),

    improvementAreas:
      (record.improvementAreas || []).join("\n"),

    nextLessonFocus:
      record.nextLessonFocus || "",

    readinessRecommendation:
      record.readinessRecommendation ||
      "not_ready",

    safetyConcern:
      Boolean(record.safetyConcern),

    safetyConcernDetails:
      record.safetyConcernDetails || "",

    reason: "",
  });

  const [saving, setSaving] = useState(false);

  const [submitError, setSubmitError] =
    useState("");

  const loader = useCallback(
    (signal) => {
      if (!vehicleType || !transmission) {
        throw new Error(
          "Vehicle type or transmission is missing from this lesson."
        );
      }

      return getSkillOptions(
        vehicleType,
        transmission,
        signal
      );
    },
    [vehicleType, transmission]
  );

  const {
    data,
    loading,
    error,
    refresh,
  } = useOperationsResource(loader);

  const skills = data?.skills || [];

  const ratingScale = data?.ratingScale || {};

  const readinessOptions =
    data?.readinessOptions || [];

  function setField(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function setRating(skill, rating) {
    setRatings((previous) => ({
      ...previous,
      [skill]: {
        rating,
        remarks:
          previous[skill]?.remarks || "",
      },
    }));
  }

  function setRemarks(skill, remarks) {
    setRatings((previous) => ({
      ...previous,
      [skill]: {
        ...previous[skill],
        remarks,
      },
    }));
  }

  function toggleSafetyConcern(checked) {
    setForm((previous) => ({
      ...previous,

      safetyConcern: checked,

      readinessRecommendation:
        checked &&
        readyRecommendations.includes(
          previous.readinessRecommendation
        )
          ? "needs_practice"
          : previous.readinessRecommendation,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving || loading || error) return;

    setSubmitError("");

    const assessedSkills = skills
      .filter(
        (skill) => ratings[skill]?.rating
      )
      .map((skill) => ({
        skill,

        rating: Number(
          ratings[skill].rating
        ),

        remarks:
          ratings[skill].remarks.trim(),
      }));

    if (!assessedSkills.length) {
      setSubmitError(
        "Assess at least one driving skill."
      );

      return;
    }

    if (!form.feedback.trim()) {
      setSubmitError(
        "Instructor feedback is required."
      );

      return;
    }

    const strengths = textToList(
      form.strengths
    );

    const improvementAreas = textToList(
      form.improvementAreas
    );

    if (
      strengths.length > 20 ||
      improvementAreas.length > 20 ||
      [...strengths, ...improvementAreas].some(
        (item) => item.length > 300
      )
    ) {
      setSubmitError(
        "Use no more than 20 strengths or improvement areas, with up to 300 characters per item."
      );

      return;
    }

    if (
      form.safetyConcern &&
      !form.safetyConcernDetails.trim()
    ) {
      setSubmitError(
        "Describe the identified safety concern."
      );

      return;
    }

    if (
      form.safetyConcern &&
      readyRecommendations.includes(
        form.readinessRecommendation
      )
    ) {
      setSubmitError(
        "A learner with a safety concern cannot be recommended for a driving test."
      );

      return;
    }

    if (editing && !form.reason.trim()) {
      setSubmitError(
        "Enter a reason for updating this assessment."
      );

      return;
    }

    const payload = {
      skills: assessedSkills,

      feedback: form.feedback.trim(),

      strengths,

      improvementAreas,

      nextLessonFocus:
        form.nextLessonFocus.trim(),

      readinessRecommendation:
        form.readinessRecommendation,

      safetyConcern:
        form.safetyConcern,

      safetyConcernDetails:
        form.safetyConcern
          ? form.safetyConcernDetails.trim()
          : "",
    };

    setSaving(true);

    try {
      if (editing) {
        await updateAssessment(
          recordId(record),
          {
            ...payload,

            reason:
              form.reason.trim(),
          }
        );
      } else {
        await createAssessment({
          ...payload,

          lessonId:
            recordId(record),
        });
      }

      onSaved(
        editing
          ? "Assessment updated successfully."
          : "Driving skill assessment saved successfully."
      );
    } catch (error) {
      setSubmitError(
        error.message ||
          "Unable to save assessment."
      );
    } finally {
      setSaving(false);
    }
  }

  const ratedCount = skills.filter(
    (skill) => ratings[skill]?.rating
  ).length;

  return (
    <PortalCard
      title={
        editing
          ? "Edit skill assessment"
          : "Complete skill assessment"
      }
      description={`${record.learner?.name || "Learner"} · ${displayLabel(vehicleType)} · ${displayLabel(transmission)}`}
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#6B7280]">
          {formatDateTime(
            record.lessonDate ||
              record.startTime
          )}
        </p>

        <button
          type="button"
          disabled={saving}
          onClick={onCancel}
          className={secondaryButton}
        >
          <X size={17} />

          Close assessment
        </button>
      </div>

      {loading ? (
        <PortalLoading />
      ) : error ? (
        <div className="space-y-3">
          <PortalMessage message={error} />

          <button
            type="button"
            onClick={refresh}
            className={secondaryButton}
          >
            Retry
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-6"
        >
          <fieldset
            disabled={saving}
            className="space-y-6 disabled:opacity-70"
          >
            <div className="rounded-xl bg-[#F6F7F9] p-4">
              <div className="mb-3 flex justify-between gap-3 text-sm">
                <span className="font-medium">
                  Skills assessed
                </span>

                <span className="font-semibold">
                  {ratedCount} / {skills.length}
                </span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-[#E5E7EB]">
                <motion.div
                  initial={false}
                  animate={{
                    width: `${
                      skills.length
                        ? (
                            ratedCount /
                            skills.length
                          ) * 100
                        : 0
                    }%`,
                  }}
                  transition={{
                    duration:
                      reducedMotion ? 0 : 0.2,
                  }}
                  className="h-full rounded-full bg-[#FFB800]"
                />
              </div>
            </div>

            {!skills.length && (
              <PortalEmpty message="No applicable skills were returned for this vehicle." />
            )}

            <div className="grid gap-4 lg:grid-cols-2">
              {skills.map((skill) => (
                <AnimatedRecord
                  key={skill}
                  className="rounded-2xl border border-[#E5E7EB] bg-white p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">
                      {displayLabel(skill)}
                    </h3>

                    <span className="text-xs font-medium text-[#6B7280]">
                      {ratings[skill]?.rating
                        ? `${ratings[skill].rating}/5`
                        : "Not assessed"}
                    </span>
                  </div>

                  <div
                    role="group"
                    aria-label={`Rating for ${displayLabel(skill)}`}
                    className="mt-4 grid grid-cols-5 gap-2"
                  >
                    {Object.entries(
                      ratingScale
                    ).map(([rating, label]) => (
                      <motion.button
                        key={rating}
                        type="button"
                        title={label}
                        aria-label={`${rating}: ${label}`}
                        aria-pressed={
                          Number(
                            ratings[skill]?.rating
                          ) === Number(rating)
                        }
                        whileTap={
                          reducedMotion
                            ? undefined
                            : { scale: 0.94 }
                        }
                        transition={{
                          duration: 0.15,
                        }}
                        onClick={() =>
                          setRating(
                            skill,
                            Number(
                              ratings[skill]?.rating
                            ) === Number(rating)
                              ? null
                              : Number(rating)
                          )
                        }
                        className={`grid h-11 place-items-center rounded-xl text-sm font-semibold transition ${
                          Number(
                            ratings[skill]?.rating
                          ) === Number(rating)
                            ? "bg-[#FFB800] text-[#16181D]"
                            : "bg-[#F3F4F6] text-[#6B7280] hover:bg-[#E5E7EB]"
                        }`}
                      >
                        {rating}
                      </motion.button>
                    ))}
                  </div>

                  <p className="mt-2 text-xs text-[#6B7280]">
                    {ratingScale[
                      ratings[skill]?.rating
                    ] ||
                      "Select a rating or leave unassessed"}
                  </p>

                  <input
                    type="text"
                    aria-label={`${displayLabel(skill)} remarks`}
                    maxLength={300}
                    placeholder="Optional remarks"
                    value={
                      ratings[skill]?.remarks ||
                      ""
                    }
                    disabled={
                      !ratings[skill]?.rating
                    }
                    onChange={(event) =>
                      setRemarks(
                        skill,
                        event.target.value
                      )
                    }
                    className={`mt-3 ${inputClass}`}
                  />
                </AnimatedRecord>
              ))}
            </div>

            <PortalField label="Instructor feedback *">
              <textarea
                required
                rows={4}
                maxLength={1500}
                value={form.feedback}
                onChange={(event) =>
                  setField(
                    "feedback",
                    event.target.value
                  )
                }
                className={inputClass}
                placeholder="Describe the learner's performance during this lesson."
              />
            </PortalField>

            <div className="grid gap-4 sm:grid-cols-2">
              <PortalField label="Strengths — one per line">
                <textarea
                  rows={4}
                  value={form.strengths}
                  onChange={(event) =>
                    setField(
                      "strengths",
                      event.target.value
                    )
                  }
                  className={inputClass}
                  placeholder="Skills demonstrated confidently"
                />
              </PortalField>

              <PortalField label="Improvement areas — one per line">
                <textarea
                  rows={4}
                  value={form.improvementAreas}
                  onChange={(event) =>
                    setField(
                      "improvementAreas",
                      event.target.value
                    )
                  }
                  className={inputClass}
                  placeholder="Skills requiring more practice"
                />
              </PortalField>
            </div>

            <PortalField label="Next lesson focus">
              <textarea
                rows={3}
                maxLength={1000}
                value={form.nextLessonFocus}
                onChange={(event) =>
                  setField(
                    "nextLessonFocus",
                    event.target.value
                  )
                }
                className={inputClass}
                placeholder="What should the learner practise next?"
              />
            </PortalField>

            <PortalField label="Readiness recommendation">
              <select
                required
                value={
                  form.readinessRecommendation
                }
                onChange={(event) =>
                  setField(
                    "readinessRecommendation",
                    event.target.value
                  )
                }
                className={inputClass}
              >
                {readinessOptions.map(
                  (option) => (
                    <option
                      key={option}
                      value={option}
                      disabled={
                        form.safetyConcern &&
                        readyRecommendations.includes(
                          option
                        )
                      }
                    >
                      {displayLabel(option)}
                    </option>
                  )
                )}
              </select>
            </PortalField>

            <div className="rounded-2xl border border-[#E5484D]/20 bg-[#E5484D]/5 p-4">
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={form.safetyConcern}
                  onChange={(event) =>
                    toggleSafetyConcern(
                      event.target.checked
                    )
                  }
                  className="h-4 w-4 accent-[#E5484D]"
                />

                <ShieldAlert
                  size={19}
                  className="text-[#E5484D]"
                />

                <span className="text-sm font-semibold">
                  Report a safety concern
                </span>
              </label>

              {form.safetyConcern && (
                <textarea
                  required
                  rows={3}
                  maxLength={1000}
                  value={
                    form.safetyConcernDetails
                  }
                  onChange={(event) =>
                    setField(
                      "safetyConcernDetails",
                      event.target.value
                    )
                  }
                  placeholder="Explain the safety concern."
                  className={`mt-4 ${inputClass}`}
                />
              )}
            </div>

            {editing && (
              <PortalField label="Reason for updating assessment *">
                <textarea
                  required
                  rows={3}
                  maxLength={500}
                  value={form.reason}
                  onChange={(event) =>
                    setField(
                      "reason",
                      event.target.value
                    )
                  }
                  className={inputClass}
                />
              </PortalField>
            )}
          </fieldset>

          <PortalMessage message={submitError} />

          <div className="flex flex-wrap justify-end gap-3 border-t border-[#E5E7EB] pt-5">
            <button
              type="button"
              disabled={saving}
              onClick={onCancel}
              className={secondaryButton}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                saving ||
                !ratedCount ||
                !readinessOptions.length
              }
              className={primaryButton}
            >
              <Save size={18} />

              {saving
                ? "Saving..."
                : editing
                  ? "Update Assessment"
                  : "Save Assessment"}
            </button>
          </div>
        </form>
      )}
    </PortalCard>
  );
}

// ========================================
// ASSESSMENT LIST CARD
// ========================================

function AssessmentRecord({
  record,
  completed,
  onSelect,
}) {
  return (
    <AnimatedRecord className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#F3F4F6]">
            {completed ? (
              <CheckCircle2
                size={22}
                className="text-[#1FA971]"
              />
            ) : (
              <ClipboardList size={22} />
            )}
          </div>

          <div className="min-w-0">
            <h3 className="truncate font-heading font-semibold">
              {record.learner?.name ||
                "Learner"}
            </h3>

            <p className="mt-1 text-xs text-[#6B7280]">
              {record.instructor?.user?.name ||
                record.instructor?.employeeId ||
                "Instructor"}
            </p>
          </div>
        </div>

        <PortalBadge
          status={
            completed
              ? "completed"
              : "pending"
          }
        />
      </div>

      <div className="my-5 space-y-3 text-sm text-[#6B7280]">
        <div className="flex items-center gap-2">
          <CalendarDays size={16} />

          {formatDateTime(
            record.lessonDate ||
              record.startTime
          )}
        </div>

        <div className="flex items-center gap-2">
          <CarFront size={16} />

          {displayLabel(record.vehicleType)}

          {record.vehicle?.registrationNumber
            ? ` · ${record.vehicle.registrationNumber}`
            : ""}
        </div>
      </div>

      {completed && (
        <div className="mb-5 space-y-3">
          <div className="rounded-xl bg-[#F6F7F9] p-4">
            <p className="text-xs text-[#6B7280]">
              Overall performance score
            </p>

            <p className="mt-2 font-heading text-3xl font-bold">
              {record.overallScore ?? "—"}

              {record.overallScore != null && (
                <span className="text-base text-[#6B7280]">
                  /100
                </span>
              )}
            </p>

            <p className="mt-1 text-sm text-[#6B7280]">
              {displayLabel(
                record.performanceLevel
              )}
            </p>
          </div>

          <p className="text-sm font-medium">
            {displayLabel(
              record.readinessRecommendation
            )}
          </p>

          {record.safetyConcern && (
            <PortalMessage message="Safety concern reported" />
          )}
        </div>
      )}

      <button
        type="button"
        onClick={onSelect}
        className={`w-full ${
          completed
            ? secondaryButton
            : primaryButton
        }`}
      >
        {completed ? (
          <Edit3 size={17} />
        ) : (
          <ClipboardCheck size={17} />
        )}

        {completed
          ? "View / Edit Assessment"
          : "Assess Skills"}
      </button>
    </AnimatedRecord>
  );
}

// ========================================
// MAIN PAGE
// ========================================

export default function SkillAssessments() {
  const [tab, setTab] = useState("pending");

  const [page, setPage] = useState(1);

  const [editor, setEditor] = useState(null);

  const [message, setMessage] = useState("");

  const loader = useCallback(
    (signal) =>
      tab === "pending"
        ? getPendingAssessments(
            page,
            signal
          )
        : getAssessments(
            page,
            signal
          ),
    [tab, page]
  );

  const {
    data,
    loading,
    error,
    refresh,
  } = useOperationsResource(loader);

  const completed = tab === "completed";

  const records = completed
    ? data?.assessments || []
    : data?.lessons || [];

  function changeTab(value) {
    setTab(value);
    setPage(1);
    setEditor(null);
    setMessage("");
  }

  function handleSaved(successMessage) {
    setEditor(null);
    setMessage(successMessage);
    setPage(1);
    refresh();
  }

  return (
    <OperationsPage
      title="Instructor Skill Assessments"
      description="Evaluate driving performance and track learner readiness using completed lessons."
      loading={loading}
      onRefresh={refresh}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <PortalStat
          label={
            completed
              ? "Saved assessments"
              : "Pending assessments"
          }
          value={data?.pagination?.total}
          icon={ClipboardCheck}
        />

        <PortalStat
          label="Records on this page"
          value={
            loading || error
              ? null
              : records.length
          }
          icon={ClipboardList}
        />
      </div>

      <PortalMessage
        message={message}
        success
      />

      <PortalMessage message={error} />

      {editor ? (
        <AssessmentEditor
          key={`${editor.editing}-${recordId(editor.record)}`}
          record={editor.record}
          editing={editor.editing}
          onCancel={() => setEditor(null)}
          onSaved={handleSaved}
        />
      ) : (
        <PortalCard title="Lesson assessments">
          <div className="mb-6 flex flex-wrap gap-2">
            {[
              {
                id: "pending",
                label: "Pending assessments",
              },
              {
                id: "completed",
                label: "Completed assessments",
              },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={tab === item.id}
                onClick={() =>
                  changeTab(item.id)
                }
                className={
                  tab === item.id
                    ? primaryButton
                    : secondaryButton
                }
              >
                {item.label}
              </button>
            ))}
          </div>

          {loading ? (
            <PortalLoading />
          ) : !error ? (
            <>
              {!records.length ? (
                <PortalEmpty
                  message={
                    completed
                      ? "No assessments have been recorded yet."
                      : "There are no completed lessons awaiting assessment."
                  }
                />
              ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {records.map((record) => (
                    <AssessmentRecord
                      key={recordId(record)}
                      record={record}
                      completed={completed}
                      onSelect={() =>
                        setEditor({
                          record,
                          editing: completed,
                        })
                      }
                    />
                  ))}
                </div>
              )}

              <OperationsPagination
                page={page}
                pagination={data?.pagination}
                onChange={setPage}
              />
            </>
          ) : null}
        </PortalCard>
      )}
    </OperationsPage>
  );
}