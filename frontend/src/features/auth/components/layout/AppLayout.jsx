import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  useLocation,
  useOutlet,
} from "react-router-dom";

import {
  motion as Motion,
  useReducedMotion,
} from "motion/react";

import {
  Menu,
  X,
  ChevronRight,
  CalendarDays,
} from "lucide-react";

import Sidebar, {
  FirstGearLogo,
} from "./Sidebar.jsx";

// =====================================
// SIDEBAR STORAGE
// =====================================

const SIDEBAR_STORAGE_KEY =
  "firstgear-sidebar-collapsed";

function getSavedSidebarState() {
  try {
    return (
      localStorage.getItem(
        SIDEBAR_STORAGE_KEY
      ) === "true"
    );
  } catch {
    return false;
  }
}

// =====================================
// PAGE LABELS
// =====================================

const pageLabels = {
  "/dashboard": "Dashboard",
  "/timetable": "Timetable",
  "/learners": "Learners",
  "/licence": "Licence Tracker",
  "/vehicles": "Vehicles",
  "/payments": "Payments",
};

// =====================================
// DATE HELPER
// =====================================

function getFormattedDate() {
  return new Intl.DateTimeFormat(
    "en-IN",
    {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "Asia/Kolkata",
    }
  ).format(new Date());
}

// =====================================
// APPLICATION LAYOUT
// =====================================

