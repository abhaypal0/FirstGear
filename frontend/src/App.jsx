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
  useLocation,
} from "react-router-dom";

import LandingPage from "./features/landing/pages/LandingPage.jsx";

import Login from "./features/auth/pages/Login.jsx";
import Register from "./features/auth/pages/Register.jsx";

import {
  USE_LIVE_AUTH,
  isAuthenticated,
  restoreAuthSession,
  logoutOwner,
} from "./features/auth/services/api.js";

import AppLayout from "./features/auth/components/layout/AppLayout.jsx";

// DASHBOARD PAGES

import OwnerDashboard from "./features/dashboard/pages/OwnerDashboard.jsx";
import Courses from "./features/dashboard/pages/Courses.jsx";
import Enquiries from "./features/dashboard/pages/Enquiries.jsx";
import Timetable from "./features/dashboard/pages/Timetable.jsx";
import Learners from "./features/dashboard/pages/Learners.jsx";
import LicenceTracker from "./features/dashboard/pages/LicenceTracker.jsx";
import Vehicles from "./features/dashboard/pages/Vehicles.jsx";
import Instructors from "./features/dashboard/pages/Instructors.jsx";
import Payments from "./features/dashboard/pages/Payments.jsx";

// =====================================
// SESSION STATUS
// =====================================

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
              className="mt-4 inline-block text-sm font-medium text-[#6B7280] hover:underline"
            >
              Return to homepage
            </Link>

          </>
        )}

      </div>

    </div>
  );
}

// =====================================
// PROTECTED ROUTE
// =====================================

function ProtectedRoute({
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
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

// =====================================
// PUBLIC AUTH ROUTE
// =====================================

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
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

// =====================================
// DATA MODE NOTICE
// =====================================

function DashboardDataNotice() {
  const { pathname } = useLocation();

  const liveModules = [
  "/dashboard",
  "/courses",
  "/enquiries",
  "/learners",
  "/payments",
  "/vehicles",
  "/instructors",
  "/timetable",
  "/licence",
];

  return (
    <>

      {USE_LIVE_AUTH && !liveModules.includes(pathname) && (
        <div className="mb-5 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-xs leading-5 text-[#6B7280]">

          <strong className="text-[#16181D]">
            Connected authentication.
          </strong>

          {" "}

          Courses, enquiries, admissions, learners, payments,
          vehicles and instructors use the live backend.
          This module currently uses demo data.

        </div>
      )}

      <Outlet />

    </>
  );
}

// =====================================
// LOGOUT
// =====================================

function LogoutPage() {
  const navigate = useNavigate();

  const logoutRequest = useRef(null);

  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    if (!logoutRequest.current) {
      logoutRequest.current = Promise.resolve()
        .then(() => logoutOwner());
    }

    logoutRequest.current
      .then(() => {
        if (active) {
          navigate("/login", {
            replace: true,
          });
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err.message || "Unable to sign out."
          );
        }
      });

    return () => {
      active = false;
    };

  }, [navigate]);

  return (
    <div className="grid min-h-dvh place-items-center bg-[#F8F9FB] px-5">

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
              onClick={() => window.location.reload()}
              className="mt-4 rounded-xl bg-[#FFB800] px-5 py-3 text-sm font-semibold text-[#16181D]"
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

// =====================================
// MAIN APPLICATION
// =====================================

export default function App() {
  const [status, setStatus] = useState(
    USE_LIVE_AUTH ? "checking" : "ready"
  );

  const [error, setError] = useState("");

  const [requestVersion, setRequestVersion] = useState(0);

  useEffect(() => {
    if (!USE_LIVE_AUTH) return;

    const controller = new AbortController();

    restoreAuthSession({
      signal: controller.signal,
    })
      .then(() => {
        if (!controller.signal.aborted) {
          setStatus("ready");
          setError("");
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setStatus("error");

          setError(
            err.message || "Server connection failed."
          );
        }
      });

    return () => {
      controller.abort();
    };

  }, [requestVersion]);

  function retrySession() {
    setStatus("checking");
    setError("");

    setRequestVersion(
      (previous) => previous + 1
    );
  }

  return (
    <BrowserRouter>

      <Routes>

        <Route
          path="/"
          element={<LandingPage />}
        />

        <Route
          path="/login"
          element={
            <PublicRoute
              status={status}
              error={error}
              onRetry={retrySession}
            >
              <Login />
            </PublicRoute>
          }
        />

        <Route
          path="/register"
          element={
            <PublicRoute
              status={status}
              error={error}
              onRetry={retrySession}
            >
              <Register />
            </PublicRoute>
          }
        />

        <Route
          path="/logout"
          element={
            status === "ready" ? (
              <LogoutPage />
            ) : (
              <SessionStatus
                status={status}
                error={error}
                onRetry={retrySession}
              />
            )
          }
        />

        {/* PROTECTED APPLICATION */}

        <Route
          element={
            <ProtectedRoute
              status={status}
              error={error}
              onRetry={retrySession}
            />
          }
        >

          <Route element={<AppLayout />}>

            <Route element={<DashboardDataNotice />}>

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
                path="/instructors"
                element={<Instructors />}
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
                path="/payments"
                element={<Payments />}
              />

            </Route>

          </Route>

        </Route>

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>

    </BrowserRouter>
  );
}