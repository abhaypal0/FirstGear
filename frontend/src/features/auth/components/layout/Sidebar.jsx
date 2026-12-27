import { useId } from "react";

import {
  Link,
  NavLink,
} from "react-router-dom";

import {
  motion as Motion,
  LayoutGroup,
  useReducedMotion,
} from "motion/react";

import {
  BookOpen,
  CalendarDays,
  CarFront,
  ClipboardList,
  ContactRound,
  LayoutDashboard,
  UsersRound,
  UserRoundCog,
  Wallet,
  ReceiptText,
  Monitor,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

import FirstGearLogo from "../FirstGearLogo.jsx";

import {
  getAuthSession,
} from "../../services/api.js";

export { FirstGearLogo };

// =====================================
// NAVIGATION
// =====================================

const navigation = [
  {
    label: "Dashboard",
    to: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Courses",
    to: "/courses",
    icon: BookOpen,
  },
  {
    label: "Enquiries",
    to: "/enquiries",
    icon: ClipboardList,
  },
  {
    label: "Timetable",
    to: "/timetable",
    icon: CalendarDays,
  },
  {
    label: "Learners",
    to: "/learners",
    icon: UsersRound,
  },
  {
    label: "Instructors",
    to: "/instructors",
    icon: UserRoundCog,
  },
  {
    label: "Licence",
    to: "/licence",
    icon: ContactRound,
  },
  {
    label: "Vehicles",
    to: "/vehicles",
    icon: CarFront,
  },
  {
    label: "Traffic Challans",
    to: "/challans",
    icon: ReceiptText,
  },
  {
    label: "Training",
    to: "/training",
    icon: Monitor,
  },
  {
    label: "Payments",
    to: "/payments",
    icon: Wallet,
  },
];

// =====================================
// PROFILE INITIALS
// =====================================

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();
}

// =====================================
// NAVIGATION ITEM
// =====================================

