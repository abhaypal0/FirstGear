import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
  Link,
  useNavigate,
} from "react-router-dom";

// ========================================
// PUBLIC WEBSITE
// ========================================

import LandingPage from "./features/landing/pages/LandingPage.jsx";

// ========================================
// AUTHENTICATION
// ========================================

import Login from "./features/auth/pages/Login.jsx";

import Register from "./features/auth/pages/Register.jsx";

import ForgotPassword from "./features/auth/pages/ForgotPassword.jsx";

import ResetPassword from "./features/auth/pages/ResetPassword.jsx";

import {
  USE_LIVE_AUTH,
  STAFF_ROLES,
  isAuthenticated,
  getAuthSession,
  getRoleHome,
  restoreAuthSession,
  logoutOwner,
} from "./features/auth/services/api.js";

// ========================================
// OWNER LAYOUT
// ========================================

import AppLayout from "./features/auth/components/layout/AppLayout.jsx";

// ========================================
// OWNER DASHBOARD PAGES
// ========================================

import OwnerDashboard from "./features/dashboard/pages/OwnerDashboard.jsx";

import Courses from "./features/dashboard/pages/Courses.jsx";

import Enquiries from "./features/dashboard/pages/Enquiries.jsx";

import Timetable from "./features/dashboard/pages/Timetable.jsx";

import Learners from "./features/dashboard/pages/Learners.jsx";

import LicenceTracker from "./features/dashboard/pages/LicenceTracker.jsx";

import Vehicles from "./features/dashboard/pages/Vehicles.jsx";

import Instructors from "./features/dashboard/pages/Instructors.jsx";

import Payments from "./features/dashboard/pages/Payments.jsx";

// ========================================
// ROLE-SPECIFIC PORTALS
// ========================================

import LearnerPortal from "./features/portals/pages/LearnerPortal.jsx";

import InstructorPortal from "./features/portals/pages/InstructorPortal.jsx";

// ========================================
// OPERATIONS
// ========================================

import NotificationCentre from "./features/operations/pages/NotificationCentre.jsx";

import SkillAssessments from "./features/operations/pages/SkillAssessments.jsx";

import LessonRescheduling from "./features/operations/pages/LessonRescheduling.jsx";

import OperationsLauncher from "./features/operations/components/OperationsUI.jsx";

// ========================================
// SESSION STATUS
// ========================================

