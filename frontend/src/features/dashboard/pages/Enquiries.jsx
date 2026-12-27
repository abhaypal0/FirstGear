import {
  useCallback,
  useState,
} from "react";

import {
  motion as Motion,
  useReducedMotion,
} from "motion/react";

import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Search,
  UserPlus,
  UsersRound,
} from "lucide-react";

import useApiResource from "../hooks/useApiResource.js";

import {
  LEAD_STATUSES,
  LEAD_SOURCES,
  PAYMENT_METHODS,
  getAvailableCourses,
  getLeadStats,
  getLeads,
  getAdmissions,
  createLead,
  updateLeadStatus,
  convertLead,
  getLearnerOptions,
  normalizeId,
  formatMoney,
  formatDate,
  getLabel,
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
  Pagination,
  FormDialog,
  inputClass,
  primaryButton,
  secondaryButton,
} from "../components/AdmissionUI.jsx";

// =====================================
// NEW ENQUIRY FORM
// =====================================

function LeadForm({ courses, onClose, onSuccess }) {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    source: "walk_in",
    courseId: "",
  });

  function change(key, value) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  return (
    <FormDialog
      title="New enquiry"
      description="Add a prospective learner to your enquiry pipeline."
      submitLabel="Create enquiry"
      onClose={onClose}
      onSubmit={() => createLead(form)}
      onSuccess={onSuccess}
    >
      <Field label="Full name">
        <input
          required
          maxLength={100}
          value={form.name}
          onChange={(event) => change("name", event.target.value)}
          placeholder="Aarav Patil"
          className={inputClass}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Phone number">
          <input
            type="tel"
            required
            value={form.phone}
            onChange={(event) => change("phone", event.target.value)}
            placeholder="+91"
            className={inputClass}
          />
        </Field>

        <Field label="Email (optional)">
          <input
            type="email"
            value={form.email}
            onChange={(event) => change("email", event.target.value)}
            placeholder="learner@example.com"
            className={inputClass}
          />
        </Field>
      </div>

      <Field label="Address / locality">
        <textarea
          rows={2}
          maxLength={250}
          value={form.address}
          onChange={(event) => change("address", event.target.value)}
          placeholder="Kothrud, Pune"
          className={inputClass}
        />
      </Field>

      <Field label="Enquiry source">
        <select
          value={form.source}
          onChange={(event) => change("source", event.target.value)}
          className={inputClass}
        >
          {LEAD_SOURCES.map((source) => (
            <option key={source.value} value={source.value}>
              {source.label}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Interested course">
        <select
          value={form.courseId}
          onChange={(event) => change("courseId", event.target.value)}
          className={inputClass}
        >
          <option value="">Not decided yet</option>

          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.name} — {formatMoney(course.price)}
            </option>
          ))}
        </select>
      </Field>
    </FormDialog>
  );
}

// =====================================
// UPDATE ENQUIRY STAGE
// =====================================

