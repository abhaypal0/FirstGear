import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { Link } from "react-router-dom";

import {
  motion as Motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import Lenis from "lenis";
import "lenis/dist/lenis.css";

import {
  ArrowRight,
  ArrowUpRight,
  Car,
  CarFront,
  Bike,
  Menu,
  X,
  Clock,
  CalendarDays,
  MapPin,
  ShieldCheck,
  UsersRound,
  BookOpen,
  Gauge,
} from "lucide-react";

import FirstGearLogo from "../../auth/components/FirstGearLogoArtwork.jsx";

import {
  getAuthSession,
  USE_LIVE_AUTH,
} from "../../auth/services/api.js";

import {
  getLandingCourses,
} from "../services/api.js";

import useApiResource from "../../dashboard/hooks/useApiResource.js";

gsap.registerPlugin(ScrollTrigger);

// =====================================
// CONSTANTS
// =====================================

const smoothEase = [0.22, 1, 0.36, 1];

const courseIcons = {
  "two-wheeler": Bike,
  "car-learner": CarFront,
  "car-licence": ShieldCheck,
  refresher: Gauge,
};

const courseHighlights = {
  "two-wheeler": "Learn scooter riding",
  "car-learner": "Start learning to drive",
  "car-licence": "Training and licence support",
  refresher: "Refresh your driving skills",
};

const navigation = [
  {
    label: "Courses",
    id: "courses",
  },
  {
    label: "About",
    id: "about",
  },
  {
    label: "How it works",
    id: "process",
  },
  {
    label: "Enquire",
    id: "enquiry",
  },
];

// =====================================
// HELPERS
// =====================================

function formatCurrency(value) {
  return `Rs ${Number(value).toLocaleString("en-IN")}`;
}

function resetPageScroll() {
  window.scrollTo(0, 0);
}

// =====================================
// SCROLL REVEAL
// =====================================

function Reveal({
  children,
  className = "",
  delay = 0,
}) {
  const reduceMotion = useReducedMotion();

  return (
    <Motion.div
      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 18 }
      }
      whileInView={{
        opacity: 1,
        y: 0,
      }}
      viewport={{
        once: true,
        amount: 0.15,
      }}
      transition={{
        duration: reduceMotion ? 0 : 0.22,
        delay: reduceMotion ? 0 : delay,
        ease: smoothEase,
      }}
      className={className}
    >
      {children}
    </Motion.div>
  );
}

// =====================================
// PUBLIC NAVBAR
// =====================================

