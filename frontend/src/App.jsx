import { useEffect } from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
  useNavigate,
} from "react-router-dom";

// =====================================
// PUBLIC LANDING PAGE
// =====================================

import LandingPage from "./features/landing/pages/LandingPage.jsx";

// =====================================
// AUTHENTICATION
// =====================================

import Login from "./features/auth/pages/Login.jsx";

import Register from "./features/auth/pages/Register.jsx";

import {
  isAuthenticated,
  logoutOwner,
} from "./features/auth/services/api.js";

// =====================================
// APPLICATION LAYOUT
// =====================================

import AppLayout from "./features/auth/components/layout/AppLayout.jsx";

// =====================================
// DASHBOARD PAGES
// =====================================

import OwnerDashboard from "./features/dashboard/pages/OwnerDashboard.jsx";

import Timetable from "./features/dashboard/pages/Timetable.jsx";

import Learners from "./features/dashboard/pages/Learners.jsx";

import LicenceTracker from "./features/dashboard/pages/LicenceTracker.jsx";

import Vehicles from "./features/dashboard/pages/Vehicles.jsx";

import Payments from "./features/dashboard/pages/Payments.jsx";

// =====================================
// PROTECTED ROUTE
// =====================================

function ProtectedRoute() {
  if (!isAuthenticated()) {
    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  return <Outlet />;
}

// =====================================
// PUBLIC AUTHENTICATION ROUTE
// =====================================

function PublicRoute({ children }) {
  if (isAuthenticated()) {
    return (
      <Navigate
        to="/dashboard"
        replace
      />
    );
  }

  return children;
}

// =====================================
// LOGOUT PAGE
// =====================================

function LogoutPage() {
  const navigate = useNavigate();

  useEffect(() => {
    logoutOwner();

    navigate("/login", {
      replace: true,
    });
  }, [navigate]);

  return (
    <div
      role="status"
      className="grid min-h-dvh place-items-center bg-[#F8F9FB]"
    >
      <p className="text-sm font-medium text-[#16181D]">
        Signing out...
      </p>
    </div>
  );
}

// =====================================
// MAIN ROUTING
// =====================================

export default function App() {
  return (
    <BrowserRouter>

      <Routes>

        {/* PUBLIC LANDING PAGE */}

        <Route
          path="/"
          element={<LandingPage />}
        />

        {/* LOGIN */}

        <Route
          path="/login"
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          }
        />

        {/* REGISTER */}

        <Route
          path="/register"
          element={
            <PublicRoute>
              <Register />
            </PublicRoute>
          }
        />

        {/* LOGOUT */}

        <Route
          path="/logout"
          element={<LogoutPage />}
        />

        {/* PROTECTED APPLICATION */}

        <Route element={<ProtectedRoute />}>

          <Route element={<AppLayout />}>

            <Route
              path="/dashboard"
              element={<OwnerDashboard />}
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
              path="/payments"
              element={<Payments />}
            />

          </Route>

        </Route>

        {/* UNKNOWN ROUTES */}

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