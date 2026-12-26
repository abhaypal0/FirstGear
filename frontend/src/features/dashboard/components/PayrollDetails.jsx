import {
  useCallback,
  useState,
} from "react";

import {
  CalendarCheck,
  ClipboardCheck,
  CreditCard,
  RefreshCw,
  Plus,
  Trash2,
  X,
  Edit3,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

import {
  PortalCard,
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
  AnimatedRecord,
  useOperationsResource,
} from "../../operations/components/OperationsUI.jsx";

import {
  payrollId,
  payrollLabel,
  payrollPeriod,
  payrollDate,
  formatPayrollMoney,
  rupeesToPaise,
  getPayrollDetails,
  updatePayroll,
  recalculatePayroll,
  updatePayrollAttendance,
  addPayrollAdjustment,
  removePayrollAdjustment,
  approvePayroll,
  reopenPayroll,
  recordSalaryPayment,
  cancelPayroll,
  restorePayroll,
} from "../services/payrollApi.js";

// ========================================
// METRIC
// ========================================

function Metric({
  label,
  value,
}) {
  return (
    <div className="rounded-xl bg-[#F6F7F9] p-4">
      <p className="text-xs text-[#6B7280]">
        {label}
      </p>

      <p className="mt-2 break-words font-heading text-xl font-semibold">
        {value ?? "—"}
      </p>
    </div>
  );
}

// ========================================
// SALARY BREAKDOWN
// ========================================

function SalaryBreakdown({
  record,
}) {
  const rows = [
    {
      label: "Hourly rate",
      value: record.hourlyRatePaise,
    },
    {
      label: "Base salary",
      value: record.baseSalaryPaise,
    },
    {
      label: "Bonus",
      value: record.totalBonusPaise,
      success: true,
    },
    {
      label: "Incentives",
      value: record.totalIncentivePaise,
      success: true,
    },
    {
      label: "Gross salary",
      value: record.grossSalaryPaise,
    },
    {
      label: "Deductions",
      value: record.totalDeductionPaise,
      warning: true,
    },
  ];

  return (
    <div className="rounded-2xl border border-[#E5E7EB] p-5">
      <h3 className="font-heading font-semibold">
        Salary breakdown
      </h3>

      <div className="mt-5 space-y-4">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-3"
          >
            <p className="text-sm text-[#6B7280]">
              {row.label}
            </p>

            <p
              className={`text-sm font-semibold ${
                row.success
                  ? "text-[#146C48]"
                  : row.warning &&
                      row.value > 0
                    ? "text-[#E5484D]"
                    : "text-[#16181D]"
              }`}
            >
              {formatPayrollMoney(
                row.value
              )}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#16181D] p-4 text-white">
        <p className="text-sm text-white/65">
          Net salary
        </p>

        <p className="font-heading text-2xl font-bold">
          {formatPayrollMoney(
            record.netSalaryPaise
          )}
        </p>
      </div>
    </div>
  );
}

// ========================================
// PAYROLL MUTATION FORM
// ========================================

function PayrollActionForm({
  action,
  record,
  options,
  busy,
  onSubmit,
  onCancel,
}) {
  const [form, setForm] = useState({
    hourlyRate:
      String(
        (record.hourlyRatePaise || 0) /
          100
      ),

    remarks:
      record.remarks || "",

    approvedLeaveDays:
      String(
        record.attendanceSummary
          ?.approvedLeaveDays ?? 0
      ),

    weeklyOffDays:
      String(
        record.attendanceSummary
          ?.weeklyOffDays ?? 0
      ),

    adjustmentType:
      options?.adjustmentTypes?.[0] ||
      "",

    amount: "",

    reason: "",

    paymentMethod:
      options?.paymentMethods?.[0] ||
      "",

    reference: "",

    confirmed: false,
  });

  const [error, setError] =
    useState("");

  const titles = {
    edit: "Edit payroll details",
    attendance: "Update attendance",
    adjustment: "Add salary adjustment",
    payment: "Record salary payment",
    cancel: "Cancel payroll",
    reopen: "Reopen payroll",
  };

  function setField(
    name,
    value
  ) {
    setForm((previous) => ({
      ...previous,

      [name]: value,
    }));

    setError("");
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (busy) return;

    setError("");

    const id =
      payrollId(record);

    try {
      if (action === "edit") {
        const hourlyRatePaise =
          rupeesToPaise(
            form.hourlyRate
          );

        onSubmit(
          () =>
            updatePayroll(id, {
              hourlyRatePaise,

              remarks:
                form.remarks.trim(),
            }),

          "Payroll updated successfully."
        );

        return;
      }

      if (action === "attendance") {
        if (
          form.approvedLeaveDays === "" ||
          form.weeklyOffDays === ""
        ) {
          throw new Error(
            "Enter approved leave days and weekly off days."
          );
        }

        const leaves =
          Number(
            form.approvedLeaveDays
          );

        const weeklyOffs =
          Number(
            form.weeklyOffDays
          );

        const daysInMonth =
          new Date(
            Date.UTC(
              record.year,
              record.month,
              0
            )
          ).getUTCDate();

        const workingDays =
          record.attendanceSummary
            ?.workingDays || 0;

        if (
          !Number.isInteger(leaves) ||
          !Number.isInteger(weeklyOffs) ||
          leaves < 0 ||
          weeklyOffs < 0 ||
          workingDays + leaves + weeklyOffs >
            daysInMonth
        ) {
          throw new Error(
            "Total attendance days cannot exceed the number of days in the month."
          );
        }

        onSubmit(
          () =>
            updatePayrollAttendance(
              id,
              {
                approvedLeaveDays: leaves,

                weeklyOffDays: weeklyOffs,
              }
            ),

          "Attendance updated successfully."
        );

        return;
      }

      if (action === "adjustment") {
        const amountPaise =
          rupeesToPaise(
            form.amount
          );

        if (!form.reason.trim()) {
          throw new Error(
            "Enter a reason for this adjustment."
          );
        }

        if (
          !options?.adjustmentTypes?.includes(
            form.adjustmentType
          )
        ) {
          throw new Error(
            "Select a valid adjustment type."
          );
        }

        if (
          form.adjustmentType ===
            "deduction" &&
          amountPaise >
            record.netSalaryPaise
        ) {
          throw new Error(
            "Deduction exceeds available salary."
          );
        }

        onSubmit(
          () =>
            addPayrollAdjustment(id, {
              type:
                form.adjustmentType,

              amountPaise,

              reason:
                form.reason.trim(),
            }),

          "Salary adjustment added."
        );

        return;
      }

      if (action === "payment") {
        if (
          !options?.paymentMethods?.includes(
            form.paymentMethod
          )
        ) {
          throw new Error(
            "Select a valid payment method."
          );
        }

        if (
          form.paymentMethod !== "cash" &&
          !form.reference.trim()
        ) {
          throw new Error(
            "Transaction reference is required."
          );
        }

        if (!form.confirmed) {
          throw new Error(
            "Confirm that the salary payment has already been made."
          );
        }

        onSubmit(
          () =>
            recordSalaryPayment(id, {
              amountPaise:
                record.netSalaryPaise,

              paymentMethod:
                form.paymentMethod,

              transactionReference:
                form.reference.trim(),
            }),

          "Salary payment recorded successfully."
        );

        return;
      }

      if (
        action === "cancel" ||
        action === "reopen"
      ) {
        if (!form.reason.trim()) {
          throw new Error(
            "Enter a reason."
          );
        }

        if (action === "cancel") {
          onSubmit(
            () =>
              cancelPayroll(
                id,
                form.reason.trim()
              ),

            "Payroll cancelled."
          );
        } else {
          onSubmit(
            () =>
              reopenPayroll(
                id,
                form.reason.trim()
              ),

            "Payroll reopened successfully."
          );
        }
      }
    } catch (err) {
      setError(
        err.message ||
          "Please check the form."
      );
    }
  }

  return (
    <AnimatedRecord className="rounded-2xl border border-[#E5E7EB] bg-[#F8F9FB] p-5">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h3 className="font-heading font-semibold">
          {titles[action]}
        </h3>

        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          aria-label="Close action form"
          className="rounded-lg p-2 hover:bg-white disabled:opacity-50"
        >
          <X size={18} />
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        <fieldset
          disabled={busy}
          className="space-y-4"
        >
          {action === "edit" && (
            <>
              <PortalField label="Hourly rate in rupees">
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.hourlyRate}
                  onChange={(event) =>
                    setField(
                      "hourlyRate",
                      event.target.value
                    )
                  }
                  className={inputClass}
                />
              </PortalField>

              <PortalField label="Remarks">
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={form.remarks}
                  onChange={(event) =>
                    setField(
                      "remarks",
                      event.target.value
                    )
                  }
                  className={inputClass}
                />
              </PortalField>
            </>
          )}

          {action === "attendance" && (
            <>
              <Metric
                label="Working days from completed lessons"
                value={
                  record.attendanceSummary
                    ?.workingDays
                }
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <PortalField label="Approved leave days">
                  <input
                    required
                    type="number"
                    min="0"
                    max="31"
                    step="1"
                    value={
                      form.approvedLeaveDays
                    }
                    onChange={(event) =>
                      setField(
                        "approvedLeaveDays",
                        event.target.value
                      )
                    }
                    className={inputClass}
                  />
                </PortalField>

                <PortalField label="Weekly off days">
                  <input
                    required
                    type="number"
                    min="0"
                    max="31"
                    step="1"
                    value={form.weeklyOffDays}
                    onChange={(event) =>
                      setField(
                        "weeklyOffDays",
                        event.target.value
                      )
                    }
                    className={inputClass}
                  />
                </PortalField>
              </div>
            </>
          )}

          {action === "adjustment" && (
            <>
              <PortalField label="Adjustment type">
                <select
                  required
                  value={form.adjustmentType}
                  onChange={(event) =>
                    setField(
                      "adjustmentType",
                      event.target.value
                    )
                  }
                  className={inputClass}
                >
                  {(options?.adjustmentTypes || [])
                    .map((type) => (
                      <option
                        key={type}
                        value={type}
                      >
                        {payrollLabel(type)}
                      </option>
                    ))}
                </select>
              </PortalField>

              <PortalField label="Amount in rupees">
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.amount}
                  onChange={(event) =>
                    setField(
                      "amount",
                      event.target.value
                    )
                  }
                  className={inputClass}
                />
              </PortalField>
            </>
          )}

          {[
            "adjustment",
            "cancel",
            "reopen",
          ].includes(action) && (
            <PortalField label="Reason">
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
                placeholder="Enter the reason"
              />
            </PortalField>
          )}

          {action === "payment" && (
            <>
              <Metric
                label="Approved salary amount"
                value={
                  formatPayrollMoney(
                    record.netSalaryPaise
                  )
                }
              />

              <PortalField label="Payment method">
                <select
                  required
                  value={form.paymentMethod}
                  onChange={(event) =>
                    setField(
                      "paymentMethod",
                      event.target.value
                    )
                  }
                  className={inputClass}
                >
                  {(options?.paymentMethods || [])
                    .map((method) => (
                      <option
                        key={method}
                        value={method}
                      >
                        {payrollLabel(method)}
                      </option>
                    ))}
                </select>
              </PortalField>

              <PortalField
                label={
                  form.paymentMethod === "cash"
                    ? "Reference (optional)"
                    : "Transaction reference"
                }
              >
                <input
                  required={
                    form.paymentMethod !== "cash"
                  }
                  maxLength={200}
                  value={form.reference}
                  onChange={(event) =>
                    setField(
                      "reference",
                      event.target.value
                    )
                  }
                  className={inputClass}
                  placeholder="UTR / cheque / transaction reference"
                />
              </PortalField>

              <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    required
                    type="checkbox"
                    checked={form.confirmed}
                    onChange={(event) =>
                      setField(
                        "confirmed",
                        event.target.checked
                      )
                    }
                    className="mt-1 h-4 w-4 accent-[#FFB800]"
                  />

                  <span className="text-sm leading-6">
                    I confirm that this salary
                    has already been paid to the
                    instructor.
                  </span>
                </label>

                <p className="mt-3 text-xs leading-5 text-[#6B7280]">
                  This action records the payment
                  at the current server time.
                  It does not initiate a money transfer.
                </p>
              </div>
            </>
          )}
        </fieldset>

        <PortalMessage
          message={error}
        />

        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className={secondaryButton}
          >
            Close
          </button>

          <button
            type="submit"
            disabled={busy}
            className={primaryButton}
          >
            {busy
              ? "Processing..."
              : action === "payment"
                ? "Confirm payment record"
                : "Save changes"}
          </button>
        </div>
      </form>
    </AnimatedRecord>
  );
}

