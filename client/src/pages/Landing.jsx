import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import { LEVELS, SUBJECTS as SUBJECT_LIST } from "../mocks/tutors";
import { getTutors } from "../services/tutorService";
import { focusRing } from "../components/ui/styles";

const COPYRIGHT_YEAR = new Date().getFullYear();

const SUBJECT_CATEGORIES = [
  { id: "all", label: "All Subjects" },
  { id: "al-science", label: "GCE A/L Science" },
  { id: "ol", label: "GCE O/L Core" },
  { id: "commerce-tech", label: "Commerce & ICT" },
];

const POPULAR_SUBJECTS = [
  { name: "Combined Maths", stream: "A/L Physical", category: "al-science", badge: "∑", tone: "bg-blue-100 text-blue-700" },
  { name: "Physics", stream: "A/L Science", category: "al-science", badge: "Φ", tone: "bg-indigo-100 text-indigo-700" },
  { name: "Chemistry", stream: "A/L Science", category: "al-science", badge: "⚗", tone: "bg-emerald-100 text-emerald-700" },
  { name: "Biology", stream: "A/L Bio Stream", category: "al-science", badge: "🧬", tone: "bg-teal-100 text-teal-700" },
  { name: "ICT", stream: "O/L & A/L", category: "commerce-tech", badge: "</>", tone: "bg-sky-100 text-sky-700" },
  { name: "Commerce", stream: "O/L & A/L", category: "commerce-tech", badge: "📊", tone: "bg-amber-100 text-amber-700" },
  { name: "Mathematics", stream: "GCE O/L", category: "ol", badge: "π", tone: "bg-blue-100 text-blue-700" },
  { name: "Science", stream: "GCE O/L", category: "ol", badge: "🔬", tone: "bg-cyan-100 text-cyan-700" },
  { name: "English", stream: "All Grades", category: "ol", badge: "Aa", tone: "bg-violet-100 text-violet-700" },
];

const STEPS = [
  {
    icon: "search",
    step: "01",
    title: "Search & compare mentors",
    text: "Filter verified O/L and A/L tutors by subject, medium of instruction, hourly rate, rating, and open weekly slots.",
    highlight: "Compare hourly rates & student reviews side-by-side",
  },
  {
    icon: "calendar",
    step: "02",
    title: "Pick an open timetable slot",
    text: "Choose a date and time that fits your school schedule. Real-time slot locking prevents overlapping bookings.",
    highlight: "Instant slot availability with zero double-bookings",
  },
  {
    icon: "star",
    step: "03",
    title: "Learn 1-on-1 & track progress",
    text: "Attend your focused one-to-one session and leave a verified student rating after completion.",
    highlight: "Verified reviews from completed classes",
  },
];

const WHY_CHOOSE_US = [
  {
    icon: "shield",
    title: "Manually Verified Tutors",
    text: "Every tutor submits university degrees and NIC credentials reviewed by an EduConnect administrator before listing.",
  },
  {
    icon: "book",
    title: "Local O/L & A/L Syllabus",
    text: "Aligned with Sri Lankan national exam streams in Sinhala, English, and Tamil mediums.",
  },
  {
    icon: "clock",
    title: "Zero Double-Bookings",
    text: "Real-time slot locking ensures your confirmed session time belongs exclusively to you.",
  },
  {
    icon: "award",
    title: "Verified Session Reviews",
    text: "Ratings come strictly from students who have completed a booked session—no fake reviews.",
  },
];

const TOP_TUTORS = [
  {
    name: "Eng. Chamath Samarasinghe",
    subject: "Combined Maths",
    level: "GCE A/L",
    medium: "English & Sinhala",
    mediumTag: "english",
    rating: "4.95",
    reviews: 128,
    price: "LKR 2,800 / hr",
    photo: "/images/tutors/tutor-1.jpeg",
    university: "B.Sc. Eng (Hons), Univ. of Moratuwa",
  },
  {
    name: "Dr. Dilani Jayawardena",
    subject: "Biology",
    level: "GCE A/L",
    medium: "English Medium",
    mediumTag: "english",
    rating: "4.92",
    reviews: 94,
    price: "LKR 3,000 / hr",
    photo: "/images/tutors/tutor-2.jpeg",
    university: "MBBS, University of Colombo",
  },
  {
    name: "Mr. Nuwan Alwis",
    subject: "ICT & Mathematics",
    level: "GCE O/L & A/L",
    medium: "Sinhala Medium",
    mediumTag: "sinhala",
    rating: "4.88",
    reviews: 76,
    price: "LKR 2,200 / hr",
    photo: "/images/tutors/tutor-3.jpeg",
    university: "B.Sc. Computer Science, UCSC",
  },
  {
    name: "Ms. Sanduni Rathnayake",
    subject: "Chemistry & Science",
    level: "GCE O/L & A/L",
    medium: "English & Sinhala",
    mediumTag: "english",
    rating: "4.90",
    reviews: 83,
    price: "LKR 2,500 / hr",
    photo: "/images/tutors/tutor-4.jpeg",
    university: "B.Sc. (Hons) Chemistry, Univ. of Peradeniya",
  },
];