export default function AppLayout() {
  const location = useLocation();

  const outlet = useOutlet();

  const reduceMotion = useReducedMotion();

  const drawerRef = useRef(null);

  const [drawerOpen, setDrawerOpen] =
    useState(false);

  const [collapsed, setCollapsed] =
    useState(getSavedSidebarState);

  const pageTitle =
    pageLabels[location.pathname] ||
    "Workspace";

  // =====================================
  // TOGGLE DESKTOP SIDEBAR
  // =====================================

  function toggleSidebar() {
    setCollapsed(
      (previous) => !previous
    );
  }

  // Save the sidebar preference.

  useEffect(() => {
    try {
      localStorage.setItem(
        SIDEBAR_STORAGE_KEY,
        String(collapsed)
      );
    } catch {
      // Sidebar continues working
      // if browser storage is unavailable.
    }
  }, [collapsed]);

  // =====================================
  // MOBILE DRAWER
  // =====================================

  function openDrawer() {
    const dialog = drawerRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();

      setDrawerOpen(true);
    }
  }

  const closeDrawer = useCallback(() => {
    const dialog = drawerRef.current;

    if (dialog?.open) {
      dialog.close();
    }

    setDrawerOpen(false);
  }, []);

  // Close mobile drawer after navigation.

  useEffect(() => {
    closeDrawer();
  }, [location.pathname, closeDrawer]);

  // Close mobile drawer on desktop resize.

  useEffect(() => {
    const mediaQuery = window.matchMedia(
      "(min-width: 1024px)"
    );

    function handleResize(event) {
      if (event.matches) {
        closeDrawer();
      }
    }

    mediaQuery.addEventListener(
      "change",
      handleResize
    );

    return () => {
      mediaQuery.removeEventListener(
        "change",
        handleResize
      );
    };
  }, [closeDrawer]);

  // =====================================
  // MAIN LAYOUT
  // =====================================

  return (
    <div
      className={`min-h-dvh bg-[#F6F7F9] text-[#16181D] transition-[grid-template-columns] duration-[230ms] ease-out motion-reduce:transition-none lg:grid ${
        collapsed
          ? "lg:grid-cols-[76px_minmax(0,1fr)]"
          : "lg:grid-cols-[260px_minmax(0,1fr)]"
      }`}
    >

      {/* DESKTOP SIDEBAR */}

      <div className="sticky top-0 hidden h-dvh min-w-0 lg:block">

        <Sidebar
          collapsed={collapsed}
          onToggleCollapse={toggleSidebar}
        />

      </div>

      {/* MAIN WORKSPACE */}

      <div className="min-w-0">

        {/* HEADER */}

        <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/90 backdrop-blur-xl">

          <div className="flex min-h-20 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">

            {/* MOBILE HEADER */}

            <div className="flex items-center gap-3 lg:hidden">

              <Motion.button
                type="button"
                onClick={openDrawer}
                aria-label="Open navigation menu"
                aria-expanded={drawerOpen}
                aria-controls="mobile-navigation"
                whileTap={
                  reduceMotion
                    ? undefined
                    : { scale: 0.93 }
                }
                transition={{
                  duration: 0.15,
                }}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#E5E7EB] bg-white text-[#16181D] transition-colors hover:bg-[#F3F4F6]"
              >

                <Menu size={21} />

              </Motion.button>

              <FirstGearLogo
                dark
                size={34}
              />

            </div>

            {/* DESKTOP BREADCRUMB */}

            <nav
              aria-label="Current page"
              className="hidden items-center gap-3 lg:flex"
            >

              <span className="text-sm font-medium text-[#8B9099]">

                Workspace

              </span>

              <ChevronRight
                size={16}
                className="text-[#A1A1AA]"
              />

              <Motion.span
                key={pageTitle}
                initial={
                  reduceMotion
                    ? false
                    : {
                        opacity: 0,
                        x: -4,
                      }
                }
                animate={{
                  opacity: 1,
                  x: 0,
                }}
                transition={{
                  duration: 0.18,
                }}
                aria-current="page"
                className="text-sm font-semibold text-[#16181D]"
              >

                {pageTitle}

              </Motion.span>

            </nav>

            {/* CURRENT DATE */}

            <div className="hidden items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 sm:flex">

              <CalendarDays
                size={16}
                className="text-[#6B7280]"
              />

              <span className="text-xs font-medium text-[#525866]">

                {getFormattedDate()}

              </span>

            </div>

          </div>

          <div
            aria-hidden="true"
            className="h-px bg-gradient-to-r from-transparent via-[#FFB800]/30 to-transparent"
          />

        </header>

        {/* PAGE CONTENT */}

        <main
          id="main-content"
          className="mx-auto w-full min-w-0 max-w-[1680px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        >

          <Motion.div
            key={location.pathname}
            initial={
              reduceMotion
                ? false
                : {
                    opacity: 0,
                    y: 8,
                  }
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: 0.22,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="min-w-0"
          >

            {outlet}

          </Motion.div>

        </main>

      </div>

      {/* MOBILE SIDEBAR DRAWER */}

      <dialog
        ref={drawerRef}
        id="mobile-navigation"
        aria-label="Navigation menu"
        onClose={() => setDrawerOpen(false)}
        onClick={(event) => {
          if (
            event.target ===
            event.currentTarget
          ) {
            closeDrawer();
          }
        }}
        className="fixed inset-y-0 left-0 right-auto m-0 h-dvh max-h-none w-[min(320px,85vw)] max-w-none overflow-hidden border-none bg-[#16181D] p-0 text-white backdrop:bg-black/50 backdrop:backdrop-blur-sm lg:hidden"
      >

        <Motion.div
          initial={false}
          animate={{
            x:
              drawerOpen || reduceMotion
                ? 0
                : -35,

            opacity:
              drawerOpen || reduceMotion
                ? 1
                : 0,
          }}
          transition={{
            duration: reduceMotion
              ? 0
              : 0.24,

            ease: [0.22, 1, 0.36, 1],
          }}
          className="flex h-full min-h-0 flex-col"
        >

          {/* DRAWER HEADER */}

          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-5 py-5">

            <FirstGearLogo
              size={40}
            />

            <Motion.button
              type="button"
              onClick={closeDrawer}
              aria-label="Close navigation menu"
              whileTap={
                reduceMotion
                  ? undefined
                  : { scale: 0.92 }
              }
              transition={{
                duration: 0.15,
              }}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 text-white/60 hover:bg-white/10 hover:text-white"
            >

              <X size={19} />

            </Motion.button>

          </div>

          {/* MOBILE NAVIGATION */}

          <div className="min-h-0 flex-1">

            <Sidebar
              showLogo={false}
              collapsed={false}
              onNavigate={closeDrawer}
            />

          </div>

        </Motion.div>

      </dialog>

    </div>
  );
}