// ========================================
// MAIN PAYROLL DETAILS
// ========================================

export default function PayrollDetails({
  id,
  instructorName,
  staff,
  options,
  onClose,
  onChanged,
}) {
  const [action, setAction] =
    useState("");

  const [busy, setBusy] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  const loader =
    useCallback(
      (signal) =>
        getPayrollDetails(
          id,
          signal
        ),
      [id]
    );

  const {
    data: record,
    loading,
    error: loadError,
    refresh,
  } = useOperationsResource(loader);

  async function mutate(
    request,
    successMessage
  ) {
    if (busy) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      await request();

      setAction("");
      setMessage(successMessage);

      refresh();

      onChanged?.();
    } catch (error) {
      setError(
        error.message ||
          "Unable to update payroll."
      );

      if (error.status === 409) {
        setAction("");
        refresh();
        onChanged?.();
      }
    } finally {
      setBusy(false);
    }
  }

  function confirmAction(
    confirmation,
    request,
    successMessage
  ) {
    if (
      !window.confirm(confirmation)
    ) {
      return;
    }

    mutate(
      request,
      successMessage
    );
  }

  const draft =
    record?.status === "draft";

  const approved =
    record?.status === "approved";

  const paid =
    record?.status === "paid";

  const cancelled =
    record?.status === "cancelled";

  const canApprove =
    Number.isFinite(
      new Date(
        record?.periodEnd
      ).getTime()
    ) &&
    new Date(
      record.periodEnd
    ).getTime() <= Date.now();

  const minutes =
    record?.lessonSummary
      ?.totalWorkingMinutes;

  const workingHours =
    minutes === undefined
      ? "—"
      : Number(
          (minutes / 60).toFixed(2)
        );

  return (
    <PortalCard
      title="Payroll details"
      description={
        record
          ? `${instructorName || record.instructor?.employeeId || "Instructor"} · ${payrollPeriod(record.month, record.year)}`
          : "Salary and attendance records"
      }
    >
      <div className="mb-5 flex items-center justify-between gap-3">
        {record ? (
          <PortalBadge
            status={record.status}
          />
        ) : (
          <span />
        )}

        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          className={secondaryButton}
        >
          <X size={17} />

          Close details
        </button>
      </div>

      <PortalMessage
        message={message}
        success
      />

      <PortalMessage
        message={error || loadError}
      />

      {loading ? (
        <PortalLoading />
      ) : loadError ? (
        <button
          type="button"
          onClick={refresh}
          className={secondaryButton}
        >
          <RefreshCw size={16} />

          Retry
        </button>
      ) : record ? (
        <div className="space-y-6">
          {/* Attendance metrics */}

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Metric
              label="Completed lessons"
              value={
                record.lessonSummary
                  ?.completedLessons
              }
            />

            <Metric
              label="Working hours"
              value={workingHours}
            />

            <Metric
              label="Working days"
              value={
                record.attendanceSummary
                  ?.workingDays
              }
            />

            <Metric
              label="Approved leaves"
              value={
                record.attendanceSummary
                  ?.approvedLeaveDays
              }
            />

            <Metric
              label="Weekly off days"
              value={
                record.attendanceSummary
                  ?.weeklyOffDays
              }
            />

            <Metric
              label="Total lessons"
              value={
                record.lessonSummary
                  ?.totalLessons
              }
            />

            <Metric
              label="Cancelled lessons"
              value={
                record.lessonSummary
                  ?.cancelledLessons
              }
            />

            <Metric
              label="Hourly rate"
              value={
                formatPayrollMoney(
                  record.hourlyRatePaise
                )
              }
            />
          </div>

          <SalaryBreakdown
            record={record}
          />

          {/* Adjustments */}

          <div className="rounded-2xl border border-[#E5E7EB] p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-heading font-semibold">
                Salary adjustments
              </h3>

              {staff && draft && (
                <button
                  type="button"
                  disabled={
                    busy ||
                    !options?.adjustmentTypes?.length
                  }
                  onClick={() =>
                    setAction("adjustment")
                  }
                  className={secondaryButton}
                >
                  <Plus size={16} />

                  Add adjustment
                </button>
              )}
            </div>

            {!record.adjustments?.length ? (
              <PortalEmpty message="No bonus, incentive or deduction records." />
            ) : (
              <div className="space-y-3">
                {record.adjustments.map(
                  (adjustment) => (
                    <div
                      key={
                        payrollId(adjustment)
                      }
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F6F7F9] p-4"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">
                          {payrollLabel(
                            adjustment.type
                          )}
                        </p>

                        <p className="mt-1 break-words text-xs text-[#6B7280]">
                          {adjustment.reason}
                        </p>
                      </div>

                      <p
                        className={`text-sm font-semibold ${
                          adjustment.type ===
                            "deduction"
                            ? "text-[#E5484D]"
                            : "text-[#146C48]"
                        }`}
                      >
                        {adjustment.type ===
                          "deduction"
                          ? "−"
                          : "+"}

                        {formatPayrollMoney(
                          adjustment.amountPaise
                        )}
                      </p>

                      {staff &&
                        draft && (
                          <button
                            type="button"
                            disabled={busy}
                            aria-label="Remove adjustment"
                            onClick={() =>
                              confirmAction(
                                "Remove this salary adjustment?",

                                () =>
                                  removePayrollAdjustment(
                                    id,
                                    payrollId(adjustment)
                                  ),

                                "Adjustment removed."
                              )
                            }
                            className="rounded-lg p-2 text-[#E5484D] hover:bg-[#E5484D]/10 disabled:opacity-50"
                          >
                            <Trash2 size={17} />
                          </button>
                        )}
                    </div>
                  )
                )}
              </div>
            )}
          </div>

          {/* Payment record */}

          {paid && (
            <div className="rounded-2xl border border-[#1FA971]/20 bg-[#1FA971]/5 p-5">
              <div className="flex items-center gap-2 font-semibold text-[#146C48]">
                <CheckCircle2 size={21} />

                Salary payment recorded
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Metric
                  label="Amount paid"
                  value={
                    formatPayrollMoney(
                      record.payment?.amountPaise
                    )
                  }
                />

                <Metric
                  label="Payment method"
                  value={
                    payrollLabel(
                      record.payment?.paymentMethod
                    )
                  }
                />
              </div>

              <p className="mt-4 text-sm">
                Paid at:
                {" "}
                {payrollDate(
                  record.payment?.paidAt
                )}
              </p>

              <p className="mt-2 break-words text-sm text-[#6B7280]">
                Reference:
                {" "}
                {record.payment
                  ?.transactionReference ||
                  "Not provided"}
              </p>
            </div>
          )}

          {cancelled && (
            <PortalMessage
              message={
                `Cancelled: ${
                  record.cancellation?.reason ||
                  "No reason recorded"
                }`
              }
            />
          )}

          {record.remarks && (
            <div className="rounded-xl bg-[#F6F7F9] p-4">
              <p className="text-xs font-semibold">
                Payroll remarks
              </p>

              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-[#6B7280]">
                {record.remarks}
              </p>
            </div>
          )}

          {/* Staff controls */}

          {staff && !paid && (
            <div className="space-y-4 border-t border-[#E5E7EB] pt-5">
              <div className="flex flex-wrap gap-3">
                {draft && (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        setAction("edit")
                      }
                      className={secondaryButton}
                    >
                      <Edit3 size={17} />

                      Edit salary
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        setAction("attendance")
                      }
                      className={secondaryButton}
                    >
                      <CalendarCheck size={17} />

                      Attendance
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        confirmAction(
                          "Refresh working hours and recalculate this payroll?",

                          () =>
                            recalculatePayroll(id),

                          "Payroll recalculated."
                        )
                      }
                      className={secondaryButton}
                    >
                      <RefreshCw size={17} />

                      Recalculate
                    </button>

                    <button
                      type="button"
                      disabled={
                        busy ||
                        !canApprove
                      }
                      onClick={() =>
                        confirmAction(
                          "Approve payroll? The backend will recalculate completed lesson hours before approval.",

                          () =>
                            approvePayroll(id),

                          "Payroll approved successfully."
                        )
                      }
                      className={primaryButton}
                    >
                      <ClipboardCheck size={17} />

                      Approve
                    </button>
                  </>
                )}

                {approved && (
                  <>
                    <button
                      type="button"
                      disabled={
                        busy ||
                        !options?.paymentMethods?.length
                      }
                      onClick={() =>
                        setAction("payment")
                      }
                      className={primaryButton}
                    >
                      <CreditCard size={17} />

                      Record payment
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        setAction("reopen")
                      }
                      className={secondaryButton}
                    >
                      <RotateCcw size={17} />

                      Reopen draft
                    </button>
                  </>
                )}

                {(draft || approved) && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      setAction("cancel")
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-[#E5484D]/20 px-4 py-3 text-sm font-medium text-[#E5484D] transition hover:bg-[#E5484D]/5 disabled:opacity-50"
                  >
                    <AlertTriangle size={17} />

                    Cancel payroll
                  </button>
                )}

                {cancelled && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      confirmAction(
                        "Restore this cancelled payroll as a draft?",

                        () =>
                          restorePayroll(id),

                        "Payroll restored as draft."
                      )
                    }
                    className={primaryButton}
                  >
                    <RotateCcw size={17} />

                    Restore payroll
                  </button>
                )}
              </div>

              {draft && !canApprove && (
                <p className="text-xs leading-5 text-[#6B7280]">
                  Payroll can be generated during
                  the current month, but backend
                  approval is allowed only after
                  that month ends.
                </p>
              )}
            </div>
          )}

          {/* Selected action form */}

          {staff && action && (
            <PayrollActionForm
              key={`${id}-${action}`}
              action={action}
              record={record}
              options={options}
              busy={busy}
              onSubmit={mutate}
              onCancel={() =>
                setAction("")
              }
            />
          )}
        </div>
      ) : null}
    </PortalCard>
  );
}