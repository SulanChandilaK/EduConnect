import { Link } from "react-router";
import Navbar from "../components/Navbar";

const COPYRIGHT_YEAR = new Date().getFullYear();

const focusRing =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

// Sample design data. Replace with backend data during integration.
const SUBJECTS = [
    { name: "Combined Maths", count: "47 tutors" },
    { name: "Physics", count: "35 tutors" },
    { name: "Chemistry", count: "31 tutors" },
    { name: "Biology", count: "28 tutors" },
    { name: "ICT", count: "26 tutors" },
    { name: "Commerce", count: "34 tutors" },
    { name: "Mathematics", count: "55 tutors" },
    { name: "Science", count: "48 tutors" },
    { name: "English", count: "50 tutors" },
];

const STEPS = [
    {
        icon: "search",
        title: "1. Search & filter",
        text: "Browse verified tutors by subject, level, price, rating and free time slots.",
    },
    {
        icon: "calendar",
        title: "2. Book a slot",
        text: "Pick a time that works. Our system prevents overlapping confirmed bookings.",
    },
    {
        icon: "star",
        title: "3. Learn & review",
        text: "Join the class, then rate your tutor so other students can choose better.",
    },
];

const TOP_TUTORS = [
    {
        name: "Eng. Kaveen Perera",
        subject: "Combined Maths",
        rating: "4.95",
        price: "LKR 2,500 / hr",
    },
    {
        name: "Dr. Dilani Jayawardena",
        subject: "A/L Biology",
        rating: "4.92",
        price: "LKR 3,000 / hr",
    },
    {
        name: "Mr. Nuwan Alwis",
        subject: "A/L ICT",
        rating: "4.88",
        price: "LKR 2,200 / hr",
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

function TutorArt({ name, photo, className = "h-36" }) {
    if (photo) {
        return (
            <img
                src={photo}
                alt={name}
                className={`w-full rounded-xl object-cover ${className}`}
            />
        );
    }

    return (
        <div
            role="img"
            aria-label={`Illustration representing ${name}`}
            className={`relative w-full overflow-hidden rounded-xl bg-linear-to-br from-blue-100 via-blue-50 to-white ${className}`}
        >
            <div
                aria-hidden="true"
                className="absolute inset-0 text-blue-600 opacity-10"
                style={{
                    backgroundImage:
                        "radial-gradient(currentColor 1px, transparent 1px)",
                    backgroundSize: "14px 14px",
                }}
            />

            <div
                aria-hidden="true"
                className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-white/70"
            />

            <div
                aria-hidden="true"
                className="absolute -left-8 bottom-2 h-24 w-24 rounded-full bg-blue-200/50"
            />

            <svg
                viewBox="0 0 120 120"
                className="absolute inset-x-0 bottom-0 mx-auto h-[88%] w-auto text-blue-600"
                aria-hidden="true"
            >
                <circle
                    cx="60"
                    cy="46"
                    r="19"
                    fill="currentColor"
                    opacity="0.9"
                />

                <path
                    d="M18 120c0-24 19-40 42-40s42 16 42 40z"
                    fill="currentColor"
                    opacity="0.9"
                />

                <path
                    d="M48 84l12 12 12-12"
                    fill="none"
                    stroke="white"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.8"
                />
            </svg>
        </div>
    );
}

function VerifiedBadge() {
    return (
        <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/10 ring-inset">
            <Icon name="shield" className="h-3.5 w-3.5" />
            Verified
        </span>
    );
}

function Rating({ value, reviews }) {
    return (
        <span className="inline-flex flex-wrap items-center gap-1 text-xs font-semibold text-slate-700">
            <Icon
                name="star"
                filled
                className="h-3.5 w-3.5 text-amber-500"
            />

            {value}

            {reviews && (
                <span className="font-normal text-slate-500">
                    ({reviews})
                </span>
            )}
        </span>
    );
}

export default function Landing() {
    return (
        <div className="flex min-h-screen flex-col bg-white font-sans text-slate-900">
            <Navbar />

            <main className="flex-1">
                {/* Hero */}
                <section className="bg-slate-50">
                    <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-14 sm:px-10 lg:grid-cols-12 lg:py-20">
                        <div className="space-y-6 lg:col-span-7">
                            <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                                <span
                                    aria-hidden="true"
                                    className="h-2 w-2 rounded-full bg-blue-600"
                                />

                                Aligned with the Sri Lankan national syllabus
                            </div>

                            <h1 className="max-w-[18ch] text-4xl leading-tight font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
                                Find the right tutor, book in minutes.
                            </h1>

                            <p className="max-w-xl text-base leading-7 text-slate-600">
                                Compare verified O/L and A/L tutors by subject,
                                price and rating. Book a class, pay securely,
                                and leave a review after you learn.
                            </p>

                            {/* Search preview */}
                            <div className="grid grid-cols-1 items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-12">
                                <div className="min-w-0 sm:col-span-5">
                                    <label
                                        htmlFor="hero-subject"
                                        className="mb-2 block text-xs font-semibold text-slate-700"
                                    >
                                        Subject
                                    </label>

                                    <input
                                        id="hero-subject"
                                        type="text"
                                        defaultValue="Combined Maths"
                                        placeholder="Select a subject"
                                        className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 transition placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/15"
                                    />
                                </div>

                                <div className="min-w-0 sm:col-span-4">
                                    <label
                                        htmlFor="hero-level"
                                        className="mb-2 block text-xs font-semibold text-slate-700"
                                    >
                                        Level
                                    </label>

                                    <input
                                        id="hero-level"
                                        type="text"
                                        defaultValue="GCE A/L"
                                        placeholder="Select a level"
                                        className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 transition placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/15"
                                    />
                                </div>

                                <div className="sm:col-span-3">
                                    <Link
                                        to="/register"
                                        className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-blue-700 ${focusRing}`}
                                    >
                                        <Icon
                                            name="search"
                                            className="h-4 w-4 shrink-0"
                                        />
                                        Search tutors
                                    </Link>
                                </div>
                            </div>

                            {/* Sample statistics */}
                            <div className="grid max-w-lg grid-cols-3 gap-4">
                                <div>
                                    <p className="text-2xl font-bold">
                                        500+
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        Verified tutors
                                    </p>
                                </div>

                                <div>
                                    <p className="text-2xl font-bold">
                                        4.9
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        Average rating
                                    </p>
                                </div>

                                <div>
                                    <p className="text-2xl font-bold">
                                        10,000+
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        Sessions taught
                                    </p>
                                </div>
                            </div>

                            <p className="text-xs leading-5 text-slate-500">
                                Development preview: tutor profiles, ratings,
                                counts and statistics are sample data. Search
                                and booking links currently open registration.
                            </p>
                        </div>

                        {/* Featured tutor */}
                        <aside
                            className="flex justify-center lg:col-span-5"
                            aria-label="Featured sample tutor"
                        >
                            <article className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-lg shadow-slate-900/5">
                                <TutorArt
                                    name="Eng. Chamath Samarasinghe"
                                    className="h-44"
                                />

                                <div>
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <h2 className="text-base font-bold">
                                                Eng. Chamath Samarasinghe
                                            </h2>

                                            <p className="mt-1 text-xs leading-5 text-slate-500">
                                                Combined Maths (A/L) • English
                                                &amp; Sinhala
                                            </p>
                                        </div>

                                        <VerifiedBadge />
                                    </div>

                                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                                        <Rating
                                            value="4.95"
                                            reviews="128 reviews"
                                        />

                                        <span className="text-sm font-semibold">
                                            LKR 2,800 / hr
                                        </span>
                                    </div>
                                </div>

                                <Link
                                    to="/register"
                                    className={`block w-full rounded-xl bg-blue-600 px-4 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-blue-700 ${focusRing}`}
                                >
                                    Book a class
                                </Link>
                            </article>
                        </aside>
                    </div>
                </section>

                {/* Popular subjects */}
                <section
                    id="subjects"
                    className="scroll-mt-24 border-y border-slate-200 bg-white py-8"
                >
                    <div className="mx-auto max-w-7xl px-6 sm:px-10">
                        <h2 className="mb-4 text-xl font-bold tracking-tight">
                            Popular subjects
                        </h2>

                        <ul className="flex flex-wrap gap-3">
                            {SUBJECTS.map((subject) => (
                                <li key={subject.name}>
                                    <Link
                                        to="/register"
                                        className={`inline-flex flex-wrap items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 ${focusRing}`}
                                    >
                                        {subject.name}

                                        <span className="text-slate-500">
                                            · {subject.count}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                {/* How it works */}
                <section
                    id="how-it-works"
                    className="scroll-mt-24 bg-slate-50"
                >
                    <div className="mx-auto max-w-7xl px-6 py-16 sm:px-10">
                        <div className="mb-8">
                            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                                How EduConnect works
                            </h2>

                            <p className="mt-2 text-sm leading-6 text-slate-600">
                                From search to your first class in three steps.
                            </p>
                        </div>

                        <div className="grid gap-6 md:grid-cols-3">
                            {STEPS.map((step) => (
                                <article
                                    key={step.title}
                                    className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                                >
                                    <div className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-600">
                                        <Icon
                                            name={step.icon}
                                            className="h-5 w-5"
                                            filled={step.icon === "star"}
                                        />
                                    </div>

                                    <h3 className="text-base font-bold">
                                        {step.title}
                                    </h3>

                                    <p className="text-sm leading-6 text-slate-600">
                                        {step.text}
                                    </p>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Top-rated tutors */}
                <section
                    id="find-tutors"
                    className="mx-auto max-w-7xl scroll-mt-24 px-6 py-16 sm:px-10"
                >
                    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                            Top rated this month
                        </h2>

                        <Link
                            to="/register"
                            className={`rounded-md text-sm font-semibold text-blue-700 hover:underline ${focusRing}`}
                        >
                            See all tutors →
                        </Link>
                    </div>

                    <div className="grid gap-6 md:grid-cols-3">
                        {TOP_TUTORS.map((tutor) => (
                            <article
                                key={tutor.name}
                                className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
                            >
                                <TutorArt name={tutor.name} />

                                <div>
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <h3 className="text-sm font-bold">
                                                {tutor.name}
                                            </h3>

                                            <p className="mt-1 text-xs text-slate-500">
                                                {tutor.subject}
                                            </p>
                                        </div>

                                        <VerifiedBadge />
                                    </div>

                                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                                        <Rating value={tutor.rating} />

                                        <span className="text-xs font-semibold">
                                            {tutor.price}
                                        </span>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                </section>

                {/* Tutor registration banner */}
                <section
                    id="become-tutor"
                    className="scroll-mt-24 bg-slate-50"
                >
                    <div className="mx-auto max-w-7xl px-6 py-16 sm:px-10">
                        <div className="relative isolate overflow-hidden rounded-3xl bg-linear-to-br from-blue-600 to-blue-950 px-7 py-10 text-white sm:px-10">
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute -right-16 -top-24 -z-10 h-80 w-80 rounded-full bg-white/8"
                            />

                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute -bottom-32 -left-16 -z-10 h-64 w-64 rounded-full bg-white/8"
                            />

                            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                                <div>
                                    <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                                        Are you a tutor?
                                    </h2>

                                    <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100">
                                        Create a profile, set your own
                                        timetable and manage your bookings
                                        and earnings in one place.
                                    </p>
                                </div>

                                <Link
                                    to="/register"
                                    className={`shrink-0 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-50 ${focusRing}`}
                                >
                                    Become a tutor
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            {/* Footer matches the authentication pages */}
            <footer className="flex flex-col items-center justify-between gap-4 border-t border-slate-200 px-6 py-6 text-xs text-slate-500 sm:flex-row sm:px-10">
                <p>
                    © {COPYRIGHT_YEAR} EduConnect. All rights reserved.
                </p>

                <div className="flex flex-wrap justify-center gap-5">
                    <span>Terms of Service</span>
                    <span>Privacy Policy</span>
                    <span>Contact</span>
                </div>
            </footer>
        </div>
    );
}