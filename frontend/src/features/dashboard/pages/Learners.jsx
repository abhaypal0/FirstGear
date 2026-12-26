import {
  useCallback,
  useMemo,
  useState,
} from "react";

import { Link } from "react-router-dom";

import {
  motion as Motion,
  useReducedMotion,
} from "motion/react";

import {
  UsersRound,
  GraduationCap,
  BookOpen,
  Wallet,
  Search,
  RefreshCw,
  Phone,
  Mail,
  MapPin,
  Clock,
  ArrowRight,
  CircleAlert,
  ShieldCheck,
  ContactRound,
} from "lucide-react";

import useApiResource from "../hooks/useApiResource.js";

import {
  formatDate,
} from "../services/admissionsApi.js";

import {
  ENROLLMENT_STATUSES,
  getEnrollmentDirectory,
  getLearnerProgress,
  getLearnerLicence,
  getLearnerName,
  getCourseName,
  getDisplayLabel,
  getDuePaise,
  formatPaise,
} from "../services/learnerPaymentsApi.js";

import {
  AnimatedPage,
  PageHeader,
  StatCard,
  StatusBadge,
  ErrorState,
  LoadingCards,
  EmptyState,
  Pagination,
  inputClass,
  primaryButton,
  secondaryButton,
} from "../components/AdmissionUI.jsx";

import {
  LearnerAvatar,
  ProgressBar,
  GearProgress,
  DetailsDialog,
} from "../components/EnrollmentUI.jsx";

// =====================================
// LICENCE LABELS
// =====================================

const licenceLabels = {
  documents_pending: "Documents pending",
  documents_under_review: "Documents under review",
  documents_verified: "Documents verified",
  ll_application_submitted: "Learner licence application submitted",
  ll_test_scheduled: "Learner licence test scheduled",
  ll_test_failed: "Learner licence test failed",
  ll_test_passed: "Learner licence test passed",
  ll_issued: "Learner licence issued",
  ll_expired: "Learner licence expired",
  dl_application_submitted: "Driving licence application submitted",
  dl_test_scheduled: "Driving test scheduled",
  dl_test_failed: "Driving test failed",
  dl_test_passed: "Driving test passed",
  dl_issued: "Driving licence issued",
  on_hold: "On hold",
  cancelled: "Cancelled",
};

function getDaysRemaining(value) {
  if (!value) return null;

  const expiryTime = new Date(value).getTime();

  if (Number.isNaN(expiryTime)) {
    return null;
  }

  const istOffset = 19800000;
  const dayMilliseconds = 86400000;

  const expiryDay = Math.floor(
    (expiryTime + istOffset) / dayMilliseconds
  );

  const currentDay = Math.floor(
    (Date.now() + istOffset) / dayMilliseconds
  );

  return expiryDay - currentDay;
}

// =====================================
// LEARNER CARD
// =====================================

