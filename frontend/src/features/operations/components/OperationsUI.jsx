import {
  useEffect,
  useState,
} from "react";

import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  Bell,
  ClipboardCheck,
  CalendarClock,
  Wallet,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import {
  getAuthSession,
  getRoleHome,
} from "../../auth/services/api.js";

import {
  PortalShell,
  secondaryButton,
} from "../../portals/components/PortalUI.jsx";

import {
  getUnreadNotificationCount,
  displayLabel,
} from "../services/operationsApi.js";

// ========================================
// OPERATIONS NAVIGATION
// ========================================

const navigation = [
  {
    id: "/notifications",
    label: "Notifications",
    icon: Bell,
    roles: [
      "owner",
      "admin",
      "learner",
      "instructor",
    ],
  },
  {
    id: "/assessments",
    label: "Skill Assessments",
    icon: ClipboardCheck,
    roles: [
      "owner",
      "admin",
      "instructor",
    ],
  },
  {
    id: "/rescheduling",
    label: "Lesson Rescheduling",
    icon: CalendarClock,
    roles: [
      "owner",
      "admin",
      "learner",
    ],
  },
  {
    id: "/payroll",
    label: "Instructor Payroll",
    icon: Wallet,
    roles: [
      "owner",
      "admin",
      "instructor",
    ],
  },
];

function getNavigation(role) {
  return navigation
    .filter(
      (item) =>
        item.roles.includes(role)
    )
    .map((item) => ({
      ...item,

      label:
        item.id === "/payroll" &&
        role === "instructor"
          ? "My Salary"
          : item.label,
    }));
}

// ========================================
// RESOURCE HOOK
// ========================================

export function useOperationsResource(loader) {
  const [version, setVersion] =
    useState(0);

  const [state, setState] =
    useState({
      loader: null,
      version: -1,
      data: null,
      error: "",
      loading: true,
    });

  useEffect(() => {
    if (!loader) return;

    const controller =
      new AbortController();

    Promise.resolve()
      .then(() =>
        loader(controller.signal)
      )
      .then((data) => {
        if (
          controller.signal.aborted
        ) {
          return;
        }

        setState({
          loader,
          version,
          data,
          error: "",
          loading: false,
        });
      })
      .catch((error) => {
        if (
          controller.signal.aborted
        ) {
          return;
        }

        setState({
          loader,
          version,
          data: null,
          error:
            error.message ||
            "Unable to load records.",
          loading: false,
        });
      });

    return () =>
      controller.abort();
  }, [loader, version]);

  const current =
    state.loader === loader &&
    state.version === version;

  return {
    data:
      current
        ? state.data
        : null,

    error:
      current
        ? state.error
        : "",

    loading:
      Boolean(loader) &&
      (
        !current ||
        state.loading
      ),

    refresh: () =>
      setVersion(
        (previous) =>
          previous + 1
      ),
  };
}

// ========================================
// SHARED OPERATIONS PAGE
// ========================================

export function OperationsPage({
  title,
  description,
  loading,
  onRefresh,
  children,
}) {
  const navigate =
    useNavigate();

  const location =
    useLocation();

  const user =
    getAuthSession();

  return (
    <PortalShell
      title={title}
      description={description}
      roleLabel={
        displayLabel(user?.role)
      }
      tabs={
        getNavigation(user?.role)
      }
      activeTab={location.pathname}
      onTabChange={navigate}
      loading={loading}
      onRefresh={onRefresh}
    >
      <Link
        to={getRoleHome(user)}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#6B7280] transition hover:text-[#16181D]"
      >
        <ArrowLeft size={16} />

        Back to dashboard
      </Link>

      {children}
    </PortalShell>
  );
}

// ========================================
// ANIMATED RECORD
// ========================================

