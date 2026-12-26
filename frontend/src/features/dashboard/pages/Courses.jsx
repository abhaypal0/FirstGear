import { useState } from "react";

import {
  motion as Motion,
  useReducedMotion,
} from "motion/react";

import {
  Bike,
  BookOpen,
  CarFront,
  CircleCheck,
  Clock,
  Layers3,
  Pencil,
  Plus,
  Power,
  RefreshCw,
} from "lucide-react";

import useApiResource from "../hooks/useApiResource.js";

import {
  getAdminCourses,
  saveCourse,
  updateCourseStatus,
  formatMoney,
} from "../services/admissionsApi.js";

import {
  AnimatedPage,
  PageHeader,
  StatCard,
  StatusBadge,
  Field,
  ErrorState,
  SuccessNotice,
  LoadingCards,
  EmptyState,
  FormDialog,
  inputClass,
  primaryButton,
  secondaryButton,
} from "../components/AdmissionUI.jsx";

// =====================================
// COURSE TEMPLATES
// =====================================

const emptyCourse = {
  name: "",
  description: "",
  vehicleType: "car",
  pricingType: "package",
  price: "",
  lessonCount: 20,
  durationMins: 45,
  includesHomePickup: false,
  includesTheory: false,
  includesRoadSignsClass: false,
  includesRtoAssistance: false,
  includesTestDayVehicle: false,
  requiresDrivingLicence: false,
};

const templates = [
  {
    ...emptyCourse,
    name: "Two-Wheeler",
    description: "Scooter training and road signs practice.",
    vehicleType: "scooter",
    price: 3500,
    lessonCount: 10,
    durationMins: 30,
    includesRoadSignsClass: true,
  },
  {
    ...emptyCourse,
    name: "Car Learner",
    description: "Practical car driving lessons for beginners.",
    price: 7500,
    lessonCount: 20,
    durationMins: 45,
    includesTheory: true,
    includesHomePickup: true,
  },
  {
    ...emptyCourse,
    name: "Car + Licence",
    description: "Car driving training with licence assistance.",
    price: 10500,
    lessonCount: 20,
    durationMins: 45,
    includesTheory: true,
    includesRtoAssistance: true,
    includesTestDayVehicle: true,
  },
  {
    ...emptyCourse,
    name: "Refresher",
    description: "Refresher driving practice for licence holders.",
    pricingType: "per_lesson",
    price: 700,
    lessonCount: 1,
    durationMins: 60,
    requiresDrivingLicence: true,
  },
];

const featureOptions = [
  ["includesHomePickup", "Home pickup"],
  ["includesTheory", "Theory lessons"],
  ["includesRoadSignsClass", "Road signs class"],
  ["includesRtoAssistance", "RTO assistance"],
  ["includesTestDayVehicle", "Test-day vehicle"],
  ["requiresDrivingLicence", "Requires existing driving licence"],
];

// =====================================
// COURSE FORM
// =====================================