function LearnerCard({
  enrollment,
  onSelect,
}) {
  const reduced = useReducedMotion();

  const name = getLearnerName(enrollment);

  const learner = enrollment.learner;

  const total =
    enrollment.practicalCredits?.total || 0;

  const completed =
    enrollment.practicalCredits?.completed || 0;

  const progress =
    total > 0
      ? (completed / total) * 100
      : 0;

  return (
    <Motion.article
      initial={
        reduced
          ? false
          : { opacity: 0, y: 6 }
      }
      animate={{
        opacity: 1,
        y: 0,
      }}
      whileHover={
        reduced
          ? undefined
          : { y: -3 }
      }
      transition={{ duration: 0.2 }}
      className="flex flex-col rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
    >

      {/* LEARNER HEADER */}

      <div className="flex items-start gap-3">

        <LearnerAvatar name={name} />

        <div className="min-w-0 flex-1">

          <h2 className="break-words font-heading text-base font-bold">
            {name}
          </h2>

          <p className="mt-1 text-xs text-[#6B7280]">
            {getCourseName(enrollment)}
          </p>

        </div>

        <StatusBadge status={enrollment.status} />

      </div>

      {/* CONTACT DETAILS */}

      <div className="my-5 space-y-3 text-sm text-[#525866]">

        {learner?.phone && (
          <a
            href={`tel:+91${learner.phone}`}
            className="flex items-center gap-2"
          >
            <Phone size={16} />

            +91 {learner.phone}
          </a>
        )}

        {enrollment.pickupAddress && (
          <p className="flex items-start gap-2">

            <MapPin
              size={16}
              className="mt-0.5 shrink-0"
            />

            {enrollment.pickupAddress}

          </p>
        )}

        <p className="flex items-center gap-2">

          <Clock size={16} />

          {enrollment.courseSnapshot?.durationMins
            ? `${enrollment.courseSnapshot.durationMins} min per lesson`
            : "Lesson duration unavailable"}

        </p>

      </div>

      {/* LESSON PROGRESS */}

      <div className="rounded-xl bg-[#F8F9FB] p-4">

        <div className="mb-3 flex justify-between gap-2 text-xs">

          <span className="font-medium text-[#6B7280]">
            Practical lessons
          </span>

          <span className="font-semibold">
            {completed} / {total}
          </span>

        </div>

        <ProgressBar
          value={progress}
          success={progress >= 100}
          label={`${name}'s practical lesson completion`}
        />

      </div>

      {/* PAYMENT INFORMATION */}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">

        <StatusBadge
          status={enrollment.paymentStatus}
        >
          {enrollment.paymentStatus === "partial"
            ? "Partially paid"
            : getDisplayLabel(enrollment.paymentStatus)}
        </StatusBadge>

        <p className="text-xs text-[#6B7280]">

          Due:{" "}

          <strong className="text-[#16181D]">
            {formatPaise(getDuePaise(enrollment))}
          </strong>

        </p>

      </div>

      {/* VIEW PROFILE */}

      <div className="mt-auto pt-5">

        <button
          type="button"
          onClick={() => onSelect(enrollment)}
          className={`${secondaryButton} w-full`}
        >

          View learner progress

          <ArrowRight size={16} />

        </button>

      </div>

    </Motion.article>
  );
}

// =====================================
// SKILL RATING
// =====================================

function SkillRating({ skill }) {
  const rating = Math.max(
    0,
    Math.min(5, Number(skill.latestRating || 0))
  );

  return (
    <div className="rounded-xl border border-[#E5E7EB] p-3">

      <div className="mb-3 flex items-center justify-between gap-2">

        <p className="text-sm font-medium">
          {getDisplayLabel(skill.skill)}
        </p>

        <p className={`text-sm font-bold ${
          rating >= 4
            ? "text-[#1FA971]"
            : rating <= 2
              ? "text-[#E5484D]"
              : "text-[#16181D]"
        }`}>
          {rating}/5
        </p>

      </div>

      <div
        role="img"
        aria-label={`${rating} out of 5`}
        className="flex gap-1.5"
      >

        {[1, 2, 3, 4, 5].map((position) => (
          <div
            key={position}
            className={`h-2 flex-1 rounded-full ${
              position <= rating
                ? rating >= 4
                  ? "bg-[#1FA971]"
                  : rating <= 2
                    ? "bg-[#E5484D]"
                    : "bg-[#FFB800]"
                : "bg-[#E5E7EB]"
            }`}
          />
        ))}

      </div>

      <p className="mt-2 text-[11px] text-[#6B7280]">
        Last assessed: {formatDate(skill.lastAssessedAt)}
      </p>

    </div>
  );
}

// =====================================
// LEARNER SKILL ASSESSMENTS
// =====================================