function SessionStatus({
  status,
  error,
  onRetry,
}) {
  return (
    <div className="grid min-h-dvh place-items-center bg-[#F8F9FB] px-5 text-[#16181D]">
      <div className="w-full max-w-md rounded-3xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
        {status === "checking" ? (
          <>
            <div
              aria-hidden="true"
              className="mx-auto h-10 w-10 rounded-full border-4 border-[#E5E7EB] border-t-[#FFB800] motion-safe:animate-spin"
            />

            <h1
              role="status"
              className="mt-5 font-heading text-xl font-bold"
            >
              Verifying your session
            </h1>

            <p className="mt-2 text-sm text-[#6B7280]">
              Connecting to FirstGear...
            </p>
          </>
        ) : (
          <>
            <h1 className="font-heading text-xl font-bold">
              Unable to verify session
            </h1>

            <p
              role="alert"
              className="mt-3 text-sm text-[#E5484D]"
            >
              {error}
            </p>

            <button
              type="button"
              onClick={onRetry}
              className="mt-5 w-full rounded-xl bg-[#FFB800] px-5 py-3 text-sm font-semibold"
            >
              Try again
            </button>

            <Link
              to="/"
              className="mt-4 inline-block text-sm text-[#6B7280] hover:underline"
            >
              Return to homepage
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

// ========================================
// PROTECTED ROUTE
// ========================================

function ProtectedRoute({
  allowedRoles,
  status,
  error,
  onRetry,
}) {
  if (status !== "ready") {
    return (
      <SessionStatus
        status={status}
        error={error}
        onRetry={onRetry}
      />
    );
  }

  if (!isAuthenticated()) {
    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  const user =
    getAuthSession();

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  if (
    !allowedRoles.includes(user.role)
  ) {
    return (
      <Navigate
        to={getRoleHome(user)}
        replace
      />
    );
  }

  return (
    <>
      <Outlet />

      <OperationsLauncher />
    </>
  );
}

// ========================================
// PUBLIC AUTH ROUTE
// ========================================

function PublicRoute({
  children,
  status,
  error,
  onRetry,
}) {
  if (status !== "ready") {
    return (
      <SessionStatus
        status={status}
        error={error}
        onRetry={onRetry}
      />
    );
  }

  if (isAuthenticated()) {
    return (
      <Navigate
        to={getRoleHome()}
        replace
      />
    );
  }

  return children;
}

// ========================================
// LOGOUT PAGE
// ========================================

function LogoutPage() {
  const navigate =
    useNavigate();

  const logoutRequest =
    useRef(null);

  const [error, setError] =
    useState("");

  useEffect(() => {
    let active = true;

    if (!logoutRequest.current) {
      logoutRequest.current =
        Promise.resolve()
          .then(() => logoutOwner());
    }

    logoutRequest.current
      .then(() => {
        if (active) {
          navigate(
            "/login",
            {
              replace: true,
            }
          );
        }
      })
      .catch((error) => {
        if (active) {
          setError(
            error.message ||
              "Unable to sign out."
          );
        }
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  return (
    <div className="grid min-h-dvh place-items-center bg-[#F8F9FB] px-4">
      <div className="w-full max-w-sm rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center">
        {error ? (
          <>
            <p
              role="alert"
              className="text-sm text-[#E5484D]"
            >
              {error}
            </p>

            <button
              type="button"
              onClick={() =>
                window.location.reload()
              }
              className="mt-4 rounded-xl bg-[#FFB800] px-5 py-3 text-sm font-semibold"
            >
              Retry logout
            </button>
          </>
        ) : (
          <p
            role="status"
            className="text-sm font-medium text-[#16181D]"
          >
            Signing out...
          </p>
        )}
      </div>
    </div>
  );
}

// ========================================
// MAIN APPLICATION
// ========================================

export default function App() {
  const [status, setStatus] =
    useState(
      USE_LIVE_AUTH
        ? "checking"
        : "ready"
    );

  const [error, setError] =
    useState("");

  const [
    requestVersion,
    setRequestVersion,
  ] = useState(0);

  useEffect(() => {
    if (!USE_LIVE_AUTH) return;

    const controller =
      new AbortController();

    restoreAuthSession({
      signal: controller.signal,
    })
      .then(() => {
        if (!controller.signal.aborted) {
          setStatus("ready");
          setError("");
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setStatus("error");

          setError(
            error.message ||
              "Server connection failed."
          );
        }
      });

    return () =>
      controller.abort();
  }, [requestVersion]);

  function retrySession() {
    setStatus("checking");
    setError("");

    setRequestVersion(
      (previous) => previous + 1
    );
  }

  const sessionProps = {
    status,

    error,

    onRetry: retrySession,
  };

  return (
    <BrowserRouter>
      <Routes>
        {/* ========================================
            PUBLIC WEBSITE
        ======================================== */}

        <Route
          path="/"
          element={<LandingPage />}
        />

        {/* ========================================
            LOGIN / REGISTER
        ======================================== */}

        <Route
          path="/login"
          element={
            <PublicRoute {...sessionProps}>
              <Login />
            </PublicRoute>
          }
        />

        <Route
          path="/register"
          element={
            <PublicRoute {...sessionProps}>
              <Register />
            </PublicRoute>
          }
        />

        {/* ========================================
            PASSWORD RECOVERY
        ======================================== */}

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/reset-password"
          element={<ResetPassword />}
        />

        {/* ========================================
            LOGOUT
        ======================================== */}

        <Route
          path="/logout"
          element={
            status === "ready" ? (
              <LogoutPage />
            ) : (
              <SessionStatus
                {...sessionProps}
              />
            )
          }
        />

        {/* ========================================
            OWNER AND ADMIN DASHBOARD
        ======================================== */}

        <Route
          element={
            <ProtectedRoute
              {...sessionProps}
              allowedRoles={STAFF_ROLES}
            />
          }
        >
          <Route element={<AppLayout />}>
            <Route
              path="/dashboard"
              element={<OwnerDashboard />}
            />

            <Route
              path="/courses"
              element={<Courses />}
            />

            <Route
              path="/enquiries"
              element={<Enquiries />}
            />

            <Route
              path="/timetable"
              element={<Timetable />}
            />

            <Route
              path="/learners"
              element={<Learners />}
            />

            <Route
              path="/licence"
              element={<LicenceTracker />}
            />

            <Route
              path="/vehicles"
              element={<Vehicles />}
            />

            <Route
              path="/instructors"
              element={<Instructors />}
            />

            <Route
              path="/payments"
              element={<Payments />}
            />
          </Route>
        </Route>

        {/* ========================================
            LEARNER PORTAL
        ======================================== */}

        <Route
          element={
            <ProtectedRoute
              {...sessionProps}
              allowedRoles={["learner"]}
            />
          }
        >
          <Route
            path="/learner/dashboard"
            element={<LearnerPortal />}
          />

          <Route
            path="/learner"
            element={
              <Navigate
                to="/learner/dashboard"
                replace
              />
            }
          />
        </Route>

        {/* ========================================
            INSTRUCTOR PORTAL
        ======================================== */}

        <Route
          element={
            <ProtectedRoute
              {...sessionProps}
              allowedRoles={["instructor"]}
            />
          }
        >
          <Route
            path="/instructor/dashboard"
            element={<InstructorPortal />}
          />

          <Route
            path="/instructor"
            element={
              <Navigate
                to="/instructor/dashboard"
                replace
              />
            }
          />
        </Route>

        {/* ========================================
            NOTIFICATION CENTRE
        ======================================== */}

        <Route
          element={
            <ProtectedRoute
              {...sessionProps}
              allowedRoles={[
                "owner",
                "admin",
                "learner",
                "instructor",
              ]}
            />
          }
        >
          <Route
            path="/notifications"
            element={<NotificationCentre />}
          />
        </Route>

        {/* ========================================
            SKILL ASSESSMENTS
        ======================================== */}

        <Route
          element={
            <ProtectedRoute
              {...sessionProps}
              allowedRoles={[
                "owner",
                "admin",
                "instructor",
              ]}
            />
          }
        >
          <Route
            path="/assessments"
            element={<SkillAssessments />}
          />
        </Route>

        {/* ========================================
            LESSON RESCHEDULING
        ======================================== */}

        <Route
          element={
            <ProtectedRoute
              {...sessionProps}
              allowedRoles={[
                "owner",
                "admin",
                "learner",
              ]}
            />
          }
        >
          <Route
            path="/rescheduling"
            element={<LessonRescheduling />}
          />
        </Route>

        {/* ========================================
            UNKNOWN ROUTES
        ======================================== */}

        <Route
          path="*"
          element={
            <Navigate
              to="/"
              replace
            />
          }
        />
      </Routes>
    </BrowserRouter>
  );
}