function Navbar({ scrollToSection }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const reduceMotion = useReducedMotion();

  const owner = getAuthSession();

  const registerLabel = USE_LIVE_AUTH
    ? "Register learner"
    : "Register school";

  function handleNavigation(event, id) {
    event.preventDefault();

    setMenuOpen(false);
    scrollToSection(id);
  }

  function handleAuthNavigation() {
    setMenuOpen(false);
    resetPageScroll();
  }

  return (
    <header className="sticky top-0 z-50 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-xl">

      <div className="mx-auto flex min-h-20 max-w-7xl items-center justify-between gap-5 px-5 sm:px-8">

        {/* LOGO */}

        <a
          href="#home"
          aria-label="FirstGear home"
          onClick={(event) =>
            handleNavigation(event, "home")
          }
        >
          <FirstGearLogo
            variant="original"
            size={56}
            dark
            link={false}
          />
        </a>

        {/* DESKTOP NAVIGATION */}

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-7 lg:flex"
        >
          {navigation.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(event) =>
                handleNavigation(event, item.id)
              }
              className="group relative py-2 text-sm font-medium text-[#525866] transition-colors hover:text-[#16181D]"
            >
              {item.label}

              <span className="absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 rounded-full bg-[#FFB800] transition-transform duration-200 group-hover:scale-x-100 motion-reduce:transition-none" />
            </a>
          ))}
        </nav>

        {/* DESKTOP AUTHENTICATION */}

        <div className="hidden items-center gap-3 lg:flex">

          {owner ? (
            <Link
              to="/dashboard"
              onClick={handleAuthNavigation}
              className="flex items-center gap-2 rounded-xl bg-[#FFB800] px-5 py-3 text-sm font-bold text-[#16181D]"
            >
              Dashboard
              <ArrowUpRight size={16} />
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                onClick={handleAuthNavigation}
                className="px-3 py-3 text-sm font-semibold text-[#16181D]"
              >
                Owner login
              </Link>

              <Motion.div
                whileHover={
                  reduceMotion ? undefined : { y: -2 }
                }
                whileTap={
                  reduceMotion ? undefined : { scale: 0.98 }
                }
                transition={{ duration: 0.15 }}
              >
                <Link
                  to="/register"
                  onClick={handleAuthNavigation}
                  className="flex items-center gap-2 rounded-xl bg-[#FFB800] px-5 py-3 text-sm font-bold text-[#16181D]"
                >
                  {registerLabel}

                  <ArrowUpRight size={16} />
                </Link>
              </Motion.div>
            </>
          )}

        </div>

        {/* MOBILE MENU BUTTON */}

        <button
          type="button"
          aria-label={
            menuOpen
              ? "Close navigation"
              : "Open navigation"
          }
          aria-expanded={menuOpen}
          aria-controls="landing-mobile-menu"
          onClick={() =>
            setMenuOpen((previous) => !previous)
          }
          className="grid h-11 w-11 place-items-center rounded-xl border border-[#E5E7EB] lg:hidden"
        >
          {menuOpen ? (
            <X size={22} />
          ) : (
            <Menu size={22} />
          )}
        </button>

      </div>

      {/* MOBILE NAVIGATION */}

      <AnimatePresence>
        {menuOpen && (
          <Motion.nav
            id="landing-mobile-menu"
            aria-label="Mobile navigation"
            initial={
              reduceMotion
                ? false
                : { opacity: 0, y: -10 }
            }
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{
              duration: reduceMotion ? 0 : 0.2,
            }}
            className="absolute inset-x-0 top-full border-b border-[#E5E7EB] bg-white p-5 shadow-xl lg:hidden"
          >

            {navigation.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(event) =>
                  handleNavigation(event, item.id)
                }
                className="block rounded-xl px-4 py-3 text-sm font-semibold hover:bg-[#F8F9FB]"
              >
                {item.label}
              </a>
            ))}

            <div className="mt-4 grid gap-2 border-t border-[#E5E7EB] pt-4">

              {owner ? (
                <Link
                  to="/dashboard"
                  onClick={handleAuthNavigation}
                  className="rounded-xl bg-[#FFB800] px-4 py-3 text-center text-sm font-bold"
                >
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={handleAuthNavigation}
                    className="rounded-xl border border-[#E5E7EB] px-4 py-3 text-center text-sm font-semibold"
                  >
                    Owner login
                  </Link>

                  <Link
                    to="/register"
                    onClick={handleAuthNavigation}
                    className="rounded-xl bg-[#FFB800] px-4 py-3 text-center text-sm font-bold"
                  >
                    {registerLabel}
                  </Link>
                </>
              )}

            </div>

          </Motion.nav>
        )}
      </AnimatePresence>

    </header>
  );
}

// =====================================
// HERO SECTION
// =====================================