function SkillsPanel({ summary }) {
  const skills = summary?.skillSummary || [];

  const unassessed =
    summary?.skillCoverage?.unassessedSkills || [];

  const feedback = summary?.latestFeedback;

  return (
    <section className="space-y-4">

      <div className="flex items-center justify-between gap-3">

        <h3 className="font-heading text-lg font-bold">
          Driving skills
        </h3>

        {summary?.performance?.latestScore != null && (
          <span className="rounded-xl bg-[#F3F4F6] px-3 py-2 text-sm font-semibold">
            Score: {summary.performance.latestScore}/100
          </span>
        )}

      </div>

      {skills.length === 0 ? (
        <EmptyState
          title="No skill assessments yet"
          description="Ratings will appear when an instructor records a lesson assessment."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">

          {skills.map((skill) => (
            <SkillRating
              key={skill.skill}
              skill={skill}
            />
          ))}

        </div>
      )}

      {unassessed.length > 0 && (
        <div className="rounded-xl bg-[#F8F9FB] p-4">

          <p className="text-xs font-semibold text-[#6B7280]">
            Skills not yet assessed
          </p>

          <div className="mt-3 flex flex-wrap gap-2">

            {unassessed.map((skill) => (
              <span
                key={skill}
                className="rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs text-[#525866]"
              >
                {getDisplayLabel(skill)}
              </span>
            ))}

          </div>

        </div>
      )}

      {summary?.readiness && (
        <div className="rounded-xl border border-[#E5E7EB] p-4">

          <h4 className="text-sm font-semibold">
            Instructor readiness recommendation
          </h4>

          <p className="mt-2 text-sm text-[#525866]">
            {getDisplayLabel(
              summary.readiness.recommendation
            )}
          </p>

          <p className="mt-2 text-xs text-[#6B7280]">
            Training recommendation only, not official
            RTO driving test eligibility.
          </p>

        </div>
      )}

      {summary?.readiness?.safetyConcern && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl bg-[#E5484D]/10 p-4 text-sm text-[#E5484D]"
        >

          <CircleAlert
            size={20}
            className="shrink-0"
          />

          <div>
            <p className="font-semibold">
              Instructor reported a safety concern
            </p>

            <p className="mt-1">
              {summary.readiness.safetyConcernDetails}
            </p>
          </div>

        </div>
      )}

      {feedback && (
        <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8F9FB] p-5">

          <h4 className="font-heading font-bold">
            Latest instructor feedback
          </h4>

          <p className="mt-3 text-sm leading-6 text-[#525866]">
            {feedback.feedback}
          </p>

          {feedback.strengths?.length > 0 && (
            <div className="mt-4">

              <p className="text-xs font-semibold text-[#1FA971]">
                Strengths
              </p>

              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#525866]">
                {feedback.strengths.map((item, index) => (
                  <li key={`${item}-${index}`}>
                    {item}
                  </li>
                ))}
              </ul>

            </div>
          )}

          {feedback.improvementAreas?.length > 0 && (
            <div className="mt-4">

              <p className="text-xs font-semibold">
                Improvement areas
              </p>

              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#525866]">
                {feedback.improvementAreas.map((item, index) => (
                  <li key={`${item}-${index}`}>
                    {item}
                  </li>
                ))}
              </ul>

            </div>
          )}

          {feedback.nextLessonFocus && (
            <div className="mt-4 border-t border-[#E5E7EB] pt-4">

              <p className="text-xs font-semibold text-[#6B7280]">
                Next lesson focus
              </p>

              <p className="mt-1 text-sm leading-6">
                {feedback.nextLessonFocus}
              </p>

            </div>
          )}

        </div>
      )}

    </section>
  );
}

// =====================================
// LICENCE STATUS PANEL
// =====================================