function StageForm({ lead, onClose, onSuccess }) {
  const [form, setForm] = useState({
    status: lead.status,
    trialDate: lead.trialDate
      ? new Date(
          new Date(lead.trialDate).getTime() + 19800000
        )
          .toISOString()
          .slice(0, 16)
      : "",
    lostReason: lead.lostReason || "",
  });

  function change(key, value) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  return (
    <FormDialog
      title="Update enquiry stage"
      description={`Update the enquiry for ${lead.name}.`}
      submitLabel="Update stage"
      onClose={onClose}
      onSubmit={() => updateLeadStatus(lead.id, form)}
      onSuccess={onSuccess}
    >
      <Field label="New stage">
        <select
          value={form.status}
          onChange={(event) =>
            change("status", event.target.value)
          }
          className={inputClass}
        >
          {LEAD_STATUSES
            .filter((item) => item.value !== "converted")
            .map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
        </select>
      </Field>

      {form.status === "trial_scheduled" && (
        <Field label="Trial date and time (IST)">
          <input
            type="datetime-local"
            required
            value={form.trialDate}
            onChange={(event) =>
              change("trialDate", event.target.value)
            }
            className={inputClass}
          />
        </Field>
      )}

      {form.status === "lost" && (
        <Field label="Reason for closing enquiry">
          <textarea
            required
            rows={3}
            value={form.lostReason}
            onChange={(event) =>
              change("lostReason", event.target.value)
            }
            placeholder="Learner is no longer interested"
            className={inputClass}
          />
        </Field>
      )}
    </FormDialog>
  );
}

// =====================================
// CONVERT ENQUIRY TO ADMISSION
// =====================================

function AdmissionForm({
  lead,
  courses,
  onClose,
  onSuccess,
}) {
  const reduced = useReducedMotion();

  const interestedCourseId = normalizeId(
    lead.interestedCourse
  );

  const [form, setForm] = useState({
    learnerId: "",
    courseId: courses.some(
      (item) => item.id === interestedCourseId
    )
      ? interestedCourseId
      : "",
    quantity: "1",
    discount: "0",
    initialPayment: "0",
    paymentMethod: "cash",
    transactionId: "",
    pickupAddress: lead.address || "",
    drivingLicenceVerified: false,
  });

  function change(key, value) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  const loadLearners = useCallback(
    (signal) => getLearnerOptions(lead.phone, signal),
    [lead.phone]
  );

  const learnerResource = useApiResource(loadLearners);

  const learners =
    learnerResource.loading || learnerResource.error
      ? []
      : (learnerResource.data || []).filter(
          (learner) => learner.phone === lead.phone
        );

  const learnerId =
    learners.find((learner) => learner._id === form.learnerId)?._id ||
    (learners.length === 1 ? learners[0]._id : "");

  const selectedCourse = courses.find(
    (item) => item.id === form.courseId
  );

  const quantity =
    selectedCourse?.pricingType === "per_lesson"
      ? Number(form.quantity) || 0
      : 1;

  const totalFee =
    Number(selectedCourse?.price || 0) * quantity;

  const discount = Number(form.discount) || 0;
  const payment = Number(form.initialPayment) || 0;

  const finalFee = Math.max(0, totalFee - discount);
  const balance = Math.max(0, finalFee - payment);

  return (
    <FormDialog
      title="Confirm admission"
      description={`Enroll ${lead.name} into a driving course.`}
      submitLabel="Confirm admission"
      onClose={onClose}
      onSubmit={() => {
        if (!learnerId) {
          throw new Error("No active verified learner selected.");
        }

        return convertLead(
          lead.id,
          { ...form, learnerId },
          selectedCourse
        );
      }}
      onSuccess={onSuccess}
    >
      <div className="rounded-xl bg-[#F8F9FB] p-4">
        <p className="font-semibold">{lead.name}</p>

        <p className="mt-1 text-sm text-[#6B7280]">
          Registered phone must match +91 {lead.phone}
        </p>
      </div>

      <Field label="Registered learner">
        <select
          required
          value={learnerId}
          disabled={learnerResource.loading || learners.length === 0}
          onChange={(event) =>
            change("learnerId", event.target.value)
          }
          className={inputClass}
        >
          <option value="">
            {learnerResource.loading
              ? "Finding registered learner..."
              : "Select registered learner"}
          </option>

          {learners.map((learner) => (
            <option key={learner._id} value={learner._id}>
              {learner.name} — {learner.email} — {learner.phone}
            </option>
          ))}
        </select>
      </Field>

      {learnerResource.error && (
        <ErrorState
          message={learnerResource.error}
          onRetry={learnerResource.refresh}
        />
      )}

      {!learnerResource.loading &&
        !learnerResource.error &&
        learners.length === 0 && (
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-700">
            No active, email-verified learner found with this phone number.
            Ask the learner to register and verify their email first.
          </p>
      )}

      <Field label="Select course">
        <select
          required
          value={form.courseId}
          onChange={(event) => {
            setForm((previous) => ({
              ...previous,
              courseId: event.target.value,
              quantity: "1",
              drivingLicenceVerified: false,
            }));
          }}
          className={inputClass}
        >
          <option value="">Select a course</option>

          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.name} — {formatMoney(course.price)}
            </option>
          ))}
        </select>
      </Field>

      {selectedCourse?.pricingType === "per_lesson" && (
        <Field label="Number of lessons">
          <input
            type="number"
            required
            min="1"
            max="100"
            step="1"
            value={form.quantity}
            onChange={(event) =>
              change("quantity", event.target.value)
            }
            className={inputClass}
          />
        </Field>
      )}

      {selectedCourse?.requiresDrivingLicence && (
        <label className="flex items-start gap-3 rounded-xl border border-[#E5E7EB] p-3 text-sm">
          <input
            type="checkbox"
            required
            checked={form.drivingLicenceVerified}
            onChange={(event) =>
              change("drivingLicenceVerified", event.target.checked)
            }
            className="mt-0.5 h-4 w-4 accent-[#FFB800]"
          />

          I have checked the learner's existing driving licence.
        </label>
      )}

      <Field label="Pickup address">
        <textarea
          rows={2}
          value={form.pickupAddress}
          onChange={(event) =>
            change("pickupAddress", event.target.value)
          }
          className={inputClass}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Discount (Rs)">
          <input
            type="number"
            required
            min="0"
            step="0.01"
            max={totalFee}
            value={form.discount}
            onChange={(event) =>
              change("discount", event.target.value)
            }
            className={inputClass}
          />
        </Field>

        <Field label="Initial payment received (Rs)">
          <input
            type="number"
            required
            min="0"
            step="0.01"
            max={finalFee}
            value={form.initialPayment}
            onChange={(event) =>
              change("initialPayment", event.target.value)
            }
            className={inputClass}
          />
        </Field>
      </div>

      {payment > 0 && (
        <>
          <Field label="Payment method">
            <select
              value={form.paymentMethod}
              onChange={(event) =>
                change("paymentMethod", event.target.value)
              }
              className={inputClass}
            >
              {PAYMENT_METHODS.map((method) => (
                <option
                  key={method.value}
                  value={method.value}
                >
                  {method.label}
                </option>
              ))}
            </select>
          </Field>

          {form.paymentMethod !== "cash" && (
            <Field label="Transaction reference">
              <input
                required
                value={form.transactionId}
                onChange={(event) =>
                  change("transactionId", event.target.value)
                }
                placeholder="Actual payment transaction ID"
                className={inputClass}
              />
            </Field>
          )}

          <p className="text-xs leading-5 text-[#6B7280]">
            Enter only money already received. This form records
            the payment; it does not charge the learner.
          </p>
        </>
      )}

      <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-[#F8F9FB] p-5 text-sm">
        <div className="flex justify-between">
          <span className="text-[#6B7280]">Course fee</span>

          <span className="font-semibold">
            {formatMoney(totalFee)}
          </span>
        </div>

        <div className="flex justify-between">
          <span className="text-[#6B7280]">Discount</span>

          <span>{formatMoney(discount)}</span>
        </div>

        <div className="flex justify-between">
          <span className="text-[#6B7280]">Payment received</span>

          <span className="font-semibold text-[#1FA971]">
            {formatMoney(payment)}
          </span>
        </div>

        <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-3">
          <span className="font-semibold">Remaining balance</span>

          <Motion.span
            key={balance}
            initial={reduced ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.15 }}
            className="font-heading text-xl font-bold"
          >
            {formatMoney(balance)}
          </Motion.span>
        </div>
      </div>
    </FormDialog>
  );
}