function Hero({ scrollToSection }) {
  const heroRef = useRef(null);
  const roadRef = useRef(null);
  const carRef = useRef(null);
  const photoRef = useRef(null);

  const reduceMotion = useReducedMotion();

  const [imageAvailable, setImageAvailable] = useState(true);

  // GSAP SCROLL ANIMATION

  useLayoutEffect(() => {
    if (
      reduceMotion ||
      !heroRef.current ||
      !roadRef.current ||
      !carRef.current
    ) {
      return;
    }

    const context = gsap.context(() => {

      gsap.to(carRef.current, {
        x: () =>
          Math.max(
            0,
            roadRef.current.clientWidth -
              carRef.current.offsetWidth
          ),

        ease: "none",

        scrollTrigger: {
          trigger: heroRef.current,
          start: "top top",
          end: "bottom top",
          scrub: true,
          invalidateOnRefresh: true,
        },
      });

      if (photoRef.current) {
        gsap.to(photoRef.current, {
          yPercent: 6,
          ease: "none",

          scrollTrigger: {
            trigger: heroRef.current,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      }

    }, heroRef);

    return () => context.revert();

  }, [reduceMotion, imageAvailable]);

  return (
    <section
      id="home"
      ref={heroRef}
      className="relative overflow-hidden bg-[#16181D] text-white"
    >

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -top-40 h-[600px] w-[600px] rounded-full border border-white/5"
      />

      {/* HERO CONTENT */}

      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12 lg:py-20">

        {/* HERO TEXT */}

        <div>

          <Motion.div
            initial={
              reduceMotion
                ? false
                : { opacity: 0, y: 10 }
            }
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.22,
              ease: smoothEase,
            }}
            className="mb-7 flex items-center gap-2 text-sm font-medium text-white/60"
          >
            <MapPin
              size={17}
              className="text-[#FFB800]"
            />

            Driving lessons in Pune

          </Motion.div>

          <Motion.h1
            initial={
              reduceMotion
                ? false
                : { opacity: 0, y: 20 }
            }
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.27,
              ease: smoothEase,
            }}
            className="font-heading text-5xl font-bold leading-[1.08] tracking-tight sm:text-6xl xl:text-7xl"
          >
            Your journey starts in

            <span className="mt-1 block text-[#FFB800]">
              FirstGear.
            </span>
          </Motion.h1>

          <Motion.p
            initial={
              reduceMotion
                ? false
                : { opacity: 0, y: 12 }
            }
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.22,
              delay: reduceMotion ? 0 : 0.04,
            }}
            className="mt-6 max-w-lg text-base leading-8 text-white/65 sm:text-lg"
          >
            Learn to drive with confidence.
            Choose practical car or scooter lessons, build
            your driving skills and get support throughout
            your licence journey.
          </Motion.p>

          {/* HERO ACTIONS */}

          <div className="mt-8 flex flex-wrap items-center gap-3">

            <Motion.button
              type="button"
              onClick={() =>
                scrollToSection("courses")
              }
              whileHover={
                reduceMotion ? undefined : { y: -3 }
              }
              whileTap={
                reduceMotion ? undefined : { scale: 0.98 }
              }
              transition={{ duration: 0.18 }}
              className="group flex items-center gap-3 rounded-xl bg-[#FFB800] px-6 py-4 text-sm font-bold text-[#16181D] shadow-[0_8px_25px_rgba(255,184,0,0.15)]"
            >
              Explore courses

              <ArrowRight
                size={19}
                className="transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transform-none"
              />
            </Motion.button>

            <Motion.button
              type="button"
              onClick={() =>
                scrollToSection("enquiry")
              }
              whileHover={
                reduceMotion ? undefined : { y: -2 }
              }
              whileTap={
                reduceMotion ? undefined : { scale: 0.98 }
              }
              transition={{ duration: 0.18 }}
              className="flex items-center gap-2 rounded-xl border border-white/20 px-6 py-4 text-sm font-semibold transition-colors hover:border-white/50 hover:bg-white/5"
            >
              Make an enquiry
            </Motion.button>

          </div>

          {/* TRAINING INFORMATION */}

          <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-xs text-white/55">

            <span className="flex items-center gap-2">
              <Clock
                size={16}
                className="text-[#FFB800]"
              />

              6 AM – 8 PM
            </span>

            <span className="flex items-center gap-2">
              <CalendarDays
                size={16}
                className="text-[#FFB800]"
              />

              Flexible lesson schedules
            </span>

          </div>

        </div>

        {/* HERO PHOTOGRAPH */}

        <Motion.div
          initial={
            reduceMotion
              ? false
              : { opacity: 0, x: 14 }
          }
          animate={{ opacity: 1, x: 0 }}
          transition={{
            duration: 0.27,
            ease: smoothEase,
          }}
          className="relative min-w-0"
        >

          <div className="relative h-[340px] overflow-hidden rounded-[28px] border border-white/10 bg-[#24272D] shadow-2xl sm:h-[430px] lg:h-[510px]">

            {imageAvailable ? (
              <img
                ref={photoRef}
                src={`${import.meta.env.BASE_URL}firstgear-hero.png`}
                alt="Driving instructor and learner beside a training car"
                onError={() => setImageAvailable(false)}
                className="absolute -top-[8%] left-0 h-[116%] w-full object-cover object-center"
                fetchPriority="high"
              />
            ) : (
              <div className="absolute inset-0 grid place-items-center bg-[#24272D]">
                <CarFront
                  size={110}
                  strokeWidth={1}
                  className="text-[#FFB800]"
                />
              </div>
            )}

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />

            <div className="absolute bottom-6 left-6 right-6">
              <p className="font-heading text-2xl font-bold text-white">
                Pehla gear, pakka licence.
              </p>
            </div>

          </div>

        </Motion.div>

      </div>

      {/* SCROLL ANIMATED ROAD */}

      <div className="relative mx-auto max-w-7xl px-5 pb-8 sm:px-8">

        <div
          ref={roadRef}
          aria-hidden="true"
          className="relative h-14 rounded-full border border-white/10 bg-[#22252B]"
        >

          <div className="absolute inset-x-5 top-1/2 border-t-2 border-dashed border-white/20" />

          <div
            ref={carRef}
            className="absolute left-0 top-1 grid h-12 w-16 place-items-center rounded-full bg-[#FFB800] text-[#16181D] shadow-lg"
          >
            <Car
              size={29}
              strokeWidth={2}
            />
          </div>

        </div>

      </div>

    </section>
  );
}