function LicencePanel({ record }) {
  if (!record) {
    return (
      <div className="rounded-xl border border-[#E5E7EB] p-4">

        <h3 className="flex items-center gap-2 font-heading font-semibold">
          <ContactRound size={19} />

          Licence status
        </h3>

        <p className="mt-3 text-sm text-[#6B7280]">
          No RTO record has been created for this enrollment.
        </p>

      </div>
    );
  }

  const hasDrivingLicence = Boolean(
    record.drivingLicence?.issueDate
  );

  const licence = hasDrivingLicence
    ? record.drivingLicence
    : record.learnerLicence;

  const daysRemaining = getDaysRemaining(
    licence?.expiryDate
  );

  const warning =
    daysRemaining !== null &&
    daysRemaining <= 15;

  return (
    <div className="space-y-4 rounded-2xl border border-[#E5E7EB] p-5">

      <div className="flex items-center justify-between gap-3">

        <h3 className="font-heading font-bold">
          Licence status
        </h3>

        <ShieldCheck
          size={21}
          className={
            record.status === "dl_issued"
              ? "text-[#1FA971]"
              : "text-[#525866]"
          }
        />

      </div>

      <p className="text-sm font-semibold">
        {licenceLabels[record.status] ||
          getDisplayLabel(record.status)}
      </p>

      <div className="grid gap-3 sm:grid-cols-2">

        <div>
          <p className="text-xs text-[#6B7280]">
            Licence type
          </p>

          <p className="mt-1 text-sm font-medium">
            {hasDrivingLicence
              ? "Driving licence"
              : "Learner licence"}
          </p>
        </div>

        <div>
          <p className="text-xs text-[#6B7280]">
            Expiry date
          </p>

          <p className="mt-1 text-sm font-medium">
            {licence?.expiryDate
              ? formatDate(licence.expiryDate)
              : "Not recorded"}
          </p>
        </div>

      </div>

      {daysRemaining !== null && (
        <div className={`rounded-xl p-3 text-sm font-semibold ${
          warning
            ? "bg-[#E5484D]/10 text-[#E5484D]"
            : "bg-[#F3F4F6] text-[#16181D]"
        }`}>

          {daysRemaining < 0
            ? "Licence expired"
            : daysRemaining === 0
              ? "Licence expires today"
              : `${daysRemaining} days remaining`}

          {daysRemaining > 0 && daysRemaining <= 15 && (
            <p className="mt-1 text-xs font-normal">
              Licence expiry requires attention.
            </p>
          )}

        </div>
      )}

      {!hasDrivingLicence &&
        record.learnerLicence?.eligibleForDLFrom && (
          <p className="text-xs text-[#6B7280]">
            Recorded driving licence eligibility date:{" "}
            {formatDate(
              record.learnerLicence.eligibleForDLFrom
            )}
          </p>
        )}

    </div>
  );
}

// =====================================
// LEARNER PAYMENT SUMMARY
// =====================================

function LearnerPaymentPanel({ enrollment }) {
  return (
    <div className="space-y-4 rounded-2xl border border-[#E5E7EB] p-5">

      <div className="flex items-center justify-between gap-3">

        <h3 className="font-heading font-bold">
          Payment information
        </h3>

        <StatusBadge status={enrollment.paymentStatus} />

      </div>

      <div className="grid grid-cols-3 gap-2 text-sm">

        <div>

          <p className="text-xs text-[#6B7280]">
            Total fees
          </p>

          <p className="mt-2 font-bold">
            {formatPaise(enrollment.totalFeePaise)}
          </p>

        </div>

        <div>

          <p className="text-xs text-[#6B7280]">
            Paid
          </p>

          <p className="mt-2 font-bold text-[#1FA971]">
            {formatPaise(enrollment.paidAmountPaise)}
          </p>

        </div>

        <div>

          <p className="text-xs text-[#6B7280]">
            Remaining
          </p>

          <p className="mt-2 font-bold text-[#16181D]">
            {formatPaise(getDuePaise(enrollment))}
          </p>

        </div>

      </div>

      <Link
        to={`/payments?enrollment=${encodeURIComponent(enrollment.id)}`}
        className={`${primaryButton} w-full`}
      >

        <Wallet size={17} />

        View payment account

      </Link>

    </div>
  );
}

// =====================================
// LEARNER PROFILE DIALOG
// =====================================