function CourseEditor({ course, onClose, onSuccess }) {
  const [form, setForm] = useState(() => ({
    ...emptyCourse,
    ...(course || {}),
  }));

  function change(key, value) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  return (
    <FormDialog
      title={course ? "Edit course" : "Create new course"}
      description="Configure course pricing and training details."
      submitLabel={course ? "Save changes" : "Create course"}
      onClose={onClose}
      onSubmit={() => saveCourse(form, course?.id)}
      onSuccess={onSuccess}
    >
      {!course && (
        <Field label="Quick-start template">
          <select
            defaultValue=""
            onChange={(event) => {
              const template = templates.find(
                (item) => item.name === event.target.value
              );

              setForm({ ...(template || emptyCourse) });
            }}
            className={inputClass}
          >
            <option value="">Custom course</option>

            {templates.map((item) => (
              <option key={item.name} value={item.name}>
                {item.name} — {formatMoney(item.price)}
              </option>
            ))}
          </select>
        </Field>
      )}

      <Field label="Course name">
        <input
          required
          maxLength={100}
          value={form.name}
          onChange={(event) => change("name", event.target.value)}
          placeholder="Car Learner"
          className={inputClass}
        />
      </Field>

      <Field label="Description">
        <textarea
          rows={3}
          value={form.description}
          onChange={(event) =>
            change("description", event.target.value)
          }
          placeholder="Describe the training programme"
          className={inputClass}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Vehicle type">
          <select
            value={form.vehicleType}
            onChange={(event) =>
              change("vehicleType", event.target.value)
            }
            className={inputClass}
          >
            <option value="car">Car</option>
            <option value="scooter">Scooter</option>
          </select>
        </Field>

        <Field label="Pricing type">
          <select
            value={form.pricingType}
            onChange={(event) =>
              change("pricingType", event.target.value)
            }
            className={inputClass}
          >
            <option value="package">Course package</option>
            <option value="per_lesson">Per lesson</option>
          </select>
        </Field>

        <Field label="Price (Rs)">
          <input
            type="number"
            min="0"
            step="0.01"
            required
            value={form.price}
            onChange={(event) =>
              change("price", event.target.value)
            }
            className={inputClass}
          />
        </Field>

        <Field label="Number of lessons">
          <input
            type="number"
            min="1"
            step="1"
            required
            value={form.lessonCount}
            onChange={(event) =>
              change("lessonCount", event.target.value)
            }
            className={inputClass}
          />
        </Field>

        <Field label="Lesson duration">
          <select
            value={form.durationMins}
            onChange={(event) =>
              change("durationMins", event.target.value)
            }
            className={inputClass}
          >
            <option value="30">30 minutes</option>
            <option value="45">45 minutes</option>
            <option value="60">60 minutes</option>
          </select>
        </Field>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold">
          Course features
        </h3>

        <div className="grid gap-3 sm:grid-cols-2">
          {featureOptions.map(([key, label]) => (
            <label
              key={key}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#E5E7EB] p-3 text-sm"
            >
              <input
                type="checkbox"
                checked={Boolean(form[key])}
                onChange={(event) =>
                  change(key, event.target.checked)
                }
                className="h-4 w-4 accent-[#FFB800]"
              />

              {label}
            </label>
          ))}
        </div>
      </div>
    </FormDialog>
  );
}

// =====================================
// COURSE CARD
// =====================================

