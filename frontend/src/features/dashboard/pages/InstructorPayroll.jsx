import {
  useCallback,
  useState,
} from "react";

import {
  Wallet,
  IndianRupee,
  Clock3,
  ClipboardList,
  UsersRound,
  Plus,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  FileText,
  X,
} from "lucide-react";

import {
  motion,
  useReducedMotion,
} from "motion/react";

import {
  getAuthSession,
} from "../../auth/services/api.js";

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
} from "../../operations/components/OperationsUI.jsx";

import PayrollDetails from "../components/PayrollDetails.jsx";

import {
  payrollId,
  payrollLabel,
  payrollPeriod,
  formatPayrollMoney,
  currentPayrollMonth,
  parsePayrollMonth,
  rupeesToPaise,
  getPayrollOptions,
  getPayrollInstructors,
  getPayrollRecords,
  getPayrollStats,
  generatePayroll,
  generateBulkPayroll,
  getMyPayrollRecords,
  getMyPayrollDashboard,
} from "../services/payrollApi.js";

// ========================================
// INSTRUCTOR NAME HELPER
// ========================================

function getInstructorName(
  instructor,
  directory
) {
  const id =
    payrollId(instructor);

  const matched =
    directory.find(
      (item) =>
        payrollId(item) === id
    );

  return (
    matched?.user?.name ||
    matched?.name ||
    instructor?.user?.name ||
    instructor?.name ||
    matched?.employeeId ||
    instructor?.employeeId ||
    "Instructor"
  );
}

// ========================================
// GENERATE PAYROLL FORM
// ========================================