// =====================================
// LIVE COURSE CARD
// =====================================

function CourseCard({
  course,
  onSelect,
  index,
}) {
  const reduceMotion = useReducedMotion();

  const Icon =
    courseIcons[course.uiKey] ||
    (course.vehicleType === "scooter" ? Bike : CarFront);

  return (
    <Reveal
      delay={Math.min(index * 0.02, 0.06)}
      className="h-full"
    >

      <Motion.article
        whileHover={
          reduceMotion
            ? undefined
            : {
                y: -6,
                boxShadow: "0 14px 35px rgba(22,24,29,0.08)",
              }
        }
        transition={{ duration: 0.2 }}
        className="group flex h-full flex-col rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-sm"
      >

        {/* ICON */}

        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[#F1F2F4] text-[#16181D]">
          <Icon size={28} strokeWidth={1.7} />
        </div>

        {/* NAME AND PRICE */}

        <h3 className="mt-6 font-heading text-xl font-bold text-[#16181D]">
          {course.name}
        </h3>

        <p className="mt-2 text-xs font-medium text-[#6B7280]">
          {courseHighlights[course.uiKey] || "Driving training"}
        </p>

        <p className="mt-5 font-heading text-3xl font-bold tracking-tight">
          {formatCurrency(course.price)}
        </p>

        <p className="mt-1 text-xs text-[#6B7280]">
          {course.pricingType === "per_lesson"
            ? "Per lesson"
            : "Total course fee"}
        </p>

        {/* COURSE DETAILS */}

        <div className="my-6 space-y-4 border-y border-[#E5E7EB] py-5">

          <div className="flex items-center gap-2.5 text-sm text-[#525866]">
            <CalendarDays size={17} />

            {course.lessonCount}{" "}
            {course.lessonCount === 1 ? "lesson" : "lessons"}
          </div>

          <div className="flex items-center gap-2.5 text-sm text-[#525866]">
            <Clock size={17} />

            {course.durationMinutes} minutes per lesson
          </div>

          <div className="flex items-center gap-2.5 text-sm text-[#525866]">
            <Icon size={17} />

            {course.vehicleType === "scooter"
              ? "Two-wheeler training"
              : "Car training"}
          </div>

          {course.requiresDrivingLicence && (
            <div className="flex items-center gap-2.5 text-sm text-[#525866]">
              <ShieldCheck size={17} />

              Driving licence required
            </div>
          )}

        </div>

        <p className="mb-6 flex-1 text-sm leading-6 text-[#6B7280]">
          {course.description}
        </p>

        {/* COURSE ACTION */}

        <Motion.button
          type="button"
          onClick={() => onSelect(course.id)}
          whileTap={
            reduceMotion
              ? undefined
              : { scale: 0.98 }
          }
          transition={{ duration: 0.15 }}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] px-4 py-3 text-sm font-bold transition-colors duration-200 hover:border-[#FFB800] hover:bg-[#FFB800]"
        >
          Enquire now

          <ArrowRight size={16} />
        </Motion.button>

      </Motion.article>

    </Reveal>
  );
}

// =====================================
// COURSES SECTION
// =====================================

function CoursesSection({
  courses,
  loading,
  error,
  onRetry,
  onSelect,
}) {
  return (
    <section
      id="courses"
      className="scroll-mt-24 bg-[#F8F9FB] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">

        <Reveal>
          <div className="mb-10 max-w-2xl">

            <h2 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              Find your perfect driving course.
            </h2>

            <p className="mt-4 text-sm leading-7 text-[#6B7280] sm:text-base">
              Compare training packages, fees and lesson durations
              to find the right course for you.
            </p>

          </div>
        </Reveal>

        {loading ? (
          <div
            role="status"
            aria-label="Loading available courses"
            className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4"
          >

            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                className="space-y-5 rounded-3xl border border-[#E5E7EB] bg-white p-6"
              >
                <div className="h-14 w-14 rounded-2xl bg-[#F3F4F6] motion-safe:animate-pulse" />

                <div className="h-6 rounded-lg bg-[#F3F4F6] motion-safe:animate-pulse" />

                <div className="h-8 w-2/3 rounded-lg bg-[#F3F4F6] motion-safe:animate-pulse" />

                <div className="h-32 rounded-xl bg-[#F3F4F6] motion-safe:animate-pulse" />
              </div>
            ))}

          </div>
        ) : error ? (
          <div
            role="alert"
            className="rounded-2xl border border-[#E5484D]/20 bg-white p-8 text-center"
          >

            <h3 className="font-heading text-lg font-semibold text-[#E5484D]">
              Courses temporarily unavailable
            </h3>

            <p className="mt-2 text-sm text-[#6B7280]">
              {error}
            </p>

            <button
              type="button"
              onClick={onRetry}
              className="mt-5 rounded-xl bg-[#FFB800] px-5 py-3 text-sm font-semibold text-[#16181D]"
            >
              Try again
            </button>

          </div>
        ) : courses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D1D5DB] bg-white p-10 text-center">

            <h3 className="font-heading text-lg font-bold">
              New courses coming soon
            </h3>

            <p className="mt-2 text-sm text-[#6B7280]">
              There are no active courses available at the moment.
            </p>

          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

            {courses.map((course, index) => (
              <CourseCard
                key={course.id}
                course={course}
                onSelect={onSelect}
                index={index}
              />
            ))}

          </div>
        )}

      </div>
    </section>
  );
}