function LearnerProfile({
  enrollment,
  onClose,
}) {
  const loadProgress = useCallback(
    (signal) =>
      getLearnerProgress(enrollment.id, signal),
    [enrollment.id]
  );

  const loadLicence = useCallback(
    (signal) =>
      getLearnerLicence(enrollment.id, signal),
    [enrollment.id]
  );

  const progressResource = useApiResource(loadProgress);

  const licenceResource = useApiResource(loadLicence);

  const learner = enrollment.learner;

  const name = getLearnerName(enrollment);

  const completed =
    progressResource.data?.credits?.completed ??
    enrollment.practicalCredits?.completed ??
    0;

  const total =
    progressResource.data?.credits?.totalCredits ??
    enrollment.practicalCredits?.total ??
    0;

  return (
    <DetailsDialog
      title="Learner profile"
      description={getCourseName(enrollment)}
      onClose={onClose}
    >

      {/* PROFILE INFORMATION */}

      <div className="flex items-start gap-4">

        <LearnerAvatar
          name={name}
          large
        />

        <div className="min-w-0 flex-1">

          <h3 className="break-words font-heading text-2xl font-bold">
            {name}
          </h3>

          <p className="mt-1 break-all text-xs text-[#6B7280]">
            {enrollment.enrollmentNumber}
          </p>

          <div className="mt-3 flex flex-wrap gap-3 text-xs text-[#525866]">

            {learner?.phone && (
              <span className="flex items-center gap-1.5">
                <Phone size={14} />

                +91 {learner.phone}
              </span>
            )}

            {learner?.email && (
              <span className="flex min-w-0 items-center gap-1.5">
                <Mail size={14} />

                <span className="break-all">
                  {learner.email}
                </span>
              </span>
            )}

          </div>

        </div>

        <StatusBadge status={enrollment.status} />

      </div>

      <GearProgress
        completed={completed}
        total={total}
      />

      {/* LESSON STATISTICS */}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">

        {[
          [
            "Available lessons",
            enrollment.practicalCredits?.available || 0,
          ],
          [
            "Reserved lessons",
            enrollment.practicalCredits?.reserved || 0,
          ],
          [
            "Completed lessons",
            completed,
          ],
          [
            "Simulator completed",
            enrollment.simulatorCredits?.completed || 0,
          ],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl border border-[#E5E7EB] p-3"
          >

            <p className="text-xs text-[#6B7280]">
              {label}
            </p>

            <p className="mt-2 font-heading text-xl font-bold">
              {value}
            </p>

          </div>
        ))}

      </div>

      {/* REAL PROGRESS API */}

      {progressResource.error ? (
        <ErrorState
          message={progressResource.error}
          onRetry={progressResource.refresh}
        />
      ) : progressResource.loading ? (
        <div
          role="status"
          className="rounded-xl bg-[#F8F9FB] p-4 text-sm text-[#6B7280]"
        >
          Loading instructor assessments...
        </div>
      ) : (
        <SkillsPanel summary={progressResource.data} />
      )}

      {/* REAL PAYMENT INFORMATION */}

      <LearnerPaymentPanel enrollment={enrollment} />

      {/* REAL RTO API */}

      {licenceResource.error ? (
        <ErrorState
          message={licenceResource.error}
          onRetry={licenceResource.refresh}
        />
      ) : licenceResource.loading ? (
        <div
          role="status"
          className="rounded-xl bg-[#F8F9FB] p-4 text-sm text-[#6B7280]"
        >
          Loading licence information...
        </div>
      ) : (
        <LicencePanel record={licenceResource.data} />
      )}

    </DetailsDialog>
  );
}

// =====================================
// MAIN LEARNERS PAGE
// =====================================

const PAGE_SIZE = 12;