function CourseCard({
  course,
  onEdit,
  onToggle,
  busy,
}) {
  const reduced = useReducedMotion();

  const Icon =
    course.vehicleType === "scooter" ? Bike : CarFront;

  return (
    <Motion.article
      initial={reduced ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={reduced ? undefined : { y: -3 }}
      transition={{ duration: 0.2 }}
      className="flex flex-col rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="grid h-12 w-12 place-items-center rounded-xl bg-[#F3F4F6] text-[#16181D]">
          <Icon size={25} />
        </div>

        <StatusBadge
          status={course.isActive ? "active" : "inactive"}
        />
      </div>

      <h2 className="mt-5 font-heading text-lg font-bold">
        {course.name}
      </h2>

      <p className="mt-2 text-sm leading-6 text-[#6B7280]">
        {course.description || "No description provided."}
      </p>

      <div className="my-5 rounded-xl bg-[#F8F9FB] p-4">
        <p className="font-heading text-2xl font-bold">
          {formatMoney(course.price)}
        </p>

        <p className="mt-1 text-xs text-[#6B7280]">
          {course.pricingType === "per_lesson"
            ? "Per lesson"
            : "Complete course package"}
        </p>
      </div>

      <div className="space-y-3 text-sm text-[#525866]">
        <div className="flex items-center gap-2">
          <BookOpen size={17} />

          {course.lessonCount} lessons
        </div>

        <div className="flex items-center gap-2">
          <Clock size={17} />

          {course.durationMins} minutes per lesson
        </div>

        {course.includesRtoAssistance && (
          <div className="flex items-center gap-2">
            <CircleCheck
              size={17}
              className="text-[#1FA971]"
            />

            RTO assistance included
          </div>
        )}

        {course.requiresDrivingLicence && (
          <p className="text-xs font-medium text-[#6B7280]">
            Existing driving licence required
          </p>
        )}
      </div>

      <div className="mt-auto flex flex-wrap gap-2 pt-6">
        <button
          type="button"
          onClick={() => onEdit(course)}
          disabled={busy}
          className={`${secondaryButton} flex-1`}
        >
          <Pencil size={15} />

          Edit
        </button>

        <button
          type="button"
          onClick={() => onToggle(course)}
          disabled={busy}
          className={`${secondaryButton} flex-1`}
        >
          <Power size={16} />

          {course.isActive ? "Deactivate" : "Activate"}
        </button>
      </div>
    </Motion.article>
  );
}

// =====================================
// MAIN COURSES PAGE
// =====================================

export default function Courses() {
  const resource = useApiResource(getAdminCourses);

  const [editor, setEditor] = useState(null);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState("");

  const courses = resource.data || [];

  async function handleToggle(course) {
    if (busyId) return;

    const action = course.isActive
      ? "Deactivate"
      : "Activate";

    if (!window.confirm(`${action} ${course.name}?`)) {
      return;
    }

    setBusyId(course.id);
    setActionError("");
    setNotice("");

    try {
      const response = await updateCourseStatus(
        course.id,
        !course.isActive
      );

      setNotice(response.message || "Course status updated.");

      resource.refresh();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId("");
    }
  }

  function handleSaved(response) {
    setEditor(null);
    setNotice(response.message || "Course saved successfully.");
    setActionError("");

    resource.refresh();
  }

  return (
    <AnimatedPage>
      <PageHeader
        title="Courses"
        description="Manage your driving school's training packages and pricing."
      >
        <button
          type="button"
          onClick={resource.refresh}
          disabled={resource.loading || Boolean(busyId)}
          className={secondaryButton}
        >
          <RefreshCw size={16} />

          Refresh
        </button>

        <button
          type="button"
          onClick={() => setEditor({ course: null })}
          disabled={Boolean(busyId)}
          className={primaryButton}
        >
          <Plus size={19} />

          Add course
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total courses"
          value={resource.data ? courses.length : null}
          icon={Layers3}
        />

        <StatCard
          title="Active courses"
          value={
            resource.data
              ? courses.filter((item) => item.isActive).length
              : null
          }
          icon={CircleCheck}
        />

        <StatCard
          title="Car courses"
          value={
            resource.data
              ? courses.filter((item) => item.vehicleType === "car").length
              : null
          }
          icon={CarFront}
        />

        <StatCard
          title="Scooter courses"
          value={
            resource.data
              ? courses.filter((item) => item.vehicleType === "scooter").length
              : null
          }
          icon={Bike}
        />
      </div>

      <SuccessNotice
        message={notice}
        onDismiss={() => setNotice("")}
      />

      {actionError && (
        <ErrorState message={actionError} />
      )}

      {resource.error ? (
        <ErrorState
          message={resource.error}
          onRetry={resource.refresh}
        />
      ) : resource.loading ? (
        <LoadingCards />
      ) : courses.length === 0 ? (
        <EmptyState
          title="No courses available"
          description="Create your first course using a FirstGear template or configure your own training package."
        >
          <button
            type="button"
            onClick={() => setEditor({ course: null })}
            className={primaryButton}
          >
            <Plus size={18} />

            Create first course
          </button>
        </EmptyState>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              onEdit={(selected) =>
                setEditor({ course: selected })
              }
              onToggle={handleToggle}
              busy={Boolean(busyId)}
            />
          ))}
        </div>
      )}

      {editor && (
        <CourseEditor
          course={editor.course}
          onClose={() => setEditor(null)}
          onSuccess={handleSaved}
        />
      )}
    </AnimatedPage>
  );
}