// =====================================
// ABOUT SECTION
// =====================================

function AboutSection() {
  const features = [
    {
      icon: UsersRound,
      title: "Driving instructors",
      description:
        "Learn through guided practical driving sessions, with morning and evening instructor shifts.",
    },
    {
      icon: CarFront,
      title: "Car and scooter training",
      description:
        "Choose the appropriate vehicle for your course and build confidence through planned practice lessons.",
    },
    {
      icon: CalendarDays,
      title: "Organised scheduling",
      description:
        "Lesson scheduling from 6 AM to 8 PM, with instructor and vehicle availability checked before booking.",
    },
    {
      icon: ShieldCheck,
      title: "Licence support",
      description:
        "Get help tracking documents, learner licence stages and driving test appointments.",
    },
  ];

  return (
    <section
      id="about"
      className="scroll-mt-24 bg-white py-20 sm:py-24"
    >

      <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[0.8fr_1.2fr]">

        <Reveal>

          <div className="max-w-lg">

            <div className="mb-6 h-1 w-12 rounded-full bg-[#FFB800]" />

            <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              More confidence.

              <span className="block">
                Better driving.
              </span>
            </h2>

            <p className="mt-6 text-base leading-8 text-[#6B7280]">
              FirstGear brings driving lessons, learner progress,
              vehicle scheduling and licence support together
              in one organised experience.
            </p>

            <p className="mt-4 text-sm leading-7 text-[#6B7280]">
              Our demonstration is designed around driving school
              operations in Pune, Maharashtra.
            </p>

            <div className="mt-8 flex items-center gap-3 text-sm font-medium">
              <MapPin
                size={19}
                className="text-[#9A7000]"
              />

              Pune, Maharashtra
            </div>

          </div>

        </Reveal>

        <div className="grid gap-5 sm:grid-cols-2">

          {features.map(
            ({ icon: Icon, title, description }, index) => (
              <Reveal
                key={title}
                delay={index * 0.02}
              >
                <article className="h-full rounded-2xl border border-[#E5E7EB] bg-[#F8F9FB] p-6">

                  <Icon
                    size={25}
                    strokeWidth={1.7}
                    className="text-[#16181D]"
                  />

                  <h3 className="mt-5 font-heading text-base font-bold">
                    {title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-[#6B7280]">
                    {description}
                  </p>

                </article>
              </Reveal>
            )
          )}

        </div>

      </div>

    </section>
  );
}

// =====================================
// HOW IT WORKS
// =====================================

function ProcessSection({ scrollToSection }) {
  const steps = [
    {
      icon: BookOpen,
      title: "Choose a course",
      description:
        "Compare fees, lesson durations and training options. Select the course that meets your needs.",
    },
    {
      icon: CalendarDays,
      title: "Plan your lessons",
      description:
        "Contact the driving school to discuss instructor availability, vehicle allocation and suitable training times.",
    },
    {
      icon: Gauge,
      title: "Build your driving skills",
      description:
        "Progress through practical sessions and work toward your course and licence milestones.",
    },
  ];

  return (
    <section
      id="process"
      className="scroll-mt-24 bg-[#F8F9FB] py-20 sm:py-24"
    >

      <div className="mx-auto max-w-7xl px-5 sm:px-8">

        <Reveal>
          <div className="mb-12 text-center">

            <h2 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              Your road to driving confidence.
            </h2>

            <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-[#6B7280]">
              Start with a course and progress through
              structured practical training.
            </p>

          </div>
        </Reveal>

        <div className="grid gap-5 md:grid-cols-3">

          {steps.map(
            ({ icon: Icon, title, description }, index) => (
              <Reveal
                key={title}
                delay={index * 0.025}
              >
                <article className="h-full rounded-3xl border border-[#E5E7EB] bg-white p-7">

                  <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[#16181D] text-[#FFB800]">
                    <Icon size={26} strokeWidth={1.7} />
                  </div>

                  <h3 className="mt-6 font-heading text-xl font-bold">
                    {title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-[#6B7280]">
                    {description}
                  </p>

                </article>
              </Reveal>
            )
          )}

        </div>

        <div className="mt-9 text-center">

          <button
            type="button"
            onClick={() =>
              scrollToSection("enquiry")
            }
            className="inline-flex items-center gap-3 rounded-xl bg-[#FFB800] px-6 py-3.5 text-sm font-bold transition-colors hover:bg-[#F0AD00]"
          >
            Start your journey

            <ArrowRight size={18} />
          </button>

        </div>

      </div>

    </section>
  );
}

// =====================================
// ENQUIRY SECTION
// =====================================

function EnquirySection({
  courses,
  selectedCourseId,
}) {
  const reduced = useReducedMotion();

  const selectedCourse = courses.find(
    (course) => course.id === selectedCourseId
  );

  return (
    <section
      id="enquiry"
      className="scroll-mt-24 bg-[#16181D] py-20 text-white sm:py-24"
    >

      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-2">

        <Reveal>
          <div>

            <h2 className="font-heading text-4xl font-bold leading-tight sm:text-5xl">
              Your driving journey

              <span className="block text-[#FFB800]">
                starts here.
              </span>
            </h2>

            <p className="mt-5 max-w-lg text-base leading-8 text-white/65">
              Choose a course that suits your experience
              and discuss your training requirements with the driving school.
            </p>

            <div className="mt-8 flex items-center gap-3 text-sm text-white/70">
              <Clock
                size={20}
                className="text-[#FFB800]"
              />

              Lesson timings: 6 AM – 8 PM
            </div>

          </div>
        </Reveal>

        <Reveal>

          <Motion.div
            whileHover={
              reduced ? undefined : { y: -3 }
            }
            transition={{ duration: 0.2 }}
            className="rounded-3xl bg-white p-7 text-[#16181D] shadow-xl sm:p-9"
          >

            <h3 className="font-heading text-2xl font-bold">
              Course enquiry
            </h3>

            <AnimatePresence mode="wait">

              {selectedCourse && (
                <Motion.div
                  key={selectedCourse.id}
                  initial={
                    reduced
                      ? false
                      : { opacity: 0, y: 6 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{
                    duration: reduced ? 0 : 0.15,
                  }}
                  className="mt-5 rounded-2xl bg-[#F8F9FB] p-5"
                >

                  <p className="text-xs font-medium text-[#6B7280]">
                    Selected course
                  </p>

                  <p className="mt-2 font-heading text-lg font-bold">
                    {selectedCourse.name}
                  </p>

                  <p className="mt-1 text-xl font-bold">
                    {formatCurrency(selectedCourse.price)}
                  </p>

                  <p className="mt-1 text-xs text-[#6B7280]">
                    {selectedCourse.pricingType === "per_lesson"
                      ? "Per lesson"
                      : "Course package"}
                  </p>

                </Motion.div>
              )}

            </AnimatePresence>

            <p className="mt-5 text-sm leading-7 text-[#6B7280]">
              Online public enquiry submission is not available yet.
              Please contact the driving school directly
              for admission information.
            </p>

            <Link
              to="/register"
              className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#FFB800] px-5 py-3 text-sm font-bold"
            >
              {USE_LIVE_AUTH
                ? "Create learner account"
                : "Register school"}

              <ArrowRight size={18} />
            </Link>

            <Link
              to="/enquiries"
              className="mt-3 flex min-h-12 w-full items-center justify-center rounded-xl border border-[#E5E7EB] px-5 py-3 text-sm font-semibold hover:bg-[#F8F9FB]"
            >
              Staff enquiry desk
            </Link>

          </Motion.div>

        </Reveal>

      </div>

    </section>
  );
}

// =====================================
// FOOTER
// =====================================

function Footer({ scrollToSection }) {
  const owner = getAuthSession();

  return (
    <footer className="border-t border-[#E5E7EB] bg-white">

      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">

        <div className="flex flex-wrap items-start justify-between gap-8">

          <div>

            <FirstGearLogo
              variant="original"
              size={65}
              dark
            />

            <p className="mt-4 max-w-xs text-sm leading-6 text-[#6B7280]">
              Driving school management and
              practical driving training in Pune.
            </p>

          </div>

          <div className="flex flex-wrap gap-8 text-sm font-medium">

            <div className="space-y-3">

              <p className="font-bold">
                Explore
              </p>

              <button
                type="button"
                onClick={() =>
                  scrollToSection("courses")
                }
                className="block text-[#6B7280] hover:text-[#16181D]"
              >
                Courses
              </button>

              <button
                type="button"
                onClick={() =>
                  scrollToSection("about")
                }
                className="block text-[#6B7280] hover:text-[#16181D]"
              >
                About FirstGear
              </button>

            </div>

            <div className="space-y-3">

              <p className="font-bold">
                School management
              </p>

              {owner ? (
                <Link
                  to="/dashboard"
                  onClick={resetPageScroll}
                  className="block text-[#6B7280] hover:text-[#16181D]"
                >
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={resetPageScroll}
                    className="block text-[#6B7280] hover:text-[#16181D]"
                  >
                    Owner login
                  </Link>

                  <Link
                    to="/register"
                    onClick={resetPageScroll}
                    className="block text-[#6B7280] hover:text-[#16181D]"
                  >
                    {USE_LIVE_AUTH
                      ? "Register learner"
                      : "Register school"}
                  </Link>
                </>
              )}

            </div>

          </div>

        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-6 text-xs text-[#6B7280]">

          <span>
            © {new Date().getFullYear()} FirstGear.
          </span>

          <span>
            Pehla gear, pakka licence.
          </span>

        </div>

      </div>

    </footer>
  );
}

// =====================================
// MAIN LANDING PAGE
// =====================================

export default function LandingPage() {
  const lenisRef = useRef(null);

  const reduceMotion = useReducedMotion();

  const {
    data: courseData,
    loading: coursesLoading,
    error: coursesError,
    refresh: refreshCourses,
  } = useApiResource(getLandingCourses);

  const courses = courseData || [];

  const [
    selectedCourseId,
    setSelectedCourseId,
  ] = useState("");

  // =====================================
  // LENIS SMOOTH SCROLL
  // LANDING PAGE ONLY
  // =====================================

  useEffect(() => {
    window.scrollTo(0, 0);

    if (reduceMotion) return;

    const lenis = new Lenis({
      duration: 0.85,
      smoothWheel: true,
    });

    lenisRef.current = lenis;

    let frameId;

    function raf(time) {
      lenis.raf(time);

      frameId = requestAnimationFrame(raf);
    }

    lenis.on("scroll", ScrollTrigger.update);

    frameId = requestAnimationFrame(raf);

    ScrollTrigger.refresh();

    return () => {
      cancelAnimationFrame(frameId);

      lenis.off("scroll", ScrollTrigger.update);

      lenis.destroy();

      lenisRef.current = null;
    };

  }, [reduceMotion]);

  // Refresh scroll measurements when backend data arrives.

  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => cancelAnimationFrame(frameId);

  }, [courseData, coursesLoading, coursesError]);

  // =====================================
  // SECTION NAVIGATION
  // =====================================

  function scrollToSection(id) {
    const section = document.getElementById(id);

    if (!section) return;

    if (lenisRef.current) {
      lenisRef.current.scrollTo(section, {
        offset: id === "home" ? 0 : -80,
        duration: 0.85,
      });
    } else {
      section.scrollIntoView({
        behavior: "auto",
        block: "start",
      });
    }
  }

  // =====================================
  // COURSE SELECTION
  // =====================================

  function handleCourseSelection(courseId) {
    setSelectedCourseId(courseId);

    scrollToSection("enquiry");
  }

  // =====================================
  // PAGE LAYOUT
  // =====================================

  return (
    <div className="min-h-dvh bg-white font-sans text-[#16181D]">

      <Navbar
        scrollToSection={scrollToSection}
      />

      <main>

        <Hero
          scrollToSection={scrollToSection}
        />

        <CoursesSection
          courses={courses}
          loading={coursesLoading}
          error={coursesError}
          onRetry={refreshCourses}
          onSelect={handleCourseSelection}
        />

        <AboutSection />

        <ProcessSection
          scrollToSection={scrollToSection}
        />

        <EnquirySection
          courses={courses}
          selectedCourseId={selectedCourseId}
        />

      </main>

      <Footer
        scrollToSection={scrollToSection}
      />

    </div>
  );
}