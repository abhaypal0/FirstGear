import {
  useCallback,
  useState,
} from "react";

import { Link } from "react-router-dom";

import {
  Bell,
  BellRing,
  CalendarCheck,
  CalendarClock,
  AlertTriangle,
  CheckCheck,
  Trash2,
  Check,
  CarFront,
  Inbox,
  MessageSquare,
  Wallet,
} from "lucide-react";

import {
  getAuthSession,
} from "../../auth/services/api.js";

import {
  PortalCard,
  PortalStat,
  PortalMessage,
  PortalLoading,
  PortalEmpty,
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
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  formatDateTime,
  displayLabel,
  recordId,
} from "../services/operationsApi.js";

// ========================================
// NOTIFICATION CONFIGURATION
// ========================================

const notificationIcons = {
  lesson_booked: CalendarCheck,
  lesson_reminder: BellRing,
  lesson_rescheduled: CalendarClock,
  lesson_cancelled: AlertTriangle,
  lesson_completed: CalendarCheck,
  lesson_reassigned: CarFront,
  disruption_consent: AlertTriangle,
  disruption_reschedule: CalendarClock,
  credit_refunded: Wallet,
  general: MessageSquare,
};

function NotificationCard({
  notification,
  busy,
  onRead,
  onDelete,
}) {
  const role = getAuthSession()?.role;

  const Icon =
    notificationIcons[notification.type] ||
    Bell;

  const highPriority =
    notification.priority === "high";

  const canOpenRescheduling = [
    "owner",
    "admin",
    "learner",
  ].includes(role);

  return (
    <AnimatedRecord
      className={`rounded-2xl border p-4 transition-colors sm:p-5 ${
        notification.isRead
          ? "border-[#E5E7EB] bg-white"
          : "border-[#FFB800]/35 bg-[#FFFCF3]"
      }`}
    >
      <div className="flex items-start gap-4">
        <div
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${
            highPriority
              ? "bg-[#E5484D]/10 text-[#E5484D]"
              : notification.type ===
                  "lesson_completed"
                ? "bg-[#1FA971]/10 text-[#1FA971]"
                : "bg-[#F3F4F6] text-[#16181D]"
          }`}
        >
          <Icon size={22} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-heading font-semibold text-[#16181D]">
              {notification.title ||
                displayLabel(notification.type)}
            </h3>

            {!notification.isRead && (
              <span className="rounded-full bg-[#FFB800]/20 px-2 py-1 text-[10px] font-semibold text-[#795900]">
                NEW
              </span>
            )}

            {highPriority && (
              <span className="rounded-full bg-[#E5484D]/10 px-2 py-1 text-[10px] font-semibold text-[#E5484D]">
                HIGH PRIORITY
              </span>
            )}
          </div>

          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#525866]">
            {notification.message}
          </p>

          <p className="mt-3 text-xs text-[#8B9099]">
            {formatDateTime(
              notification.createdAt
            )}
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {!notification.isRead && (
              <button
                type="button"
                disabled={busy}
                onClick={onRead}
                className={secondaryButton}
              >
                <Check size={15} />

                Mark as read
              </button>
            )}

            {notification.disruption &&
              canOpenRescheduling && (
                <Link
                  to="/rescheduling"
                  className={primaryButton}
                >
                  <CalendarClock size={15} />

                  View recovery options
                </Link>
              )}

            <button
              type="button"
              disabled={busy}
              onClick={onDelete}
              className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#E5484D] transition hover:bg-[#E5484D]/10 disabled:opacity-40"
            >
              <Trash2 size={15} />

              Delete
            </button>
          </div>
        </div>
      </div>
    </AnimatedRecord>
  );
}

// ========================================
// MAIN PAGE
// ========================================

export default function NotificationCentre() {
  const [page, setPage] = useState(1);

  const [unreadOnly, setUnreadOnly] =
    useState(false);

  const [busy, setBusy] = useState(false);

  const [message, setMessage] = useState("");

  const [actionError, setActionError] =
    useState("");

  const loader = useCallback(
    (signal) =>
      getNotifications(
        {
          page,
          limit: 20,
          unreadOnly,
        },
        signal
      ),
    [page, unreadOnly]
  );

  const {
    data,
    loading,
    error,
    refresh,
  } = useOperationsResource(loader);

  const notifications =
    data?.notifications || [];

  function changeFilter(value) {
    setPage(1);
    setUnreadOnly(value);
    setMessage("");
    setActionError("");
  }

  async function performAction(
    action,
    successMessage
  ) {
    if (busy) return;

    setBusy(true);
    setMessage("");
    setActionError("");

    try {
      await action();

      setMessage(successMessage);

      if (
        notifications.length === 1 &&
        page > 1
      ) {
        setPage(page - 1);
      } else {
        refresh();
      }
    } catch (error) {
      setActionError(
        error.message ||
          "Unable to update notifications."
      );
    } finally {
      setBusy(false);
    }
  }

  function handleDelete(notification) {
    if (
      !window.confirm(
        "Delete this notification?"
      )
    ) {
      return;
    }

    performAction(
      () =>
        deleteNotification(
          recordId(notification)
        ),
      "Notification deleted."
    );
  }

  return (
    <OperationsPage
      title="Notification Centre"
      description="Stay informed about lesson updates, important alerts and booking changes."
      loading={loading || busy}
      onRefresh={refresh}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <PortalStat
          label="Unread notifications"
          value={data?.unreadCount}
          icon={BellRing}
        />

        <PortalStat
          label={
            unreadOnly
              ? "Matching unread notifications"
              : "Total notifications"
          }
          value={data?.pagination?.total}
          icon={Inbox}
        />
      </div>

      <PortalMessage
        message={message}
        success
      />

      <PortalMessage
        message={actionError || error}
      />

      <PortalCard title="Your notifications">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1 rounded-xl bg-[#F3F4F6] p-1">
            {[
              {
                value: false,
                label: "All",
              },
              {
                value: true,
                label: "Unread",
              },
            ].map(({ value, label }) => (
              <button
                key={label}
                type="button"
                disabled={busy}
                aria-pressed={unreadOnly === value}
                onClick={() =>
                  changeFilter(value)
                }
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                  unreadOnly === value
                    ? "bg-white text-[#16181D] shadow-sm"
                    : "text-[#6B7280]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={
              busy ||
              loading ||
              !data?.unreadCount
            }
            onClick={() =>
              performAction(
                markAllNotificationsRead,
                "All notifications marked as read."
              )
            }
            className={primaryButton}
          >
            <CheckCheck size={18} />

            Mark all as read
          </button>
        </div>

        {loading ? (
          <PortalLoading />
        ) : !error ? (
          <>
            {!notifications.length ? (
              <PortalEmpty
                message={
                  unreadOnly
                    ? "You're all caught up! No unread notifications."
                    : "No notifications yet."
                }
              />
            ) : (
              <div className="space-y-3">
                {notifications.map(
                  (notification) => (
                    <NotificationCard
                      key={recordId(notification)}
                      notification={notification}
                      busy={busy}
                      onRead={() =>
                        performAction(
                          () =>
                            markNotificationRead(
                              recordId(notification)
                            ),
                          "Notification marked as read."
                        )
                      }
                      onDelete={() =>
                        handleDelete(notification)
                      }
                    />
                  )
                )}
              </div>
            )}

            <OperationsPagination
              page={page}
              pagination={data?.pagination}
              onChange={setPage}
              disabled={busy}
            />
          </>
        ) : null}
      </PortalCard>
    </OperationsPage>
  );
}