const TESTIMONIALS = [
  {
    quote:
      "Finding a verified Combined Maths tutor in English medium used to take weeks. On EduConnect I compared three engineers and booked my first past-paper session in 10 minutes.",
    author: "Kavindi Perera",
    role: "GCE A/L Physical Science Student · Colombo",
    initials: "KP",
  },
  {
    quote:
      "Knowing that an administrator actually checks university certificates and NIC documents gave us peace of mind as parents before booking O/L Science classes for our son.",
    author: "Mrs. Anoma Wijesinghe",
    role: "Parent of GCE O/L Student · Kandy",
    initials: "AW",
  },
  {
    quote:
      "As a tutor, managing my weekly slots without double-booking messages on WhatsApp has saved me hours every week. Everything stays organized in one dashboard.",
    author: "Tharindu Bandara",
    role: "Verified Physics Tutor · Galle",
    initials: "TB",
  },
];

const FAQS = [
  {
    q: "How are tutors verified on EduConnect?",
    a: "Before a tutor profile becomes visible to students, the tutor must upload their academic certificates or university ID. An EduConnect administrator manually inspects these documents before approving the profile.",
  },
  {
    q: "Can students under 18 create an account?",
    a: "Yes. Students under 18 can register by providing a parent or guardian's contact details and confirming guardian consent during sign-up.",
  },
  {
    q: "How does session booking work?",
    a: "Once logged in as a student, open any verified tutor's profile, pick an available date and time slot, and send a booking request. You will see the status update on your dashboard as soon as the tutor accepts.",
  },
  {
    q: "How do I become a tutor on EduConnect?",
    a: "Register with a Tutor account, complete your teaching profile (subjects, levels, hourly rate, and qualifications), upload your supporting documents, and submit your application for admin review.",
  },
];

const ICONS = {
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </>
  ),
  star: (
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  ),
  shield: (
    <>
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  book: (
    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </>
  ),
  award: (
    <>
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
    </>
  ),
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  check: <path d="M20 6 9 17l-5-5" />,
};

function Icon({ name, className = "h-4 w-4", filled = false }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

function BrandPortraitFrame({ name, photo, heightClass = "h-36" }) {
  const basePath = photo ? photo.replace(/\.(jpeg|jpg|png|webp)$/i, "") : "";
  const candidates = basePath
    ? [photo, `${basePath}.jpg`, `${basePath}.png`, `${basePath}.webp`]
    : [];
  const [srcIdx, setSrcIdx] = useState(0);

  const activeSrc = candidates[srcIdx];

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl bg-linear-to-br from-blue-600 via-blue-700 to-blue-900 ${heightClass}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 text-white opacity-12"
        style={{
          backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)",
          backgroundSize: "14px 14px",
        }}
      />
      <div
        aria-hidden="true"
<<<<<<< HEAD
        className="pointer-events-none absolute -bottom-10 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full bg-blue-400/25 blur-xl"
=======
        className="pointer-events-none absolute -bottom-10 left-1/2 h-36 w-36 -translate-x-1/2 rounded-full bg-blue-400/30 blur-xl"
>>>>>>> feat/client-ui-updates
      />

      {activeSrc ? (
        <img
          src={activeSrc}
          alt={name}
          onError={() => setSrcIdx((i) => i + 1)}
          className="relative z-10 mx-auto h-full w-full object-cover object-[center_18%] transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <svg
          viewBox="0 0 120 120"
          className="relative z-10 mx-auto h-[88%] w-auto translate-y-3 text-white/90 transition-transform duration-300 group-hover:scale-105"
          aria-label={`Portrait placeholder for ${name}`}
        >
          <circle cx="60" cy="44" r="19" fill="currentColor" />
          <path d="M18 120c0-24 19-40 42-40s42 16 42 40z" fill="currentColor" />
        </svg>
      )}
    </div>
  );
}