export default function Learners() {
  const resource = useApiResource(
    getEnrollmentDirectory
  );

  const [search, setSearch] = useState("");

  const [status, setStatus] = useState("all");

  const [courseFilter, setCourseFilter] = useState("all");

  const [page, setPage] = useState(1);

  const [selected, setSelected] = useState(null);

  const enrollments = resource.data || [];

  const courseNames = useMemo(
    () =>
      [...new Set(
        (resource.data || []).map(getCourseName)
      )].sort(),
    [resource.data]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return (resource.data || []).filter((enrollment) => {
      const learner = enrollment.learner;

      const haystack = [
        getLearnerName(enrollment),
        learner?.email,
        learner?.phone,
        getCourseName(enrollment),
        enrollment.enrollmentNumber,
        enrollment.pickupAddress,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        (!query || haystack.includes(query)) &&
        (
          status === "all" ||
          enrollment.status === status
        ) &&
        (
          courseFilter === "all" ||
          getCourseName(enrollment) === courseFilter
        )
      );
    });

  }, [
    resource.data,
    search,
    status,
    courseFilter,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const uniqueLearners = new Set(
    enrollments
      .map((item) => item.learnerId)
      .filter(Boolean)
  ).size;

  const profileEnrollment = enrollments.find(
    (item) => item.id === selected
  );

  return (
    <AnimatedPage>

      <PageHeader
        title="Learners"
        description="Track enrolled learners, driving skills, training progress and licence information."
      >

        <Link
          to="/enquiries"
          className={secondaryButton}
        >
          Admissions
          <ArrowRight size={16} />
        </Link>

        <button
          type="button"
          onClick={resource.refresh}
          disabled={resource.loading}
          className={primaryButton}
        >
          <RefreshCw size={17} />

          Refresh
        </button>

      </PageHeader>

      {/* STATISTICS */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <StatCard
          title="Enrolled learners"
          value={resource.data ? uniqueLearners : null}
          icon={UsersRound}
        />

        <StatCard
          title="Active enrollments"
          value={
            resource.data
              ? enrollments.filter(
                  (item) => item.status === "active"
                ).length
              : null
          }
          icon={BookOpen}
        />

        <StatCard
          title="Completed enrollments"
          value={
            resource.data
              ? enrollments.filter(
                  (item) => item.status === "completed"
                ).length
              : null
          }
          icon={GraduationCap}
        />

        <StatCard
          title="Accounts with dues"
          value={
            resource.data
              ? enrollments.filter(
                  (item) =>
                    item.status !== "cancelled" &&
                    getDuePaise(item) > 0
                ).length
              : null
          }
          icon={Wallet}
        />

      </div>

      {/* SEARCH AND FILTERS */}

      <div className="flex flex-col gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 lg:flex-row">

        <div className="relative flex-1">

          <Search
            size={19}
            className="pointer-events-none absolute left-3 top-3 text-[#9CA3AF]"
          />

          <input
            type="search"
            aria-label="Search enrolled learners"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search learners, phone or enrollment"
            className={`${inputClass} pl-10`}
          />

        </div>

        <select
          aria-label="Filter course"
          value={courseFilter}
          onChange={(event) => {
            setCourseFilter(event.target.value);
            setPage(1);
          }}
          className={`${inputClass} lg:max-w-[200px]`}
        >

          <option value="all">All courses</option>

          {courseNames.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}

        </select>

        <select
          aria-label="Filter enrollment status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className={`${inputClass} lg:max-w-[190px]`}
        >

          <option value="all">All statuses</option>

          {ENROLLMENT_STATUSES.map((item) => (
            <option
              key={item.value}
              value={item.value}
            >
              {item.label}
            </option>
          ))}

        </select>

      </div>

      <p className="text-xs text-[#6B7280]">
        Each card represents one enrollment. A learner can
        be enrolled in more than one course.
      </p>

      {/* LIVE DATA */}

      {resource.error ? (
        <ErrorState
          message={resource.error}
          onRetry={resource.refresh}
        />
      ) : resource.loading ? (
        <LoadingCards />
      ) : visible.length === 0 ? (
        <EmptyState
          title="No enrollments found"
          description="Complete an admission from the Enquiries module, or change your search filters."
        >

          <Link
            to="/enquiries"
            className={primaryButton}
          >
            Manage admissions
          </Link>

        </EmptyState>
      ) : (
        <>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">

            {visible.map((enrollment) => (
              <LearnerCard
                key={enrollment.id}
                enrollment={enrollment}
                onSelect={(item) => setSelected(item.id)}
              />
            ))}

          </div>

          <Pagination
            page={currentPage}
            totalPages={totalPages}
            onChange={setPage}
          />

        </>
      )}

      {/* LEARNER DETAILS */}

      {profileEnrollment && (
        <LearnerProfile
          key={profileEnrollment.id}
          enrollment={profileEnrollment}
          onClose={() => setSelected(null)}
        />
      )}

    </AnimatedPage>
  );
}