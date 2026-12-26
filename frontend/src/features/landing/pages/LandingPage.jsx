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

import {
  ScrollTrigger,
} from "gsap/ScrollTrigger";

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
  CircleCheck,
  CircleAlert,
  Phone,
} from "lucide-react";

import FirstGearLogo from "../../auth/components/FirstGearLogoArtwork.jsx";

import {
  getAuthSession,
} from "../../auth/services/api.js";

import {
  getLandingCourses,
  submitEnquiry,
} from "../services/api.js";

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

const initialForm = {
  name: "",
  phone: "",
  location: "",
  courseId: "",
};

const inputClass =
  "h-13 w-full rounded-xl border border-[#E5E7EB] bg-white px-4 text-sm text-[#16181D] outline-none transition-all duration-200 placeholder:text-[#9CA3AF] focus:border-[#FFB800] focus:ring-4 focus:ring-[#FFB800]/10 disabled:opacity-60";

// =====================================
// HELPERS
// =====================================

function formatCurrency(value) {
  return `Rs ${Number(value).toLocaleString(
    "en-IN"
  )}`;
}

function resetPageScroll() {
  window.scrollTo(0, 0);
}

// =====================================
// SCROLL REVEAL COMPONENT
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
          : {
              opacity: 0,
              y: 18,
            }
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
        duration: reduceMotion
          ? 0
          : 0.22,
        delay: reduceMotion
          ? 0
          : delay,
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
  const [menuOpen, setMenuOpen] =
    useState(false);

  const reduceMotion = useReducedMotion();

  const owner = getAuthSession();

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
                handleNavigation(
                  event,
                  item.id
                )
              }
              className="group relative py-2 text-sm font-medium text-[#525866] transition-colors hover:text-[#16181D]"
            >

              {item.label}

              <span className="absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 rounded-full bg-[#FFB800] transition-transform duration-200 group-hover:scale-x-100 motion-reduce:transition-none" />

            </a>

          ))}

        </nav>

        {/* OWNER AUTHENTICATION */}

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
                  reduceMotion
                    ? undefined
                    : { y: -2 }
                }
                whileTap={
                  reduceMotion
                    ? undefined
                    : { scale: 0.98 }
                }
                transition={{
                  duration: 0.15,
                }}
              >

                <Link
                  to="/register"
                  onClick={handleAuthNavigation}
                  className="flex items-center gap-2 rounded-xl bg-[#FFB800] px-5 py-3 text-sm font-bold text-[#16181D]"
                >

                  Register school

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

          {menuOpen
            ? <X size={22} />
            : <Menu size={22} />}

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
                : {
                    opacity: 0,
                    y: -10,
                  }
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
            exit={{
              opacity: 0,
              y: -6,
            }}
            transition={{
              duration: 0.2,
            }}
            className="absolute inset-x-0 top-full border-b border-[#E5E7EB] bg-white p-5 shadow-xl lg:hidden"
          >

            {navigation.map((item) => (

              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(event) =>
                  handleNavigation(
                    event,
                    item.id
                  )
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

                    Register school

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
// GSAP scroll-driven automotive animation.
// =====================================

function Hero({ scrollToSection }) {
  const heroRef = useRef(null);

  const roadRef = useRef(null);

  const carRef = useRef(null);

  const photoRef = useRef(null);

  const reduceMotion = useReducedMotion();

  const [imageAvailable, setImageAvailable] =
    useState(true);

  // =====================================
  // HERO SCROLL ANIMATION
  // =====================================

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

      // Car moves along the road as
      // the visitor scrolls.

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

      // Subtle hero photograph parallax.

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

      {/* SUBTLE BACKGROUND DETAIL */}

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
                : {
                    opacity: 0,
                    y: 10,
                  }
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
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
                : {
                    opacity: 0,
                    y: 20,
                  }
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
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
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: 0.22,
              delay: reduceMotion ? 0 : 0.04,
            }}
            className="mt-6 max-w-lg text-base leading-8 text-white/65 sm:text-lg"
          >

            Learn to drive with confidence.
            Choose practical car or scooter
            lessons, build your driving skills
            and get support throughout your
            licence journey.

          </Motion.p>

          {/* HERO ACTIONS */}

          <div className="mt-8 flex flex-wrap items-center gap-3">

            <Motion.button
              type="button"
              onClick={() =>
                scrollToSection("courses")
              }
              whileHover={
                reduceMotion
                  ? undefined
                  : { y: -3 }
              }
              whileTap={
                reduceMotion
                  ? undefined
                  : { scale: 0.98 }
              }
              transition={{
                duration: 0.18,
              }}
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
                reduceMotion
                  ? undefined
                  : { y: -2 }
              }
              whileTap={
                reduceMotion
                  ? undefined
                  : { scale: 0.98 }
              }
              transition={{
                duration: 0.18,
              }}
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
              : {
                  opacity: 0,
                  x: 14,
                }
          }
          animate={{
            opacity: 1,
            x: 0,
          }}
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
                onError={() =>
                  setImageAvailable(false)
                }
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

          {/* DASHED ROAD LINE */}

          <div className="absolute inset-x-5 top-1/2 border-t-2 border-dashed border-white/20" />

          {/* MOVING CAR */}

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
// COURSE CARD
// =====================================