function HeroVisual({ verifiedCount }) {
  const heroSources = [
    "/images/hero-student.png",
    "/images/hero-student.webp",
    "/images/hero-student.jpg",
    "/images/hero-student.jpeg",
  ];
  const [heroSrcIndex, setHeroSrcIndex] = useState(0);
  const [mentorImgError, setMentorImgError] = useState(false);

  const heroImgFailed = heroSrcIndex >= heroSources.length;

  return (
<<<<<<< HEAD
    <div className="relative mx-auto w-full max-w-md lg:max-w-none">
      <div className="relative mx-auto aspect-4/4.3 max-w-md overflow-hidden rounded-t-full rounded-b-3xl border border-white/20 bg-blue-800/50 shadow-2xl shadow-blue-950/35">
=======
    <div className="group/hero relative mx-auto w-full max-w-[23rem] sm:max-w-[25rem]">
      {/* Decorative soft outer halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 rounded-t-full rounded-b-[2.25rem] bg-blue-600/10 blur-2xl transition-opacity duration-500 group-hover/hero:opacity-90"
      />

      {/* Compact, proportionate blue backdrop arch */}
      <div className="relative mx-auto flex aspect-4/4.3 w-full items-end justify-center overflow-hidden rounded-t-full rounded-b-3xl bg-linear-to-b from-blue-600 via-blue-700 to-blue-950 shadow-2xl shadow-blue-950/20 ring-1 ring-white/20">
>>>>>>> feat/client-ui-updates
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 text-white opacity-14"
          style={{
            backgroundImage: "radial-gradient(currentColor 1.25px, transparent 1.25px)",
            backgroundSize: "16px 16px",
          }}
        />
        <div
          aria-hidden="true"
<<<<<<< HEAD
          className="pointer-events-none absolute right-6 top-12 h-48 w-48 rounded-full bg-amber-400/20 blur-2xl"
=======
          className="pointer-events-none absolute right-6 top-8 h-40 w-40 rounded-full bg-amber-400/25 blur-2xl"
>>>>>>> feat/client-ui-updates
        />

        {!heroImgFailed ? (
          <img
            src={heroSources[heroSrcIndex]}
            alt="Students smiling with textbooks"
            onError={() => setHeroSrcIndex((i) => i + 1)}
            className="relative z-10 block h-[91%] w-full origin-bottom object-contain object-bottom transition-transform duration-500 ease-out group-hover/hero:scale-[1.03]"
          />
        ) : (
          <div className="relative z-10 flex h-full flex-col items-center justify-end px-6 pt-10 text-center text-white">
            <svg viewBox="0 0 200 200" className="h-56 w-56 text-white/90" aria-hidden="true">
              <circle cx="100" cy="72" r="32" fill="currentColor" />
              <path d="M32 200c0-40 30-66 68-66s68 26 68 66z" fill="currentColor" />
            </svg>
          </div>
        )}
      </div>

      {/* Floating Glass/White Stat Card - Top Right */}
<<<<<<< HEAD
      <div className="animate-float absolute -right-2 top-8 z-20 flex items-center gap-3 rounded-2xl border border-white/25 bg-white px-4 py-3 shadow-xl shadow-blue-950/25 sm:-right-5">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-amber-100 text-amber-600">
          <Icon name="star" filled className="h-5 w-5" />
=======
      <div className="animate-float absolute -right-2 top-3 z-20 flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white/95 px-3.5 py-2.5 shadow-xl shadow-slate-900/10 backdrop-blur-md transition-transform duration-300 hover:-translate-y-1 hover:shadow-2xl sm:-right-6">
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-amber-100 text-amber-600">
          <Icon name="star" filled className="h-4.5 w-4.5" />
>>>>>>> feat/client-ui-updates
        </div>
        <div>
          <p className="text-sm font-extrabold text-slate-900">4.9 / 5.0</p>
          <p className="text-[11px] font-medium text-slate-500">Student rating</p>
        </div>
      </div>

      {/* Floating Verified Tutor Pill - Bottom Left */}
<<<<<<< HEAD
      <div className="absolute -bottom-5 -left-2 z-20 flex items-center gap-3.5 rounded-2xl border border-white/25 bg-white p-3.5 shadow-xl shadow-blue-950/25 sm:-left-6">
        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-blue-600">
=======
      <a
        href="#find-tutors"
        className="absolute -bottom-4 -left-2 z-20 flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white/95 p-3 shadow-xl shadow-slate-900/10 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-2xl sm:-left-6"
      >
        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-blue-600">
>>>>>>> feat/client-ui-updates
          {!mentorImgError ? (
            <img
              src="/images/tutors/tutor-1.jpeg"
              alt="Verified mentor"
              onError={() => setMentorImgError(true)}
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <div className="grid h-full w-full place-items-center text-white">
              <Icon name="shield" className="h-5 w-5" />
            </div>
          )}
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            <p className="text-[11px] font-bold text-emerald-700">100% Vetted</p>
          </div>
          <p className="text-sm font-extrabold text-slate-900">
            {verifiedCount} Verified {verifiedCount === 1 ? "Tutor" : "Tutors"}
          </p>
        </div>
      </a>
    </div>
  );
}

function VerifiedBadge() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/15 ring-inset">
      <Icon name="shield" className="h-3.5 w-3.5" />
      Verified
    </span>
  );
}