// =====================================
// ENQUIRY CARD
// =====================================

function LeadCard({
  lead,
  onStage,
  onAdmit,
  canAdmit,
}) {
  const reduced = useReducedMotion();

  const converted = lead.status === "converted";
  const lost = lead.status === "lost";

  const initials = String(lead.name || "Learner")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();

  return (
    <Motion.article
      initial={reduced ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={reduced ? undefined : { y: -3 }}
      transition={{ duration: 0.2 }}
      className="flex flex-col rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
    >
      <div className="flex items-start gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#16181D] text-sm font-bold text-white">
          {initials}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="break-words font-heading text-base font-bold">
            {lead.name}
          </h3>

          <p className="mt-1 text-xs text-[#6B7280]">
            {getLabel(LEAD_SOURCES, lead.source)}
          </p>
        </div>

        <StatusBadge status={lead.status}>
          {getLabel(LEAD_STATUSES, lead.status)}
        </StatusBadge>
      </div>

      <div className="my-5 space-y-3 text-sm text-[#525866]">
        <a
          href={`tel:+91${lead.phone}`}
          className="flex items-center gap-2 hover:text-[#16181D]"
        >
          <Phone size={16} />

          +91 {lead.phone}
        </a>

        {lead.email && (
          <p className="flex min-w-0 items-center gap-2">
            <Mail size={16} className="shrink-0" />

            <span className="truncate">{lead.email}</span>
          </p>
        )}

        {lead.address && (
          <p className="flex items-start gap-2">
            <MapPin size={16} className="mt-0.5 shrink-0" />

            {lead.address}
          </p>
        )}

        <p className="flex items-center gap-2">
          <CalendarClock size={16} />

          {formatDate(lead.createdAt)}
        </p>
      </div>

      <div className="rounded-xl bg-[#F8F9FB] p-3">
        <p className="text-xs text-[#6B7280]">
          Interested course
        </p>

        <p className="mt-1 text-sm font-semibold">
          {lead.interestedCourse?.name || "Not decided"}
        </p>
      </div>

      {lead.status === "trial_scheduled" && lead.trialDate && (
        <p className="mt-3 text-xs font-medium text-[#525866]">
          Trial:{" "}
          {new Date(lead.trialDate).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "Asia/Kolkata",
          })}
        </p>
      )}

      {lost && lead.lostReason && (
        <p className="mt-3 text-xs leading-5 text-[#E5484D]">
          Closed: {lead.lostReason}
        </p>
      )}

      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        {converted ? (
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1FA971]">
            <CheckCircle2 size={17} />

            Admission recorded
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onStage(lead)}
              className={`${secondaryButton} flex-1`}
            >
              {lost ? "Reopen" : "Update stage"}
            </button>

            {!lost && (
              <button
                type="button"
                onClick={() => onAdmit(lead)}
                disabled={!canAdmit}
                title={
                  canAdmit
                    ? "Convert to admission"
                    : "An active course is required"
                }
                className={`${primaryButton} flex-1`}
              >
                Admit

                <ArrowRight size={16} />
              </button>
            )}
          </>
        )}
      </div>
    </Motion.article>
  );
}