function NavigationItem({
  item,
  collapsed,
  onNavigate,
}) {
  const reduceMotion = useReducedMotion();

  const Icon = item.icon;

  return (
    <Motion.div
      whileHover={
        reduceMotion
          ? undefined
          : collapsed
            ? { scale: 1.04 }
            : { x: 3 }
      }
      whileTap={
        reduceMotion
          ? undefined
          : { scale: 0.97 }
      }
      transition={{ duration: 0.15 }}
    >
      <NavLink
        to={item.to}
        end
        onClick={onNavigate}
        title={collapsed ? item.label : undefined}
        aria-label={item.label}
        className={({ isActive }) =>
          `relative isolate flex h-12 items-center overflow-hidden rounded-xl text-sm font-medium transition-colors duration-150 ${
            collapsed
              ? "justify-center"
              : "gap-3 px-3.5"
          } ${
            isActive
              ? "text-[#FFB800]"
              : "text-white/60 hover:bg-white/5 hover:text-white"
          }`
        }
      >
        {({ isActive }) => (
          <>
            {/* ANIMATED ACTIVE BACKGROUND */}

            {isActive && (
              reduceMotion ? (
                <span className="absolute inset-0 -z-10 rounded-xl border border-white/10 bg-white/10" />
              ) : (
                <Motion.span
                  layoutId="active-navigation"
                  className="absolute inset-0 -z-10 rounded-xl border border-white/10 bg-white/10"
                  transition={{
                    duration: 0.23,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              )
            )}

            {/* ACTIVE AMBER INDICATOR */}

            {isActive && (
              <span className="absolute bottom-3 left-0 top-3 w-[3px] rounded-r-full bg-[#FFB800]" />
            )}

            {/* MENU ICON */}

            <Icon
              size={20}
              strokeWidth={isActive ? 2.2 : 1.8}
              className="shrink-0"
              aria-hidden="true"
            />

            {/* MENU LABEL */}

            {!collapsed && (
              <Motion.span
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0 }
                }
                animate={{ opacity: 1 }}
                transition={{ duration: 0.18 }}
                className="whitespace-nowrap"
              >
                {item.label}
              </Motion.span>
            )}

            {/* ACTIVE STATUS DOT */}

            {isActive && !collapsed && (
              <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-[#FFB800]" />
            )}
          </>
        )}
      </NavLink>
    </Motion.div>
  );
}

// =====================================
// MAIN SIDEBAR
// =====================================

export default function Sidebar({
  onNavigate,
  showLogo = true,
  collapsed = false,
  onToggleCollapse,
}) {
  const menuId = useId();

  const reduceMotion = useReducedMotion();

  const owner = getAuthSession();

  const ownerName =
    owner?.name || "School Owner";

  const schoolName =
    owner?.schoolName ||
    "FirstGear Driving School";

  const toggleLabel = collapsed
    ? "Expand sidebar"
    : "Collapse sidebar";

  return (
    <aside
      className={`relative flex h-full min-h-0 flex-col overflow-x-hidden overflow-y-auto bg-[#16181D] py-6 text-white ${
        collapsed ? "px-3" : "px-4"
      }`}
    >
      {/* SUBTLE AMBER GLOW */}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_top,rgba(255,184,0,0.045),transparent_75%)]"
      />

      {/* LOGO */}

      {showLogo && (
        <div
          className={`relative mb-8 flex h-14 shrink-0 items-center ${
            collapsed
              ? "justify-center"
              : "px-2"
          }`}
        >
          <FirstGearLogo
            size={collapsed ? 42 : 44}
            compact={collapsed}
            showTagline={!collapsed}
          />
        </div>
      )}

      {/* COLLAPSE AND EXPAND BUTTON */}

      {onToggleCollapse && (
        <Motion.button
          type="button"
          onClick={onToggleCollapse}
          title={toggleLabel}
          aria-label={toggleLabel}
          aria-expanded={!collapsed}
          aria-controls={menuId}
          whileTap={
            reduceMotion
              ? undefined
              : { scale: 0.94 }
          }
          transition={{ duration: 0.15 }}
          className={`mb-5 flex h-10 shrink-0 items-center rounded-xl border border-white/10 bg-white/[0.035] text-xs font-medium text-white/55 transition-colors duration-150 hover:border-[#FFB800]/30 hover:text-[#FFB800] ${
            collapsed
              ? "justify-center"
              : "gap-3 px-3"
          }`}
        >
          {collapsed ? (
            <PanelLeftOpen
              size={19}
              className="shrink-0"
            />
          ) : (
            <PanelLeftClose
              size={19}
              className="shrink-0"
            />
          )}

          {!collapsed && (
            <span className="whitespace-nowrap">
              Collapse sidebar
            </span>
          )}
        </Motion.button>
      )}

      {/* NAVIGATION */}

      <nav
        id={menuId}
        aria-label="Main navigation"
      >
        <LayoutGroup id={menuId}>
          <div className="space-y-1.5">
            {navigation.map((item) => (
              <NavigationItem
                key={item.to}
                item={item}
                collapsed={collapsed}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        </LayoutGroup>
      </nav>

      {/* OWNER PROFILE */}

      <div className="mt-auto pt-8">
        <div className="border-t border-white/10 pt-5">

          <Motion.div
            whileHover={
              reduceMotion
                ? undefined
                : { y: -2 }
            }
            transition={{ duration: 0.18 }}
            title={
              collapsed
                ? `${ownerName} — ${schoolName}`
                : undefined
            }
            className={`flex items-center rounded-xl ${
              collapsed
                ? "justify-center"
                : "gap-3 border border-white/10 bg-white/[0.035] p-3"
            }`}
          >
            {/* PROFILE AVATAR */}

            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#FFB800]/15 bg-[#FFB800]/10 font-heading text-sm font-bold text-[#FFB800]">
              {getInitials(ownerName)}
            </div>

            {/* PROFILE INFORMATION */}

            {!collapsed && (
              <Motion.div
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0 }
                }
                animate={{ opacity: 1 }}
                transition={{ duration: 0.18 }}
                className="min-w-0 flex-1"
              >
                <p
                  title={ownerName}
                  className="truncate text-sm font-semibold text-white"
                >
                  {ownerName}
                </p>

                <p
                  title={schoolName}
                  className="mt-1 truncate text-[11px] text-white/45"
                >
                  {schoolName}
                </p>
              </Motion.div>
            )}
          </Motion.div>

          {/* LOGOUT BUTTON */}

          <Link
            to="/logout"
            onClick={onNavigate}
            title={collapsed ? "Sign out" : undefined}
            aria-label="Sign out"
            className={`mt-3 flex h-12 items-center rounded-xl text-sm font-medium text-white/55 transition-colors duration-150 hover:bg-[#E5484D]/10 hover:text-[#E5484D] ${
              collapsed
                ? "justify-center"
                : "gap-3 px-3.5"
            }`}
          >
            <LogOut
              size={19}
              strokeWidth={1.8}
              className="shrink-0"
            />

            {!collapsed && (
              <span className="whitespace-nowrap">
                Sign out
              </span>
            )}
          </Link>
        </div>
      </div>
    </aside>
  );
}