function GeneratePayrollForm({
  instructors,
  period,
  onClose,
  onGenerated,
}) {
  const [mode, setMode] =
    useState("single");

  const [
    instructorId,
    setInstructorId,
  ] = useState("");

  const [selected, setSelected] =
    useState([]);

  const [hourlyRate, setHourlyRate] =
    useState("");

  const [remarks, setRemarks] =
    useState("");

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  const [bulkResult, setBulkResult] =
    useState(null);

  function selectInstructor(id) {
    setSelected((previous) =>
      previous.includes(id)
        ? previous.filter(
            (item) => item !== id
          )
        : [...previous, id]
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;

    setError("");
    setBulkResult(null);

    try {
      const {
        month,
        year,
      } = parsePayrollMonth(period);

      if (
        period > currentPayrollMonth()
      ) {
        throw new Error(
          "Future payroll cannot be generated."
        );
      }

      if (
        mode === "single" &&
        !instructorId
      ) {
        throw new Error(
          "Select an instructor."
        );
      }

      if (
        mode === "bulk" &&
        (
          !selected.length ||
          selected.length > 100
        )
      ) {
        throw new Error(
          "Select between 1 and 100 instructors."
        );
      }

      const payload = {
        month,
        year,
      };

      if (
        mode === "single" &&
        hourlyRate.trim()
      ) {
        payload.hourlyRatePaise =
          rupeesToPaise(
            hourlyRate
          );
      }

      setSaving(true);

      if (mode === "single") {
        await generatePayroll({
          ...payload,

          instructorId,

          remarks:
            remarks.trim(),
        });

        onGenerated(
          "Monthly payroll generated successfully.",
          true
        );
      } else {
        const result =
          await generateBulkPayroll({
            ...payload,

            instructorIds:
              selected,
          });

        setBulkResult(result);

        const failedIds =
          (result.failed || [])
            .map(
              (item) =>
                String(item.instructorId)
            );

        setSelected(failedIds);

        onGenerated(
          result.failedCount === 0
            ? `${result.generatedCount} payroll records generated.`
            : "",
          false
        );
      }
    } catch (error) {
      setError(
        error.message ||
          "Unable to generate payroll."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <PortalCard
      title="Generate monthly payroll"
      description="Salary is calculated by the backend using completed lesson hours."
    >
      <form
        onSubmit={handleSubmit}
        className="space-y-5"
      >
        <fieldset
          disabled={saving}
          className="space-y-5"
        >
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                setMode("single")
              }
              className={
                mode === "single"
                  ? primaryButton
                  : secondaryButton
              }
            >
              Single instructor
            </button>

            <button
              type="button"
              onClick={() =>
                setMode("bulk")
              }
              className={
                mode === "bulk"
                  ? primaryButton
                  : secondaryButton
              }
            >
              Bulk generation
            </button>
          </div>

          <div className="rounded-xl bg-[#F6F7F9] p-4">
            <p className="text-xs text-[#6B7280]">
              Selected payroll month
            </p>

            <p className="mt-1 font-heading font-semibold">
              {payrollPeriod(
                parsePayrollMonth(period).month,
                parsePayrollMonth(period).year
              )}
            </p>
          </div>

          {mode === "single" ? (
            <>
              <PortalField label="Instructor">
                <select
                  required
                  value={instructorId}
                  onChange={(event) => {
                    setInstructorId(
                      event.target.value
                    );

                    setHourlyRate("");
                  }}
                  className={inputClass}
                >
                  <option value="">
                    Select instructor
                  </option>

                  {instructors.map(
                    (instructor) => (
                      <option
                        key={
                          payrollId(instructor)
                        }
                        value={
                          payrollId(instructor)
                        }
                      >
                        {getInstructorName(
                          instructor,
                          instructors
                        )}

                        {" · "}

                        {instructor.employeeId ||
                          "Instructor"}
                      </option>
                    )
                  )}
                </select>
              </PortalField>

              <PortalField label="Override hourly rate in rupees (optional)">
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={hourlyRate}
                  onChange={(event) =>
                    setHourlyRate(
                      event.target.value
                    )
                  }
                  placeholder="Leave blank to use existing hourly rate"
                  className={inputClass}
                />
              </PortalField>

              <PortalField label="Remarks">
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={remarks}
                  onChange={(event) =>
                    setRemarks(
                      event.target.value
                    )
                  }
                  className={inputClass}
                />
              </PortalField>
            </>
          ) : (
            <div>
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="text-sm font-semibold">
                  Select instructors
                </p>

                <span className="text-xs text-[#6B7280]">
                  {selected.length}
                  {" "}
                  selected
                </span>
              </div>

              <div className="max-h-72 space-y-2 overflow-y-auto rounded-xl border border-[#E5E7EB] p-2">
                {instructors.map(
                  (instructor) => {
                    const id =
                      payrollId(instructor);

                    return (
                      <label
                        key={id}
                        className="flex cursor-pointer items-center gap-3 rounded-lg p-3 transition hover:bg-[#F6F7F9]"
                      >
                        <input
                          type="checkbox"
                          checked={
                            selected.includes(id)
                          }
                          disabled={
                            selected.length >= 100 &&
                            !selected.includes(id)
                          }
                          onChange={() =>
                            selectInstructor(id)
                          }
                          className="h-4 w-4 accent-[#FFB800]"
                        />

                        <div className="flex-1">
                          <p className="text-sm font-medium">
                            {getInstructorName(
                              instructor,
                              instructors
                            )}
                          </p>

                          <p className="mt-1 text-xs text-[#6B7280]">
                            {instructor.employeeId}

                            {" · "}

                            {formatPayrollMoney(
                              instructor.hourlyRatePaise
                            )}
                            /hour
                          </p>
                        </div>
                      </label>
                    );
                  }
                )}
              </div>

              <p className="mt-3 text-xs leading-5 text-[#6B7280]">
                Bulk generation uses the stored
                hourly rate of each instructor.
                Existing monthly records cannot
                be generated twice.
              </p>
            </div>
          )}
        </fieldset>

        <PortalMessage
          message={error}
        />

        {bulkResult && (
          <div className="space-y-3">
            <PortalMessage
              success={
                bulkResult.failedCount === 0
              }
              message={`${bulkResult.generatedCount} generated, ${bulkResult.failedCount} failed.`}
            />

            {bulkResult.failed?.map(
              (failed) => (
                <div
                  key={failed.instructorId}
                  className="rounded-xl border border-[#E5484D]/20 bg-[#E5484D]/5 p-3 text-xs text-[#E5484D]"
                >
                  <p className="font-semibold">
                    {getInstructorName(
                      failed.instructorId,
                      instructors
                    )}
                  </p>

                  <p className="mt-1">
                    {failed.reason}
                  </p>
                </div>
              )
            )}
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className={secondaryButton}
          >
            <X size={17} />

            Close
          </button>

          <button
            type="submit"
            disabled={
              saving ||
              !instructors.length
            }
            className={primaryButton}
          >
            <Plus size={17} />

            {saving
              ? "Generating..."
              : "Generate payroll"}
          </button>
        </div>
      </form>
    </PortalCard>
  );
}

// ========================================
// PAYROLL RECORD CARD
// ========================================

function PayrollRecord({
  record,
  name,
  onSelect,
}) {
  return (
    <AnimatedRecord className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#F3F4F6]">
          <Wallet size={23} />
        </div>

        <PortalBadge
          status={record.status}
        />
      </div>

      <h3 className="mt-4 font-heading font-semibold">
        {name}
      </h3>

      <p className="mt-1 text-xs text-[#6B7280]">
        {payrollPeriod(
          record.month,
          record.year
        )}
      </p>

      <div className="mt-5 rounded-xl bg-[#F6F7F9] p-4">
        <p className="text-xs text-[#6B7280]">
          Net salary
        </p>

        <p className="mt-2 font-heading text-2xl font-bold">
          {formatPayrollMoney(
            record.netSalaryPaise
          )}
        </p>
      </div>

      <div className="my-5 space-y-3 text-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[#6B7280]">
            Completed lessons
          </span>

          <span className="font-semibold">
            {
              record.lessonSummary
                ?.completedLessons ?? "—"
            }
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-[#6B7280]">
            Working hours
          </span>

          <span className="font-semibold">
            {record.lessonSummary
              ?.totalWorkingMinutes != null
              ? Number(
                  (
                    record.lessonSummary
                      .totalWorkingMinutes /
                    60
                  ).toFixed(2)
                )
              : "—"}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onSelect}
        className={`w-full ${secondaryButton}`}
      >
        View payroll

        <ArrowRight size={16} />
      </button>
    </AnimatedRecord>
  );
}

// ========================================
// PAYROLL STATUS OVERVIEW
// ========================================

function PayrollStatusOverview({
  stats,
}) {
  const reducedMotion =
    useReducedMotion();

  if (!stats) return null;

  const groups = [
    {
      label: "Draft",
      count: stats.draftCount,
      color: "bg-[#9CA3AF]",
    },
    {
      label: "Approved",
      count: stats.approvedCount,
      color: "bg-[#16181D]",
    },
    {
      label: "Paid",
      count: stats.paidCount,
      color: "bg-[#1FA971]",
    },
    {
      label: "Cancelled",
      count: stats.cancelledCount,
      color: "bg-[#E5484D]",
    },
  ];

  return (
    <PortalCard
      title="Payroll progress"
      description="Distribution of monthly payroll records"
    >
      <div className="space-y-4">
        {groups.map((group) => (
          <div key={group.label}>
            <div className="mb-2 flex items-center justify-between gap-3 text-sm">
              <span className="text-[#6B7280]">
                {group.label}
              </span>

              <span className="font-semibold">
                {group.count ?? "—"}
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-[#E5E7EB]">
              <motion.div
                initial={false}
                animate={{
                  width: `${
                    stats.totalPayrolls > 0
                      ? (
                          group.count /
                          stats.totalPayrolls
                        ) * 100
                      : 0
                  }%`,
                }}
                transition={{
                  duration:
                    reducedMotion ? 0 : 0.24,
                }}
                className={`h-full rounded-full ${group.color}`}
              />
            </div>
          </div>
        ))}
      </div>
    </PortalCard>
  );
}

// ========================================
// OWNER / ADMIN PAYROLL
// ========================================

function StaffPayroll() {
  const [period, setPeriod] =
    useState(currentPayrollMonth);

  const [status, setStatus] =
    useState("");

  const [
    instructorFilter,
    setInstructorFilter,
  ] = useState("");

  const [page, setPage] =
    useState(1);

  const [selectedRecord, setSelectedRecord] =
    useState(null);

  const [showGenerator, setShowGenerator] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const {
    month,
    year,
  } = parsePayrollMonth(period);

  const options =
    useOperationsResource(
      getPayrollOptions
    );

  const instructorResource =
    useOperationsResource(
      getPayrollInstructors
    );

  const instructors =
    instructorResource.data || [];

  const statsLoader =
    useCallback(
      (signal) =>
        getPayrollStats(
          month,
          year,
          signal
        ),
      [month, year]
    );

  const recordsLoader =
    useCallback(
      (signal) =>
        getPayrollRecords(
          {
            month,
            year,
            page,
            status,

            instructorId:
              instructorFilter,
          },
          signal
        ),
      [
        month,
        year,
        page,
        status,
        instructorFilter,
      ]
    );

  const statsResource =
    useOperationsResource(
      statsLoader
    );

  const recordsResource =
    useOperationsResource(
      recordsLoader
    );

  const stats =
    statsResource.data;

  const records =
    recordsResource.data?.records ||
    [];

  function refreshRecords() {
    statsResource.refresh();
    recordsResource.refresh();
  }

  function refreshAll() {
    refreshRecords();

    options.refresh();

    instructorResource.refresh();
  }

  function handleGenerated(
    text,
    closeForm
  ) {
    setMessage(text);

    setPage(1);

    if (closeForm) {
      setShowGenerator(false);
    }

    refreshRecords();
  }

  const loading =
    options.loading ||
    instructorResource.loading ||
    statsResource.loading ||
    recordsResource.loading;

  return (
    <OperationsPage
      title="Instructor Payroll Management"
      description="Generate monthly salaries, review working hours and manage payment records."
      loading={loading}
      onRefresh={refreshAll}
    >
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <PortalStat
          label="Total monthly salary"
          value={formatPayrollMoney(
            stats?.totalNetSalaryPaise
          )}
          icon={Wallet}
        />

        <PortalStat
          label="Paid salary"
          value={formatPayrollMoney(
            stats?.totalPaidPaise
          )}
          icon={CheckCircle2}
        />

        <PortalStat
          label="Approved unpaid salary"
          value={formatPayrollMoney(
            stats?.totalOutstandingPaise
          )}
          icon={IndianRupee}
        />

        <PortalStat
          label="Draft salary"
          value={formatPayrollMoney(
            stats?.totalDraftSalaryPaise
          )}
          icon={Clock3}
        />
      </div>

      <PortalMessage
        message={message}
        success
      />

      <PortalMessage
        message={options.error}
      />

      <PortalMessage
        message={instructorResource.error}
      />

      <PortalMessage
        message={statsResource.error}
      />

      <PortalMessage
        message={recordsResource.error}
      />

      {/* Monthly filter */}

      <PortalCard title="Payroll period">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <PortalField label="Month">
            <input
              type="month"
              min="2000-01"
              max={currentPayrollMonth()}
              value={period}
              disabled={
                showGenerator ||
                Boolean(selectedRecord)
              }
              onChange={(event) => {
                const value =
                  event.target.value;

                if (
                  value &&
                  value <= currentPayrollMonth()
                ) {
                  setPeriod(value);
                  setPage(1);
                  setMessage("");
                }
              }}
              className={inputClass}
            />
          </PortalField>

          <PortalField label="Payroll status">
            <select
              value={status}
              disabled={
                showGenerator ||
                Boolean(selectedRecord)
              }
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className={inputClass}
            >
              <option value="">
                All statuses
              </option>

              {(options.data?.statuses || [])
                .map((item) => (
                  <option
                    key={item}
                    value={item}
                  >
                    {payrollLabel(item)}
                  </option>
                ))}
            </select>
          </PortalField>

          <PortalField label="Instructor">
            <select
              value={instructorFilter}
              disabled={
                instructorResource.loading ||
                showGenerator ||
                Boolean(selectedRecord)
              }
              onChange={(event) => {
                setInstructorFilter(
                  event.target.value
                );

                setPage(1);
              }}
              className={inputClass}
            >
              <option value="">
                All instructors
              </option>

              {instructors.map((item) => (
                <option
                  key={payrollId(item)}
                  value={payrollId(item)}
                >
                  {getInstructorName(
                    item,
                    instructors
                  )}
                </option>
              ))}
            </select>
          </PortalField>

          <div className="flex items-end">
            <button
              type="button"
              disabled={
                instructorResource.loading ||
                !instructors.length ||
                Boolean(selectedRecord)
              }
              onClick={() => {
                setMessage("");
                setShowGenerator(true);
              }}
              className={`w-full ${primaryButton}`}
            >
              <Plus size={18} />

              Generate payroll
            </button>
          </div>
        </div>

        <p className="mt-4 text-xs text-[#6B7280]">
          Summary cards represent the entire
          selected month. Instructor and status
          filters apply to the records below.
        </p>
      </PortalCard>

      {showGenerator ? (
        <GeneratePayrollForm
          key={period}
          instructors={instructors}
          period={period}
          onClose={() =>
            setShowGenerator(false)
          }
          onGenerated={handleGenerated}
        />
      ) : selectedRecord ? (
        <PayrollDetails
          key={selectedRecord.id}
          id={selectedRecord.id}
          instructorName={
            selectedRecord.name
          }
          staff
          options={options.data}
          onClose={() =>
            setSelectedRecord(null)
          }
          onChanged={refreshRecords}
        />
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-2">
            <PayrollStatusOverview
              stats={stats}
            />

            <PortalCard
              title="Monthly work summary"
              description="Backend-calculated lesson and training totals"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <PortalStat
                  label="Payroll records"
                  value={stats?.totalPayrolls}
                  icon={ClipboardList}
                />

                <PortalStat
                  label="Completed lessons"
                  value={
                    stats?.totalCompletedLessons
                  }
                  icon={CalendarDays}
                />

                <PortalStat
                  label="Working hours"
                  value={
                    stats?.totalWorkingHours
                  }
                  icon={Clock3}
                />

                <PortalStat
                  label="Paid payroll records"
                  value={stats?.paidCount}
                  icon={UsersRound}
                />
              </div>
            </PortalCard>
          </div>

          <PortalCard title="Monthly payroll records">
            {recordsResource.loading ? (
              <PortalLoading />
            ) : recordsResource.error ? null
              : !records.length ? (
                <PortalEmpty message="No payroll records match this period and filter." />
              ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {records.map((record) => {
                    const name =
                      getInstructorName(
                        record.instructor,
                        instructors
                      );

                    return (
                      <PayrollRecord
                        key={payrollId(record)}
                        record={record}
                        name={name}
                        onSelect={() =>
                          setSelectedRecord({
                            id: payrollId(record),

                            name,
                          })
                        }
                      />
                    );
                  })}
                </div>
              )}

            {recordsResource.data && (
              <OperationsPagination
                page={page}
                pagination={
                  recordsResource.data
                    .pagination
                }
                onChange={setPage}
              />
            )}
          </PortalCard>
        </>
      )}
    </OperationsPage>
  );
}

// ========================================
// INSTRUCTOR PERSONAL SALARY DASHBOARD
// ========================================

function PersonalPayroll() {
  const user =
    getAuthSession();

  const [page, setPage] =
    useState(1);

  const [
    selectedRecord,
    setSelectedRecord,
  ] = useState("");

  const dashboard =
    useOperationsResource(
      getMyPayrollDashboard
    );

  const loader =
    useCallback(
      (signal) =>
        getMyPayrollRecords(
          page,
          signal
        ),
      [page]
    );

  const history =
    useOperationsResource(loader);

  const current =
    dashboard.data?.currentMonth;

  const lifetime =
    dashboard.data?.lifetimeSummary;

  function refreshAll() {
    dashboard.refresh();
    history.refresh();
  }

  return (
    <OperationsPage
      title="My salary"
      description="View your approved salary records, payment history and current monthly earnings estimate."
      loading={
        dashboard.loading ||
        history.loading
      }
      onRefresh={refreshAll}
    >
      <PortalMessage
        message={dashboard.error}
      />

      <PortalMessage
        message={history.error}
      />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <PortalStat
          label="Estimated current month salary"
          value={formatPayrollMoney(
            current?.estimatedSalaryPaise
          )}
          icon={Wallet}
        />

        <PortalStat
          label="Lifetime received"
          value={formatPayrollMoney(
            lifetime?.totalReceivedPaise
          )}
          icon={CheckCircle2}
        />

        <PortalStat
          label="Approved pending salary"
          value={formatPayrollMoney(
            lifetime?.totalPendingPaise
          )}
          icon={Clock3}
        />

        <PortalStat
          label="Current month working hours"
          value={
            current?.totalWorkingHours
          }
          icon={CalendarDays}
        />
      </div>

      {dashboard.loading ? (
        <PortalLoading />
      ) : current && (
        <PortalCard
          title="Current month estimate"
          description={
            payrollPeriod(
              current.month,
              current.year
            )
          }
        >
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <PortalStat
              label="Completed lessons"
              value={current.completedLessons}
              icon={ClipboardList}
            />

            <PortalStat
              label="Working days"
              value={current.workingDays}
              icon={CalendarDays}
            />

            <PortalStat
              label="Hourly rate"
              value={formatPayrollMoney(
                current.hourlyRatePaise
              )}
              icon={IndianRupee}
            />

            <PortalStat
              label="Paid months · Lifetime"
              value={lifetime?.totalPaidMonths}
              icon={FileText}
            />
          </div>

          <p className="mt-5 text-xs leading-6 text-[#6B7280]">
            This amount is an estimate based on
            completed lesson hours. Final salary
            may include bonuses, incentives or
            deductions once payroll is approved.
          </p>
        </PortalCard>
      )}

      {selectedRecord ? (
        <PayrollDetails
          key={selectedRecord}
          id={selectedRecord}
          instructorName={user?.name}
          staff={false}
          onClose={() =>
            setSelectedRecord("")
          }
        />
      ) : (
        <PortalCard
          title="My salary history"
          description="Approved and paid monthly salary records"
        >
          {history.loading ? (
            <PortalLoading />
          ) : history.error ? null
            : !history.data?.records?.length ? (
              <PortalEmpty message="No approved or paid salary records yet." />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {history.data.records.map(
                  (record) => (
                    <PayrollRecord
                      key={payrollId(record)}
                      record={record}
                      name={
                        user?.name ||
                        "My payroll"
                      }
                      onSelect={() =>
                        setSelectedRecord(
                          payrollId(record)
                        )
                      }
                    />
                  )
                )}
              </div>
            )}

          {history.data && (
            <OperationsPagination
              page={page}
              pagination={
                history.data.pagination
              }
              onChange={setPage}
            />
          )}
        </PortalCard>
      )}
    </OperationsPage>
  );
}

// ========================================
// ROLE-BASED PAGE ENTRY
// ========================================

export default function InstructorPayroll() {
  const role =
    getAuthSession()?.role;

  if (role === "instructor") {
    return <PersonalPayroll />;
  }

  if (
    ["owner", "admin"].includes(role)
  ) {
    return <StaffPayroll />;
  }

  return (
    <PortalEmpty message="You do not have access to payroll records." />
  );
}