function CourseCard({
  course,
  onSelect,
  index,
}) {
  const reduceMotion = useReducedMotion();

  const Icon =
    courseIcons[course.id] || CarFront;

  return (
    <Reveal delay={index * 0.02}>

      <Motion.article
        whileHover={
          reduceMotion
            ? undefined
            : {
                y: -6,
                boxShadow:
                  "0 14px 35px rgba(22,24,29,0.08)",
              }
        }
        transition={{
          duration: 0.2,
        }}
        className="group flex h-full flex-col rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-sm"
      >

        {/* COURSE ICON */}

        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[#F1F2F4] text-[#16181D]">

          <Icon
            size={28}
            strokeWidth={1.7}
          />

        </div>

        {/* COURSE NAME */}

        <h3 className="mt-6 font-heading text-xl font-bold text-[#16181D]">

          {course.name}

        </h3>

        <p className="mt-2 text-xs font-medium text-[#6B7280]">

          {courseHighlights[course.id]}

        </p>

        {/* PRICE */}

        <p className="mt-5 font-heading text-3xl font-bold tracking-tight">

          {formatCurrency(course.price)}

        </p>

        <p className="mt-1 text-xs text-[#6B7280]">

          Total course fee

        </p>

        {/* COURSE DETAILS */}

        <div className="my-6 space-y-4 border-y border-[#E5E7EB] py-5">

          <div className="flex items-center gap-2.5 text-sm text-[#525866]">

            <CalendarDays size={17} />

            {course.lessonCount}{" "}
            {course.lessonCount === 1
              ? "lesson"
              : "lessons"}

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

        </div>

        <p className="mb-6 flex-1 text-sm leading-6 text-[#6B7280]">

          {course.description}

        </p>

        {/* COURSE ACTION */}

        <Motion.button
          type="button"
          onClick={() =>
            onSelect(course.id)
          }
          whileTap={
            reduceMotion
              ? undefined
              : { scale: 0.98 }
          }
          transition={{
            duration: 0.15,
          }}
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

              Whether you're starting from scratch
              or refreshing your skills, choose a
              course that matches your experience.

            </p>

          </div>

        </Reveal>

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

        {/* ABOUT INFORMATION */}

        <Reveal>

          <div className="max-w-lg">

            <div className="mb-6 h-1 w-12 rounded-full bg-[#FFB800]" />

            <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight sm:text-4xl">

              More confidence.

              <br />

              Better driving.

            </h2>

            <p className="mt-6 text-base leading-8 text-[#6B7280]">

              FirstGear brings driving lessons,
              learner progress, vehicle scheduling
              and licence support together in one
              organised experience.

            </p>

            <p className="mt-4 text-sm leading-7 text-[#6B7280]">

              Our demonstration is designed around
              driving school operations in Pune,
              Maharashtra.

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

        {/* SERVICE FEATURES */}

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

function ProcessSection({
  scrollToSection,
}) {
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
        "Submit an enquiry and discuss instructor availability, vehicle allocation and suitable training times.",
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

                    <Icon
                      size={26}
                      strokeWidth={1.7}
                    />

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
// ENQUIRY FORM
// =====================================

function EnquirySection({
  courses,
  form,
  setForm,
}) {
  const reduceMotion = useReducedMotion();

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState(null);

  const [submitting, setSubmitting] =
    useState(false);

  function handleChange(event) {

    const { name, value } =
      event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");

    setSuccess(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) {
      return;
    }

    setSubmitting(true);

    setError("");

    setSuccess(null);

    try {

      const result =
        await submitEnquiry(form);

      if (result.success) {

        setSuccess({
          courseName: result.courseName,
          name: result.enquiry.name,
        });

        setForm({
          ...initialForm,
        });

      }

    } catch (err) {

      setError(
        err.message ||
          "Unable to submit the enquiry."
      );

    } finally {

      setSubmitting(false);

    }
  }

  return (
    <section
      id="enquiry"
      className="scroll-mt-24 bg-[#16181D] py-20 text-white sm:py-24"
    >

      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-2">

        {/* ENQUIRY INFORMATION */}

        <Reveal>

          <div className="max-w-lg">

            <h2 className="font-heading text-4xl font-bold leading-tight sm:text-5xl">

              Ready to take the

              <span className="block text-[#FFB800]">

                first step?

              </span>

            </h2>

            <p className="mt-6 text-base leading-8 text-white/60">

              Tell us which driving course you are
              interested in and where you are located.
              Your enquiry will be recorded in the
              driving school's management dashboard.

            </p>

            <div className="mt-8 space-y-5">

              <div className="flex items-center gap-3 text-sm text-white/65">

                <MapPin
                  size={19}
                  className="text-[#FFB800]"
                />

                Pune, Maharashtra

              </div>

              <div className="flex items-center gap-3 text-sm text-white/65">

                <Clock
                  size={19}
                  className="text-[#FFB800]"
                />

                Lesson timings: 6 AM – 8 PM

              </div>

              <div className="flex items-center gap-3 text-sm text-white/65">

                <Phone
                  size={19}
                  className="text-[#FFB800]"
                />

                Submit your preferred contact number

              </div>

            </div>

          </div>

        </Reveal>

        {/* ENQUIRY FORM CARD */}

        <Reveal>

          <div className="rounded-3xl bg-white p-6 text-[#16181D] shadow-2xl sm:p-8">

            <h3 className="font-heading text-2xl font-bold">

              Course enquiry

            </h3>

            <p className="mt-2 text-sm text-[#6B7280]">

              Enter your details to get started.

            </p>

            <form
              onSubmit={handleSubmit}
              aria-busy={submitting}
              className="mt-6 space-y-5"
            >

              {/* FULL NAME */}

              <div className="space-y-2">

                <label
                  htmlFor="enquiry-name"
                  className="text-sm font-semibold"
                >

                  Full name

                </label>

                <input
                  id="enquiry-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your name"
                  disabled={submitting}
                  required
                  className={inputClass}
                />

              </div>

              {/* MOBILE NUMBER */}

              <div className="space-y-2">

                <label
                  htmlFor="enquiry-phone"
                  className="text-sm font-semibold"
                >

                  Mobile number

                </label>

                <input
                  id="enquiry-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="+91 98765 43210"
                  disabled={submitting}
                  required
                  className={inputClass}
                />

              </div>

              {/* LOCATION */}

              <div className="space-y-2">

                <label
                  htmlFor="enquiry-location"
                  className="text-sm font-semibold"
                >

                  Your area

                </label>

                <input
                  id="enquiry-location"
                  name="location"
                  type="text"
                  value={form.location}
                  onChange={handleChange}
                  placeholder="Kothrud, Baner, Wakad..."
                  disabled={submitting}
                  required
                  className={inputClass}
                />

              </div>

              {/* COURSE SELECTION */}

              <div className="space-y-2">

                <label
                  htmlFor="enquiry-course"
                  className="text-sm font-semibold"
                >

                  Interested course

                </label>

                <select
                  id="enquiry-course"
                  name="courseId"
                  value={form.courseId}
                  onChange={handleChange}
                  disabled={submitting}
                  required
                  className={inputClass}
                >

                  <option value="">

                    Select a driving course

                  </option>

                  {courses.map((course) => (

                    <option
                      key={course.id}
                      value={course.id}
                    >

                      {course.name} — {formatCurrency(course.price)}

                    </option>

                  ))}

                </select>

              </div>

              {/* ERROR MESSAGE */}

              <AnimatePresence initial={false}>

                {error && (

                  <Motion.div
                    role="alert"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{
                      duration: reduceMotion
                        ? 0
                        : 0.18,
                    }}
                    className="flex items-center gap-2 rounded-xl bg-[#E5484D]/10 p-4 text-sm text-[#E5484D]"
                  >

                    <CircleAlert
                      size={19}
                      className="shrink-0"
                    />

                    {error}

                  </Motion.div>

                )}

              </AnimatePresence>

              {/* SUCCESS MESSAGE */}

              <AnimatePresence initial={false}>

                {success && (

                  <Motion.div
                    role="status"
                    initial={
                      reduceMotion
                        ? false
                        : {
                            opacity: 0,
                            y: 6,
                          }
                    }
                    animate={{
                      opacity: 1,
                      y: 0,
                    }}
                    exit={{ opacity: 0 }}
                    transition={{
                      duration: 0.2,
                    }}
                    className="flex items-start gap-3 rounded-xl bg-[#1FA971]/10 p-4 text-sm text-[#1FA971]"
                  >

                    <CircleCheck
                      size={21}
                      className="shrink-0"
                    />

                    <div>

                      <p className="font-bold">

                        Enquiry submitted!

                      </p>

                      <p className="mt-1 text-xs leading-5">

                        Thank you, {success.name}.
                        Your enquiry for{" "}
                        {success.courseName} has
                        been saved in the demo dashboard.

                      </p>

                    </div>

                  </Motion.div>

                )}

              </AnimatePresence>

              {/* SUBMIT BUTTON */}

              <Motion.button
                type="submit"
                disabled={submitting}
                whileHover={
                  reduceMotion || submitting
                    ? undefined
                    : { y: -2 }
                }
                whileTap={
                  reduceMotion || submitting
                    ? undefined
                    : { scale: 0.98 }
                }
                transition={{
                  duration: 0.18,
                }}
                className="flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-[#FFB800] font-bold text-[#16181D] disabled:cursor-not-allowed disabled:opacity-60"
              >

                {submitting
                  ? "Submitting..."
                  : "Submit enquiry"}

                {!submitting && (
                  <ArrowRight size={19} />
                )}

              </Motion.button>

              <p className="text-center text-xs leading-5 text-[#6B7280]">

                Hackathon demo: details are stored
                locally in this browser.

              </p>

            </form>

          </div>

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

                    Register school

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

  const [courses] = useState(
    getLandingCourses
  );

  const [form, setForm] = useState({
    ...initialForm,
  });

  // =====================================
  // LENIS SMOOTH SCROLL
  // Landing page only.
  // =====================================

  useEffect(() => {

    window.scrollTo(0, 0);

    if (reduceMotion) {
      return;
    }

    const lenis = new Lenis({
      duration: 0.85,
      smoothWheel: true,
    });

    lenisRef.current = lenis;

    let frameId;

    function raf(time) {

      lenis.raf(time);

      frameId =
        requestAnimationFrame(raf);

    }

    lenis.on(
      "scroll",
      ScrollTrigger.update
    );

    frameId =
      requestAnimationFrame(raf);

    ScrollTrigger.refresh();

    return () => {

      cancelAnimationFrame(frameId);

      lenis.off(
        "scroll",
        ScrollTrigger.update
      );

      lenis.destroy();

      lenisRef.current = null;

    };

  }, [reduceMotion]);

  // =====================================
  // SECTION NAVIGATION
  // =====================================

  function scrollToSection(id) {

    const section =
      document.getElementById(id);

    if (!section) return;

    if (lenisRef.current) {

      lenisRef.current.scrollTo(
        section,
        {
          offset: id === "home"
            ? 0
            : -80,

          duration: 0.85,
        }
      );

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

    setForm((previous) => ({
      ...previous,
      courseId,
    }));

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
          onSelect={handleCourseSelection}
        />

        <AboutSection />

        <ProcessSection
          scrollToSection={scrollToSection}
        />

        <EnquirySection
          courses={courses}
          form={form}
          setForm={setForm}
        />

      </main>

      <Footer
        scrollToSection={scrollToSection}
      />

    </div>
  );
}