export default function Landing() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedSubject, setSelectedSubject] = useState("Combined Maths");
  const [selectedLevel, setSelectedLevel] = useState("GCE A/L");
  const [subjectTab, setSubjectTab] = useState("all");
  const [activeStep, setActiveStep] = useState(0);
  const [tutorMediumFilter, setTutorMediumFilter] = useState("all");
  const [openFaq, setOpenFaq] = useState(0);
  const [whyImgError, setWhyImgError] = useState(false);

  // Live verified tutors from the API so subject counts reflect actual registered tutors
  const [registeredTutors, setRegisteredTutors] = useState([]);
  const [countsLoading, setCountsLoading] = useState(true);

  useEffect(() => {
    let ignore = false;
    getTutors({})
      .then((list) => {
        if (!ignore && Array.isArray(list)) {
          setRegisteredTutors(list);
        }
      })
      .catch(() => {
        if (!ignore) setRegisteredTutors([]);
      })
      .finally(() => {
        if (!ignore) setCountsLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  function getTutorCountForSubject(subjectName) {
    return registeredTutors.filter((t) =>
      Array.isArray(t.subjects) &&
      t.subjects.some((s) => s.toLowerCase() === subjectName.toLowerCase())
    ).length;
  }

  const visibleSubjects =
    subjectTab === "all"
      ? POPULAR_SUBJECTS
      : POPULAR_SUBJECTS.filter((s) => s.category === subjectTab);

  const visibleTutors =
    tutorMediumFilter === "all"
      ? TOP_TUTORS
      : TOP_TUTORS.filter((t) => t.mediumTag === tutorMediumFilter);

  function handleHeroSearch(e) {
    e.preventDefault();
    if (user?.role === "student") {
      const params = new URLSearchParams();
      if (selectedSubject) params.set("subject", selectedSubject);
      if (selectedLevel) params.set("level", selectedLevel);
      navigate(`/student/tutors?${params.toString()}`);
    } else {
      navigate("/register");
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-slate-900">
      <Navbar />

      <main className="flex-1">
<<<<<<< HEAD
        {/* 1. HERO SECTION (BRAND LOGO & LOGIN BLUE GRADIENT) */}
        <section className="relative isolate overflow-hidden bg-linear-to-br from-blue-600 via-blue-700 to-blue-900 text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 text-white opacity-10"
            style={{
              backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)",
              backgroundSize: "22px 22px",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 -z-10 h-96 w-96 rounded-full bg-white/10 blur-2xl"
          />

          <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-14 sm:px-10 lg:grid-cols-12 lg:py-20">
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-xs">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-white" />
=======
        {/* 1. HERO SECTION */}
        <section className="relative overflow-hidden bg-linear-to-b from-slate-50 via-blue-50/40 to-white">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 pt-8 pb-12 sm:px-10 lg:grid-cols-12 lg:pt-10 lg:pb-14">
            <div className="space-y-5 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-blue-600" />
>>>>>>> feat/client-ui-updates
                Aligned with the Sri Lankan GCE O/L &amp; A/L syllabus
              </div>

              <h1 className="max-w-[17ch] text-4xl leading-[1.12] font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.4rem]">
                Find the right{" "}
                <span className="text-blue-200">verified tutor</span>, book in
                minutes.
              </h1>

              <p className="max-w-xl text-base leading-7 text-blue-100 sm:text-lg">
                Compare degree-qualified Sri Lankan tutors by subject, medium,
                hourly rate, and open timetable slots—all in one trusted
                platform.
              </p>

              <form
                onSubmit={handleHeroSearch}
                className="grid grid-cols-1 items-end gap-3 rounded-2xl border border-white/20 bg-white p-4 text-slate-900 shadow-2xl shadow-blue-950/30 sm:grid-cols-12"
              >
                <div className="min-w-0 sm:col-span-5">
                  <label htmlFor="hero-subject" className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Subject
                  </label>
                  <select
                    id="hero-subject"
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                    className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 transition focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/15"
                  >
                    <option value="">All subjects</option>
                    {SUBJECT_LIST.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div className="min-w-0 sm:col-span-4">
                  <label htmlFor="hero-level" className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Exam Level
                  </label>
                  <select
                    id="hero-level"
                    value={selectedLevel}
                    onChange={(e) => setSelectedLevel(e.target.value)}
                    className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 transition focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/15"
                  >
                    <option value="">All levels</option>
                    {LEVELS.map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-center text-sm font-semibold text-white shadow-sm shadow-blue-600/25 transition-all hover:bg-blue-700 hover:shadow-md ${focusRing}`}
                  >
                    <Icon name="search" className="h-4 w-4 shrink-0" />
                    Find Tutors
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs font-medium text-blue-100">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  Sinhala, English &amp; Tamil Mediums
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  1-on-1 Individual Classes
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  Admin-Approved Credentials
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <HeroVisual verifiedCount={registeredTutors.length} />
            </div>
          </div>
        </section>

        {/* 2. STATS RIBBON (CRISP LIGHT SURFACE WITH SOLID BRAND BLUE ACCENTS) */}
        <section
          aria-label="Platform highlights"
          className="border-b border-blue-100 bg-blue-50/70 py-10 text-slate-900"
        >
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-6 sm:px-10 lg:grid-cols-4">
            {[
              {
                icon: "shield",
                value: countsLoading ? "..." : `${registeredTutors.length}`,
                label: "Verified Tutors",
              },
              { icon: "users", value: "100%", label: "Credential Checked" },
              { icon: "book", value: `${SUBJECT_LIST.length}`, label: "O/L & A/L Subjects" },
              { icon: "star", value: "4.9 / 5", label: "Average Rating" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="flex items-center gap-4 rounded-2xl border border-blue-100 bg-white p-4 shadow-2xs"
              >
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-blue-600 text-white shadow-xs">
                  <Icon name={stat.icon} className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                    {stat.value}
                  </p>
                  <p className="text-xs font-semibold text-slate-600 sm:text-sm">
                    {stat.label}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. INTERACTIVE POPULAR SUBJECTS WITH LIVE TUTOR COUNTS (WHITE SECTION) */}
        <section
          id="subjects"
          className="scroll-mt-24 bg-white py-18"
        >
          <div className="mx-auto max-w-7xl px-6 sm:px-10">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold tracking-wider text-blue-600 uppercase">
                  Curriculum Coverage
                </p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                  Explore O/L &amp; A/L subjects
                </h2>
              </div>

              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Subject categories">
                {SUBJECT_CATEGORIES.map((tab) => {
                  const active = subjectTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSubjectTab(tab.id)}
                      className={`rounded-xl px-4 py-2 text-xs font-bold transition-all sm:text-sm ${
                        active
                          ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                          : "bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleSubjects.map((subject) => {
                const count = getTutorCountForSubject(subject.name);
                return (
                  <li key={subject.name}>
                    <Link
                      to={
                        user?.role === "student"
                          ? `/student/tutors?subject=${encodeURIComponent(subject.name)}`
                          : "/register"
                      }
                      className={`group flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-50/35 hover:shadow-md ${focusRing}`}
                    >
                      <div className="flex items-center gap-3.5">
                        <span
                          aria-hidden="true"
                          className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-sm font-extrabold ${subject.tone}`}
                        >
                          {subject.badge}
                        </span>
                        <div>
                          <p className="font-bold text-slate-900 group-hover:text-blue-700">
                            {subject.name}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {subject.stream}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                          count > 0
                            ? "bg-blue-50 text-blue-700 group-hover:bg-blue-600 group-hover:text-white"
                            : "bg-slate-100 text-slate-600 group-hover:bg-blue-600 group-hover:text-white"
                        }`}
                      >
                        {countsLoading
                          ? "..."
                          : `${count} ${count === 1 ? "tutor" : "tutors"}`}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* 4. INTERACTIVE HOW IT WORKS (BRAND ROYAL BLUE SECTION) */}
        <section
          id="how-it-works"
          className="relative isolate scroll-mt-24 overflow-hidden bg-linear-to-br from-blue-600 via-blue-700 to-blue-900 py-18 text-white"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 text-white opacity-10"
            style={{
              backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)",
              backgroundSize: "20px 20px",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 -z-10 h-96 w-96 rounded-full bg-white/10 blur-2xl"
          />

          <div className="mx-auto max-w-7xl px-6 sm:px-10">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <p className="inline-block rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold tracking-wider text-blue-100 uppercase">
                Simple 3-Step Workflow
              </p>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                How EduConnect works
              </h2>
              <p className="mt-2.5 text-sm leading-6 text-blue-100 sm:text-base">
                Click any step below to see how students and tutors connect
                without scheduling conflicts.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {STEPS.map((step, index) => {
                const isSelected = activeStep === index;
                return (
                  <button
                    key={step.title}
                    type="button"
                    onClick={() => setActiveStep(index)}
                    className={`group relative rounded-2xl border p-6 text-left backdrop-blur-xs transition-all duration-200 focus:outline-none ${
                      isSelected
                        ? "-translate-y-1 border-white/45 bg-white/20 text-white shadow-xl shadow-blue-950/25 ring-1 ring-white/35"
                        : "border-white/20 bg-white/12 text-white hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/18"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div
                        className={`grid h-12 w-12 place-items-center rounded-xl transition-colors ${
                          isSelected
                            ? "bg-white text-blue-700 shadow-sm"
                            : "bg-white/15 text-white group-hover:bg-white group-hover:text-blue-700"
                        }`}
                      >
                        <Icon
                          name={step.icon}
                          className="h-5 w-5"
                          filled={step.icon === "star"}
                        />
                      </div>
                      <span
                        className={`text-2xl font-extrabold transition-colors ${
                          isSelected ? "text-white/90" : "text-white/35"
                        }`}
                      >
                        {step.step}
                      </span>
                    </div>

                    <h3 className="mt-5 text-lg font-bold text-white">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-blue-100">
                      {step.text}
                    </p>

                    <div
                      className={`mt-4 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        isSelected
                          ? "bg-white/20 text-white"
                          : "bg-white/12 text-blue-100"
                      }`}
                    >
                      <Icon
                        name="check"
                        className="h-3.5 w-3.5 text-blue-200"
                      />
                      {step.highlight}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. WHY CHOOSE EDUCONNECT SPLIT SECTION (WHITE SECTION) */}
        <section
          id="why-educonnect"
          className="scroll-mt-24 bg-white py-18"
        >
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 sm:px-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div>
                <p className="text-xs font-bold tracking-wider text-blue-600 uppercase">
                  Built for Trust &amp; Results
                </p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                  Why students and parents choose EduConnect
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600 sm:text-base">
                  We verify every educator manually so families can book
                  lessons with complete confidence.
                </p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                {WHY_CHOOSE_US.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-5 transition-all hover:border-blue-300 hover:bg-blue-50/35"
                  >
                    <div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600 text-white shadow-xs">
                      <Icon name={item.icon} className="h-5 w-5" />
                    </div>
                    <h3 className="mt-3.5 text-base font-bold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-6 text-slate-600">
                      {item.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5">
<<<<<<< HEAD
              <div className="relative mx-auto max-w-sm overflow-hidden rounded-3xl bg-linear-to-br from-blue-600 via-blue-700 to-blue-900 p-6 text-white shadow-2xl shadow-blue-950/20">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10"
                />
                <div className="relative z-10 overflow-hidden rounded-2xl bg-blue-800/60">
                  {!whyImgError ? (
                    <img
                      src="/images/mentor-session.png"
                      alt="Verified EduConnect tutor"
                      onError={() => setWhyImgError(true)}
                      className="h-72 w-full object-cover object-top"
=======
              {/* 3D Pop-Out Mentor Verification Card (supports transparent PNG cutout) */}
              <div className="group/mentor relative mx-auto max-w-[22.5rem] pt-10">
                {/* Main Blue Card */}
                <div className="relative rounded-3xl bg-linear-to-br from-blue-600 via-blue-800 to-blue-950 px-5 pb-5 pt-0 text-white shadow-2xl shadow-blue-950/20 ring-1 ring-white/15">
                  {/* Subtle decorative glow & dots */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl"
                  >
                    <div
                      className="absolute inset-0 text-white opacity-12"
                      style={{
                        backgroundImage:
                          "radial-gradient(currentColor 1px, transparent 1px)",
                        backgroundSize: "16px 16px",
                      }}
>>>>>>> feat/client-ui-updates
                    />
                    <div className="absolute left-1/2 top-4 h-44 w-44 -translate-x-1/2 rounded-full bg-amber-300/25 blur-2xl" />
                  </div>

                  {/* Pop-out Portrait Container (extends -mt-10 above card top edge) */}
                  <div className="relative z-20 -mt-10 flex h-64 items-end justify-center overflow-visible">
                    {!whyImgError ? (
                      <img
                        src="/images/mentor-session.png"
                        alt="Verified EduConnect mentors"
                        onError={() => setWhyImgError(true)}
                        className="h-[112%] w-auto max-w-none origin-bottom object-contain object-bottom drop-shadow-[0_14px_20px_rgba(15,23,42,0.35)] transition-transform duration-300 ease-out group-hover/mentor:scale-[1.04]"
                      />
                    ) : (
                      <div className="flex h-56 flex-col items-center justify-end text-center">
                        <svg
                          viewBox="0 0 120 120"
                          className="h-44 w-44 text-white/90"
                          aria-hidden="true"
                        >
                          <circle cx="60" cy="44" r="19" fill="currentColor" />
                          <path
                            d="M18 120c0-24 19-40 42-40s42 16 42 40z"
                            fill="currentColor"
                          />
                        </svg>
                      </div>
                    )}
                  </div>

                  {/* Vetting Checklist Panel + Top-Left Floating Pill */}
                  <div className="relative z-20 space-y-2.5 rounded-2xl border border-white/15 bg-blue-950/55 p-4 pt-6 backdrop-blur-md">
                    <div className="animate-float absolute -top-5 -left-4 z-30 flex items-center gap-2 rounded-2xl border border-slate-200/90 bg-white/95 px-3 py-2 shadow-xl shadow-slate-900/15 backdrop-blur-md sm:-left-6">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-emerald-100 text-emerald-700">
                        <Icon name="shield" className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-[11px] font-extrabold text-slate-900">
                          NIC &amp; Degree
                        </p>
                        <p className="text-[10px] font-medium text-emerald-700">
                          Manually Checked
                        </p>
                      </div>
                    </div>

<<<<<<< HEAD
                <div className="relative z-10 mt-5 space-y-2.5 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-extrabold">Strict 3-Step Vetting</p>
                    <span className="rounded-lg bg-amber-400 px-2.5 py-0.5 text-xs font-extrabold text-slate-950">
                      Verified Only
                    </span>
=======
                    <div className="flex items-center justify-between gap-2 pt-2">
                      <p className="text-sm font-extrabold">Strict 3-Step Vetting</p>
                      <span className="rounded-lg bg-amber-400 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-950">
                        Verified Only
                      </span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-blue-100">
                      <li className="flex items-center gap-2">
                        <Icon name="check" className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                        National Identity Card (NIC) inspected
                      </li>
                      <li className="flex items-center gap-2">
                        <Icon name="check" className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                        University degree / teaching certificate verified
                      </li>
                      <li className="flex items-center gap-2">
                        <Icon name="check" className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                        Approved manually by EduConnect admin
                      </li>
                    </ul>
>>>>>>> feat/client-ui-updates
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6. TOP-RATED TUTORS (BRAND ROYAL BLUE CONTAINER WITH PURE WHITE CARDS INSIDE) */}
        <section
          id="find-tutors"
          className="relative isolate scroll-mt-24 overflow-hidden bg-linear-to-br from-blue-600 via-blue-700 to-blue-900 py-18 text-white"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 text-white opacity-10"
            style={{
              backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)",
              backgroundSize: "20px 20px",
            }}
          />

          <div className="mx-auto max-w-7xl px-6 sm:px-10">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold tracking-wider text-blue-100 uppercase">
                  Featured Educators
                </p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  Top rated this month
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: "all", label: "All Mediums" },
                  { id: "english", label: "English Medium" },
                  { id: "sinhala", label: "Sinhala Medium" },
                ].map((tab) => {
                  const active = tutorMediumFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setTutorMediumFilter(tab.id)}
                      className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                        active
                          ? "bg-white text-blue-700 shadow-sm"
                          : "border border-white/25 bg-white/15 text-white hover:bg-white/25"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {visibleTutors.map((tutor) => (
                <article
                  key={tutor.name}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-white/20 bg-white text-slate-900 shadow-xl shadow-blue-950/25 transition-all duration-200 hover:-translate-y-1 hover:shadow-2xl"
                >
                  <div className="p-2.5 pb-0">
                    <BrandPortraitFrame
                      name={tutor.name}
                      photo={tutor.photo}
                      heightClass="h-36"
                    />
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-700">
                          {tutor.name}
                        </h3>
                        <p className="mt-1 text-xs font-semibold text-blue-600">
                          {tutor.subject} · {tutor.level}
                        </p>
                      </div>
                      <VerifiedBadge />
                    </div>

                    <p className="mt-2 text-xs text-slate-600">{tutor.university}</p>
                    <p className="mt-1 text-xs font-medium text-slate-500">
                      Medium: {tutor.medium}
                    </p>

                    <div className="mt-auto pt-4">
                      <div className="flex items-center justify-between border-t border-slate-100 pt-3.5">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-800">
                          <Icon name="star" filled className="h-4 w-4 text-amber-500" />
                          {tutor.rating}
                          <span className="font-normal text-slate-500">
                            ({tutor.reviews})
                          </span>
                        </span>

                        <span className="text-sm font-extrabold text-slate-900">
                          {tutor.price}
                        </span>
                      </div>

                      <Link
                        to={user?.role === "student" ? "/student/tutors" : "/register"}
                        className={`mt-3.5 block w-full rounded-xl bg-blue-600 px-4 py-2.5 text-center text-xs font-semibold text-white transition-colors hover:bg-blue-700 ${focusRing}`}
                      >
                        View availability
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <div className="mt-9 text-center">
              <Link
                to={user?.role === "student" ? "/student/tutors" : "/register"}
                className={`inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-blue-700 shadow-md transition hover:bg-blue-50 ${focusRing}`}
              >
                Explore all verified tutors →
              </Link>
            </div>
          </div>
        </section>

        {/* 7. STUDENT & PARENT TESTIMONIALS (CRISP WHITE SECTION FOR ALTERNATING RHYTHM) */}
        <section className="bg-white py-18">
          <div className="mx-auto max-w-7xl px-6 sm:px-10">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <p className="inline-block rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold tracking-wider text-blue-600 uppercase">
                Community Feedback
              </p>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Trusted by students, parents &amp; educators
              </h2>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {TESTIMONIALS.map((item) => (
                <figure
                  key={item.author}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-slate-50/75 p-6 shadow-2xs transition-all hover:border-blue-200 hover:bg-white hover:shadow-md"
                >
                  <div>
                    <div className="flex gap-1 text-amber-500" aria-label="5 out of 5 stars">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Icon key={n} name="star" filled className="h-4 w-4" />
                      ))}
                    </div>
                    <blockquote className="mt-4 text-sm leading-6 text-slate-700">
                      &ldquo;{item.quote}&rdquo;
                    </blockquote>
                  </div>

                  <figcaption className="mt-6 flex items-center gap-3 border-t border-slate-200/80 pt-4">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-blue-600 text-xs font-bold text-white">
                      {item.initials}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{item.author}</p>
                      <p className="text-xs text-slate-500">{item.role}</p>
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* 8. FAQ ACCORDION (BRAND ROYAL BLUE SECTION WITH WHITE CARDS INSIDE) */}
        <section
          id="faq"
          className="relative isolate scroll-mt-24 overflow-hidden bg-linear-to-br from-blue-600 via-blue-700 to-blue-900 py-18 text-white"
        >
          <div className="mx-auto max-w-3xl px-6 sm:px-10">
            <div className="mb-10 text-center">
              <p className="text-xs font-bold tracking-wider text-blue-100 uppercase">
                Questions &amp; Answers
              </p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Frequently asked questions
              </h2>
            </div>

            <div className="space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="overflow-hidden rounded-2xl border border-white/20 bg-white text-slate-900 shadow-lg shadow-blue-950/20"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-bold text-slate-900 transition hover:bg-slate-50 sm:text-base"
                    >
                      <span>{item.q}</span>
                      <span
                        className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-bold transition-colors ${
                          isOpen
                            ? "bg-blue-600 text-white"
                            : "bg-blue-50 text-blue-700"
                        }`}
                      >
                        {isOpen ? "−" : "+"}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="border-t border-slate-100 px-6 pb-5 pt-3 text-sm leading-6 text-slate-600">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 9. TUTOR REGISTRATION CTA BANNER (WHITE SECTION) */}
        <section id="become-tutor" className="scroll-mt-24 bg-white py-18">
          <div className="mx-auto max-w-7xl px-6 sm:px-10">
            <div className="relative isolate overflow-hidden rounded-3xl bg-linear-to-br from-blue-600 via-blue-700 to-blue-900 px-7 py-12 text-white shadow-xl shadow-blue-950/20 sm:px-12">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 text-white opacity-10"
                style={{
                  backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)",
                  backgroundSize: "18px 18px",
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-20 -top-20 -z-10 h-72 w-72 rounded-full bg-white/15 blur-3xl"
              />

              <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                <div>
                  <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-blue-100 ring-1 ring-white/20">
                    For Educators &amp; Graduates
                  </span>
                  <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                    Share your expertise as a verified tutor
                  </h2>
                  <p className="mt-2.5 max-w-xl text-sm leading-6 text-blue-100 sm:text-base">
                    Create your teaching profile, upload your qualifications for
                    verification, and manage your students and weekly schedule
                    in one place.
                  </p>
                </div>

                <Link
                  to="/register"
                  className={`inline-flex h-12 shrink-0 items-center justify-center rounded-xl bg-white px-5 text-sm font-bold text-blue-700 shadow-md transition-all hover:bg-blue-50 hover:shadow-lg md:mr-6 ${focusRing}`}
                >
                  Apply as a tutor →
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 10. MULTI-COLUMN FOOTER */}
      <footer className="bg-slate-950 text-slate-300">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 sm:grid-cols-2 sm:px-10 lg:grid-cols-4">
          <div className="space-y-4">
            <div className="inline-block rounded-xl bg-white px-3.5 py-2">
              <img
                src="/educonnect-horizontal-color.svg"
                alt="EduConnect"
                className="h-8 w-auto object-contain"
              />
            </div>
            <p className="text-sm leading-6 text-slate-400">
              Sri Lanka&apos;s trusted student–tutor marketplace for verified
              GCE Ordinary Level and Advanced Level mentoring.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold tracking-wider text-white uppercase">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li><a href="/#subjects" className="hover:text-white">Subjects</a></li>
              <li><a href="/#how-it-works" className="hover:text-white">How It Works</a></li>
              <li><a href="/#why-educonnect" className="hover:text-white">Tutor Verification</a></li>
              <li><a href="/#faq" className="hover:text-white">FAQ</a></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold tracking-wider text-white uppercase">
              Popular Subjects
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>Combined Mathematics</li>
              <li>Physics &amp; Chemistry</li>
              <li>Biology (GCE A/L)</li>
              <li>ICT &amp; O/L Mathematics</li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold tracking-wider text-white uppercase">
              Get Started
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li><Link to="/register" className="hover:text-white">Register as Student</Link></li>
              <li><Link to="/register" className="hover:text-white">Apply as Tutor</Link></li>
              <li><Link to="/login" className="hover:text-white">Account Login</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800/80">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-6 text-xs text-slate-500 sm:flex-row sm:px-10">
            <p>© {COPYRIGHT_YEAR} EduConnect. All rights reserved.</p>
            <div className="flex flex-wrap justify-center gap-6">
              <span>Terms of Service</span>
              <span>Privacy Policy</span>
              <span>Contact Support</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}