// =====================================
// ADMISSION CARD
// =====================================

function AdmissionCard({ admission }) {
  const reduced = useReducedMotion();

  const learner = admission.learner;

  const learnerId = normalizeId(learner);

  const total = Number(admission.totalFeePaise || 0);
  const paid = Number(admission.paidAmountPaise || 0);
  const due = Number(admission.dueAmountPaise || 0);

  const progress =
    total > 0
      ? Math.min(100, Math.max(0, (paid / total) * 100))
      : admission.paymentStatus === "paid"
        ? 100
        : 0;

  return (
    <Motion.article
      initial={reduced ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="grid h-12 w-12 place-items-center rounded-xl bg-[#F3F4F6]">
          <GraduationCap size={24} />
        </div>

        <StatusBadge status={admission.status} />
      </div>

      <h3 className="mt-4 font-heading text-lg font-bold">
        {learner?.name || "Learner"}
      </h3>

      <p className="mt-1 text-sm text-[#6B7280]">
        {admission.course?.name ||
          admission.courseSnapshot?.name ||
          "Course"}
      </p>

      <p className="mt-3 break-all text-xs text-[#6B7280]">
        {admission.enrollmentNumber}
      </p>

      {learnerId && (
        <div className="mt-3 rounded-lg bg-[#F8F9FB] p-2">
          <p className="text-xs text-[#6B7280]">
            Registered learner ID
          </p>

          <p className="mt-1 break-all font-mono text-xs">
            {learnerId}
          </p>
        </div>
      )}

      <div className="my-5 space-y-3 rounded-xl bg-[#F8F9FB] p-4 text-sm">
        <div className="flex justify-between">
          <span>Course total</span>

          <strong>{formatMoney(total / 100)}</strong>
        </div>

        <div className="flex justify-between">
          <span>Paid</span>

          <strong className="text-[#1FA971]">
            {formatMoney(paid / 100)}
          </strong>
        </div>

        <div className="flex justify-between">
          <span>Pending</span>

          <strong className={due > 0 ? "text-[#E5484D]" : ""}>
            {formatMoney(due / 100)}
          </strong>
        </div>

        <div
          role="progressbar"
          aria-label="Payment progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          className="h-2 overflow-hidden rounded-full bg-[#E5E7EB]"
        >
          <Motion.div
            initial={{ width: reduced ? `${progress}%` : 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: reduced ? 0 : 0.22 }}
            className="h-full rounded-full bg-[#1FA971]"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <StatusBadge status={admission.paymentStatus} />

        <span className="text-xs text-[#6B7280]">
          {formatDate(admission.createdAt)}
        </span>
      </div>
    </Motion.article>
  );
}

// =====================================
// MAIN CRM PAGE
// =====================================

export default function Enquiries() {
  const reduced = useReducedMotion();

  const [view, setView] = useState("leads");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const [editor, setEditor] = useState(null);
  const [notice, setNotice] = useState("");

  const statsResource = useApiResource(getLeadStats);

  const coursesResource = useApiResource(
    getAvailableCourses
  );

  const loadRecords = useCallback(
    (signal) => {
      if (view === "admissions") {
        return getAdmissions({
          page,
          limit: 12,
          signal,
        });
      }

      return getLeads({
        page,
        limit: 12,
        search,
        status,
        signal,
      });
    },
    [view, page, search, status]
  );

  const recordsResource = useApiResource(loadRecords);

  const courses = coursesResource.data || [];
  const stats = statsResource.data;

  const records =
    view === "leads"
      ? recordsResource.data?.leads || []
      : recordsResource.data?.enrollments || [];

  const pagination =
    recordsResource.data?.pagination;

  function changeView(nextView) {
    setPage(1);
    setView(nextView);
  }

  function refreshAll() {
    statsResource.refresh();
    coursesResource.refresh();
    recordsResource.refresh();
  }

  function handleSaved(response, nextView) {
    setEditor(null);
    setNotice(response.message || "Record saved successfully.");
    setPage(1);

    if (nextView === "admissions") {
      setView("admissions");
    } else {
      setView("leads");
      setSearch("");
      setSearchInput("");
      setStatus("all");
    }

    refreshAll();
  }

  function handleSearch(event) {
    event.preventDefault();

    setPage(1);
    setSearch(searchInput.trim());
  }

  return (
    <AnimatedPage>
      <PageHeader
        title="Enquiries & Admissions"
        description="Manage real enquiries and convert prospective learners into enrollments."
      >
        <button
          type="button"
          onClick={refreshAll}
          className={secondaryButton}
        >
          <RefreshCw size={16} />

          Refresh
        </button>

        <Motion.button
          type="button"
          whileTap={reduced ? undefined : { scale: 0.97 }}
          transition={{ duration: 0.15 }}
          onClick={() => setEditor({ type: "new" })}
          className={primaryButton}
        >
          <Plus size={19} />

          New enquiry
        </Motion.button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total enquiries"
          value={stats?.totalLeads}
          icon={UsersRound}
        />

        <StatCard
          title="New enquiries"
          value={stats?.newLeads}
          icon={UserPlus}
        />

        <StatCard
          title="Admitted learners"
          value={stats?.convertedLeads}
          icon={GraduationCap}
        />

        <StatCard
          title="Conversion rate"
          value={
            stats
              ? `${stats.conversionRate}%`
              : null
          }
          icon={CheckCircle2}
        />
      </div>

      {statsResource.error && (
        <ErrorState
          message={statsResource.error}
          onRetry={statsResource.refresh}
        />
      )}

      {coursesResource.error && (
        <ErrorState
          message={`Unable to load courses: ${coursesResource.error}`}
          onRetry={coursesResource.refresh}
        />
      )}

      {!coursesResource.loading &&
        !coursesResource.error &&
        courses.length === 0 && (
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 text-sm text-[#6B7280]">
            No active courses are available. Create or activate
            a course in the Courses module before admitting a learner.
          </div>
        )}

      <SuccessNotice
        message={notice}
        onDismiss={() => setNotice("")}
      />

      <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-4">
        <div className="flex w-fit max-w-full gap-1 rounded-xl bg-[#F3F4F6] p-1">
          {[
            {
              id: "leads",
              label: "Enquiries",
              icon: ClipboardList,
            },
            {
              id: "admissions",
              label: "Admissions",
              icon: GraduationCap,
            },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => changeView(id)}
              aria-pressed={view === id}
              className={`relative flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold ${
                view === id
                  ? "text-[#16181D]"
                  : "text-[#6B7280]"
              }`}
            >
              {view === id && (
                <Motion.span
                  layoutId={reduced ? undefined : "crm-active-tab"}
                  transition={{ duration: reduced ? 0 : 0.2 }}
                  className="absolute inset-0 rounded-lg bg-white shadow-sm"
                />
              )}

              <span className="relative flex items-center gap-2">
                <Icon size={17} />

                {label}
              </span>
            </button>
          ))}
        </div>

        {view === "leads" && (
          <div className="flex flex-col gap-3 lg:flex-row">
            <form
              onSubmit={handleSearch}
              className="flex flex-1 gap-2"
            >
              <div className="relative flex-1">
                <Search
                  size={19}
                  className="pointer-events-none absolute left-3 top-3 text-[#9CA3AF]"
                />

                <input
                  type="search"
                  aria-label="Search enquiries"
                  value={searchInput}
                  onChange={(event) =>
                    setSearchInput(event.target.value)
                  }
                  maxLength={100}
                  placeholder="Search name, email or phone"
                  className={`${inputClass} pl-10`}
                />
              </div>

              <button
                type="submit"
                className={secondaryButton}
              >
                Search
              </button>
            </form>

            <select
              aria-label="Filter enquiry status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className={`${inputClass} lg:max-w-[210px]`}
            >
              <option value="all">All stages</option>

              {LEAD_STATUSES.map((item) => (
                <option
                  key={item.value}
                  value={item.value}
                >
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {recordsResource.error ? (
        <ErrorState
          message={recordsResource.error}
          onRetry={recordsResource.refresh}
        />
      ) : recordsResource.loading ? (
        <LoadingCards />
      ) : records.length === 0 ? (
        <EmptyState
          title={
            view === "leads"
              ? "No enquiries found"
              : "No admissions recorded"
          }
          description={
            view === "leads"
              ? "Add an enquiry or change your search filters."
              : "Convert an enquiry to create your first admission."
          }
        >
          <button
            type="button"
            onClick={() => {
              if (view === "leads") {
                setEditor({ type: "new" });
              } else {
                changeView("leads");
              }
            }}
            className={primaryButton}
          >
            {view === "leads" ? "Add enquiry" : "View enquiries"}
          </button>
        </EmptyState>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {view === "leads"
            ? records.map((lead) => (
                <LeadCard
                  key={lead.id}
                  lead={lead}
                  canAdmit={
                    !coursesResource.loading &&
                    !coursesResource.error &&
                    courses.length > 0
                  }
                  onStage={(selected) =>
                    setEditor({
                      type: "stage",
                      lead: selected,
                    })
                  }
                  onAdmit={(selected) =>
                    setEditor({
                      type: "admit",
                      lead: selected,
                    })
                  }
                />
              ))
            : records.map((admission) => (
                <AdmissionCard
                  key={admission.id}
                  admission={admission}
                />
              ))}
        </div>
      )}

      {!recordsResource.error && pagination && (
        <Pagination
          page={page}
          totalPages={pagination.totalPages}
          onChange={setPage}
          disabled={recordsResource.loading}
        />
      )}

      {editor?.type === "new" && (
        <LeadForm
          courses={courses}
          onClose={() => setEditor(null)}
          onSuccess={(response) =>
            handleSaved(response, "leads")
          }
        />
      )}

      {editor?.type === "stage" && (
        <StageForm
          lead={editor.lead}
          onClose={() => setEditor(null)}
          onSuccess={(response) =>
            handleSaved(response, "leads")
          }
        />
      )}

      {editor?.type === "admit" && (
        <AdmissionForm
          lead={editor.lead}
          courses={courses}
          onClose={() => setEditor(null)}
          onSuccess={(response) =>
            handleSaved(response, "admissions")
          }
        />
      )}
    </AnimatedPage>
  );
}