export function AnimatedRecord({
  children,
  className = "",
}) {
  const reducedMotion =
    useReducedMotion();

  return (
    <motion.div
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              y: 7,
            }
      }
      animate={{
        opacity: 1,
        y: 0,
      }}
      whileHover={
        reducedMotion
          ? undefined
          : {
              y: -2,
            }
      }
      transition={{
        duration:
          reducedMotion ? 0 : 0.18,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// ========================================
// PAGINATION
// ========================================

export function OperationsPagination({
  page,
  pagination,
  onChange,
  disabled = false,
}) {
  const totalPages =
    Number(
      pagination?.totalPages
    ) || 0;

  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-[#6B7280]">
        {pagination?.total ?? 0}
        {" records · Page "}
        {page}
        {" of "}
        {Math.max(1, totalPages)}
      </p>

      <div className="flex gap-2">
        <button
          type="button"
          className={secondaryButton}
          disabled={
            disabled ||
            page <= 1
          }
          onClick={() =>
            onChange(page - 1)
          }
        >
          <ChevronLeft size={16} />

          Previous
        </button>

        <button
          type="button"
          className={secondaryButton}
          disabled={
            disabled ||
            page >= totalPages
          }
          onClick={() =>
            onChange(page + 1)
          }
        >
          Next

          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

// ========================================
// OPERATIONS LAUNCHER
// ========================================

export default function OperationsLauncher() {
  const location =
    useLocation();

  const reducedMotion =
    useReducedMotion();

  const role =
    getAuthSession()?.role;

  const [open, setOpen] =
    useState(false);

  const [unread, setUnread] =
    useState(null);

  const isOperationsPage =
    navigation.some(
      (item) =>
        item.id === location.pathname
    );

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (
      isOperationsPage ||
      !role
    ) {
      return;
    }

    const controller =
      new AbortController();

    let running = false;

    async function refreshCount() {
      if (
        running ||
        document.visibilityState === "hidden"
      ) {
        return;
      }

      running = true;

      try {
        const count =
          await getUnreadNotificationCount(
            controller.signal
          );

        if (
          !controller.signal.aborted
        ) {
          setUnread(count);
        }
      } catch {
        if (
          !controller.signal.aborted
        ) {
          setUnread(null);
        }
      } finally {
        running = false;
      }
    }

    refreshCount();

    const interval =
      window.setInterval(
        refreshCount,
        30000
      );

    window.addEventListener(
      "focus",
      refreshCount
    );

    document.addEventListener(
      "visibilitychange",
      refreshCount
    );

    return () => {
      controller.abort();

      window.clearInterval(
        interval
      );

      window.removeEventListener(
        "focus",
        refreshCount
      );

      document.removeEventListener(
        "visibilitychange",
        refreshCount
      );
    };
  }, [isOperationsPage, role]);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () =>
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
  }, [open]);

  if (
    isOperationsPage ||
    !getNavigation(role).length
  ) {
    return null;
  }

  return (
    <div className="fixed bottom-5 right-5 z-40 sm:bottom-7 sm:right-7">
      <AnimatePresence>
        {open && (
          <motion.div
            id="operations-menu"
            initial={
              reducedMotion
                ? false
                : {
                    opacity: 0,
                    y: 10,
                    scale: 0.97,
                  }
            }
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
            }}
            exit={{
              opacity: 0,
            }}
            transition={{
              duration:
                reducedMotion ? 0 : 0.2,
            }}
            className="absolute bottom-16 right-0 max-h-[calc(100dvh-140px)] w-[min(320px,calc(100vw-40px))] overflow-y-auto rounded-2xl border border-[#E5E7EB] bg-white shadow-xl"
          >
            <div className="border-b border-[#E5E7EB] px-5 py-4">
              <h2 className="font-heading font-bold text-[#16181D]">
                Quick Access
              </h2>

              <p className="mt-1 text-xs text-[#6B7280]">
                Manage your daily operations
              </p>
            </div>

            <nav
              aria-label="Operations navigation"
              className="space-y-1 p-2"
            >
              {getNavigation(role).map(
                ({
                  id,
                  label,
                  icon: Icon,
                }) => (
                  <Link
                    key={id}
                    to={id}
                    onClick={() =>
                      setOpen(false)
                    }
                    className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-[#16181D] transition hover:bg-[#F6F7F9]"
                  >
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#F3F4F6]">
                      <Icon size={19} />
                    </div>

                    <span className="flex-1">
                      {label}
                    </span>

                    {id === "/notifications" &&
                      unread > 0 && (
                        <span className="rounded-full bg-[#FFB800] px-2 py-1 text-xs font-bold">
                          {unread > 99
                            ? "99+"
                            : unread}
                        </span>
                      )}

                    <ChevronRight
                      size={16}
                      className="text-[#9CA3AF]"
                    />
                  </Link>
                )
              )}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        whileHover={
          reducedMotion
            ? undefined
            : {
                scale: 1.06,
              }
        }
        whileTap={
          reducedMotion
            ? undefined
            : {
                scale: 0.94,
              }
        }
        transition={{
          duration: 0.16,
        }}
        aria-label={
          unread === null
            ? "Open operations menu"
            : `Operations menu, ${unread} unread notifications`
        }
        aria-expanded={open}
        aria-controls={
          open
            ? "operations-menu"
            : undefined
        }
        onClick={() =>
          setOpen(
            (previous) => !previous
          )
        }
        className="relative grid h-14 w-14 place-items-center rounded-2xl bg-[#16181D] text-white shadow-lg ring-4 ring-white/80"
      >
        {open ? (
          <X size={24} />
        ) : (
          <Bell size={24} />
        )}

        {!open && unread > 0 && (
          <motion.span
            key={unread}
            initial={
              reducedMotion
                ? false
                : {
                    scale: 0.7,
                  }
            }
            animate={{
              scale: 1,
            }}
            transition={{
              duration: 0.18,
            }}
            className="absolute -right-2 -top-2 grid min-h-6 min-w-6 place-items-center rounded-full border-2 border-white bg-[#FFB800] px-1 text-[10px] font-bold text-[#16181D]"
          >
            {unread > 99
              ? "99+"
              : unread}
          </motion.span>
        )}
      </motion.button>
    </div>
  );
}