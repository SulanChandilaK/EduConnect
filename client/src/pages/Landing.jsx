import React from 'react';
import { Link } from 'react-router';

/*
  Same layout, copy and colours as the submitted design (blue-600 brand, white, slate, emerald
  "Verified", amber stars). Only the finish changes: soft gradient washes, layered shadows,
  proper SVG icons instead of emoji, illustrated tutor tiles, floating chips and hover detail.

  Font: DM Sans. Add once to index.html:
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400..800&display=swap" rel="stylesheet" />

  Names, ratings and counts are sample data from the design.
*/

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';

const SUBJECTS = [
  { name: 'Combined Maths', count: '47 tutors' },
  { name: 'Physics', count: '35 tutors' },
  { name: 'Chemistry', count: '31 tutors' },
  { name: 'Biology', count: '28 tutors' },
  { name: 'ICT', count: '26 tutors' },
  { name: 'Commerce', count: '34 tutors' },
  { name: 'Mathematics', count: '55 tutors' },
  { name: 'Science', count: '48 tutors' },
  { name: 'English', count: '50 tutors' },
];

const STEPS = [
  { icon: 'search', title: '1. Search & filter', text: 'Browse verified tutors by subject, level, price, rating and free time slots.' },
  { icon: 'calendar', title: '2. Book a slot', text: 'Pick a time that works. Our system never double-books a tutor.' },
  { icon: 'star', title: '3. Learn & review', text: 'Join the class, then rate your tutor so other students can choose better.' },
];

const TOP_TUTORS = [
  { name: 'Eng. Kaveen Perera', subject: 'Combined Maths', rating: '4.95', price: 'LKR 2,500 / hr', tone: 'blue' },
  { name: 'Dr. Dilani Jayawardena', subject: 'A/L Biology', rating: '4.92', price: 'LKR 3,000 / hr', tone: 'sky' },
  { name: 'Mr. Nuwan Alwis', subject: 'A/L ICT', rating: '4.88', price: 'LKR 2,200 / hr', tone: 'indigo' },
];

/* ---------- building blocks ---------- */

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
  star: <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />,
  shield: (
    <>
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
};

function Icon({ name, className = 'h-4 w-4', filled = false }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill={filled ? 'currentColor' : 'none'}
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

const TONES = {
  blue: { bg: 'from-blue-100 via-blue-50 to-white', fg: 'text-blue-600' },
  sky: { bg: 'from-sky-100 via-blue-50 to-white', fg: 'text-sky-600' },
  indigo: { bg: 'from-indigo-100 via-blue-50 to-white', fg: 'text-indigo-600' },
};

/* Illustrated tutor tile. Pass `photo` to show a real image instead. */
function TutorArt({ name, tone = 'blue', photo, className = 'h-36' }) {
  if (photo) {
    return <img src={photo} alt={name} className={`w-full rounded-xl object-cover ${className}`} />;
  }
  const t = TONES[tone];
  return (
    <div
      role="img"
      aria-label={name}
      className={`relative w-full overflow-hidden rounded-xl bg-gradient-to-br ${t.bg} ${className}`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{ backgroundImage: 'radial-gradient(rgba(37,99,235,0.14) 1px, transparent 1px)', backgroundSize: '14px 14px' }}
      />
      <div aria-hidden="true" className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-white/70" />
      <div aria-hidden="true" className="absolute -left-8 bottom-2 h-24 w-24 rounded-full bg-blue-200/50" />
      <svg
        viewBox="0 0 120 120"
        className={`absolute inset-x-0 bottom-0 mx-auto h-[88%] w-auto ${t.fg}`}
        aria-hidden="true"
      >
        <circle cx="60" cy="46" r="19" fill="currentColor" opacity="0.9" />
        <path d="M18 120c0-24 19-40 42-40s42 16 42 40z" fill="currentColor" opacity="0.9" />
        <path d="M48 84l12 12 12-12" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
      </svg>
    </div>
  );
}

function VerifiedBadge() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/10">
      <Icon name="shield" className="h-3.5 w-3.5" />
      Verified
    </span>
  );
}

function Rating({ value, reviews }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-600">
      <Icon name="star" filled className="h-3.5 w-3.5 text-amber-500" />
      {value}
      {reviews && <span className="font-normal text-slate-400">({reviews})</span>}
    </span>
  );
}

/* ---------- page ---------- */

export default function Landing() {
  return (
    <div className="min-h-screen bg-white text-slate-900" style={{ fontFamily: "'DM Sans', ui-sans-serif, system-ui, sans-serif" }}>
      <style>{`
        @keyframes ec-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
        .ec-float { animation: ec-float 6s ease-in-out infinite; }
        .ec-float-slow { animation: ec-float 8s ease-in-out infinite; animation-delay: -3s; }
        @media (prefers-reduced-motion: reduce) { .ec-float, .ec-float-slow { animation: none; } }
      `}</style>

      {/* 1. Navbar */}
      <div className="sticky top-0 z-30 px-4 pt-4">
        <header className="mx-auto flex max-w-7xl items-center justify-between rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 px-6 py-3 text-white shadow-lg shadow-blue-600/25 ring-1 ring-white/15">
          <Link to="/" className={`rounded-md ${focusRing}`}>
            <img src="/educonnect-horizontal-color.svg" alt="EduConnect" className="h-11 w-auto brightness-0 invert" />
          </Link>

          <nav className="hidden items-center gap-1 text-sm font-bold md:flex" aria-label="Primary">
            {[
              ['#find-tutors', 'Find Tutors'],
              ['#how-it-works', 'How It Works'],
              ['#subjects', 'Subjects'],
              ['#become-tutor', 'Become a Tutor'],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                className={`rounded-lg px-3 py-2 text-blue-100 transition hover:bg-white/10 hover:text-white ${focusRing}`}
              >
                {label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <Link
              to="/login"
              className={`rounded-md text-sm font-semibold text-white underline-offset-4 transition hover:underline ${focusRing}`}
            >
              Log in
            </Link>
            <Link
              to="/register"
              className={`rounded-lg bg-white px-4 py-2 text-sm font-semibold text-blue-600 shadow-sm transition hover:bg-blue-50 hover:shadow-md ${focusRing}`}
            >
              Register
            </Link>
          </div>
        </header>
      </div>

      <main>
        {/* 2. Hero */}
        <div className="relative isolate overflow-hidden">
          <div aria-hidden="true" className="absolute -right-24 -top-10 -z-10 h-[28rem] w-[28rem] rounded-full bg-blue-200/40 blur-3xl" />
          <div aria-hidden="true" className="absolute -bottom-24 -left-20 -z-10 h-80 w-80 rounded-full bg-sky-100/70 blur-3xl" />
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10"
            style={{
              backgroundImage: 'radial-gradient(rgba(37,99,235,0.10) 1px, transparent 1px)',
              backgroundSize: '22px 22px',
              WebkitMaskImage: 'linear-gradient(to bottom, #000 0%, transparent 75%)',
              maskImage: 'linear-gradient(to bottom, #000 0%, transparent 75%)',
            }}
          />

          <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 pb-20 pt-14 md:grid-cols-12">
            <div className="space-y-6 md:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-inset ring-blue-600/10">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-60 motion-safe:animate-ping" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-600" />
                </span>
                Aligned with the Sri Lankan national syllabus
              </div>

              <h1 className="max-w-[18ch] text-2xl font-extrabold leading-[1.08] tracking-[-0.03em] text-slate-900 md:text-6xl">
                Find the right tutor, book in minutes.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-slate-600 md:text-lg">
                Compare verified O/L and A/L tutors by subject, price and rating. Book a class, pay securely, and leave a review after you learn.
              </p>

              {/* Quick search */}
              <div className="grid grid-cols-1 items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-[0_18px_40px_-18px_rgba(37,99,235,0.35)] ring-1 ring-slate-900/5 transition focus-within:ring-2 focus-within:ring-blue-500/40 sm:grid-cols-12">
                <div className="border-b border-slate-200 px-3 py-2 sm:col-span-5 sm:border-b-0 sm:border-r">
                  <label htmlFor="hero-subject" className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Subject</label>
                  <input
                    id="hero-subject"
                    type="text"
                    placeholder="Combined Maths"
                    defaultValue="Combined Maths"
                    className="mt-0.5 w-full bg-transparent text-sm font-medium text-slate-800 focus:outline-none"
                  />
                </div>
                <div className="px-3 py-2 sm:col-span-4">
                  <label htmlFor="hero-level" className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Level</label>
                  <input
                    id="hero-level"
                    type="text"
                    placeholder="GCE A/L"
                    defaultValue="GCE A/L"
                    className="mt-0.5 w-full bg-transparent text-sm font-medium text-slate-800 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <Link
                    to="/register"
                    className={`flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium text-white shadow-md shadow-blue-600/25 transition hover:bg-blue-700 hover:shadow-lg ${focusRing}`}
                  >
                    <Icon name="search" />
                    Search tutors
                  </Link>
                </div>
              </div>

              {/* Stats */}
              <div className="grid max-w-md grid-cols-3 divide-x divide-slate-200 rounded-xl border border-slate-200/70 bg-white/70 py-3 backdrop-blur">
                <div className="px-4">
                  <p className="text-2xl font-bold text-slate-900">500+</p>
                  <p className="text-xs font-medium text-slate-500">Verified tutors</p>
                </div>
                <div className="px-4">
                  <p className="text-2xl font-bold text-slate-900">4.9</p>
                  <p className="text-xs font-medium text-slate-500">Average rating</p>
                </div>
                <div className="px-4">
                  <p className="text-2xl font-bold text-slate-900">10,000+</p>
                  <p className="text-xs font-medium text-slate-500">Sessions taught</p>
                </div>
              </div>
            </div>

            {/* Featured tutor card */}
            <aside className="flex justify-center md:col-span-5" aria-label="Featured tutor">
              <div className="relative w-full max-w-sm">
                <div aria-hidden="true" className="absolute inset-4 -z-10 rounded-3xl bg-blue-500/20 blur-2xl" />

                {/* <div className="ec-float absolute -left-4 top-10 z-10 hidden items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-lg ring-1 ring-slate-900/5 sm:flex" aria-hidden="true">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                    <Icon name="calendar" className="h-4 w-4" />
                  </span>
                  Free time slots
                </div>
                <div className="ec-float-slow absolute -right-3 bottom-28 z-10 hidden items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-lg ring-1 ring-slate-900/5 sm:flex" aria-hidden="true">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <Icon name="shield" className="h-4 w-4" />
                  </span>
                  Never double-booked
                </div> */}

                <article className="space-y-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-[0_24px_50px_-20px_rgba(15,23,42,0.35)] ring-1 ring-slate-900/5">
                  <TutorArt name="Eng. Chamath Samarasinghe" tone="blue" className="h-44" />
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">Eng. Chamath Samarasinghe</h3>
                        <p className="text-xs text-slate-500">Combined Maths (A/L) • English & Sinhala</p>
                      </div>
                      <VerifiedBadge />
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                      <Rating value="4.95" reviews="128 reviews" />
                      <span className="text-sm font-bold text-slate-900">LKR 2,800 / hr</span>
                    </div>
                  </div>
                  <Link
                    to="/register"
                    className={`block w-full rounded-xl bg-blue-600 py-2.5 text-center text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-lg motion-reduce:transform-none ${focusRing}`}
                  >
                    Book a class
                  </Link>
                </article>
              </div>
            </aside>
          </section>
        </div>

        {/* 3. Popular subjects */}
        <section id="subjects" className="scroll-mt-24 border-y border-slate-100 bg-slate-50 py-8">
          <div className="mx-auto max-w-7xl px-6">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-400">Popular subjects</h2>
            <ul className="flex flex-wrap gap-3">
              {SUBJECTS.map((s) => (
                <li key={s.name}>
                  <Link
                    to="/register"
                    className={`group flex items-center gap-2 rounded-full border border-slate-200/80 bg-white px-4 py-2 text-xs font-medium text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md motion-reduce:transform-none ${focusRing}`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-blue-500 transition group-hover:scale-125" aria-hidden="true" />
                    {s.name}
                    <span className="text-slate-400">{s.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 4. How EduConnect works */}
        <section id="how-it-works" className="mx-auto max-w-7xl scroll-mt-24 px-6 py-20">
          <div className="mb-12">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">How EduConnect works</h2>
            <p className="mt-1 text-sm text-slate-500">From search to your first class in three steps.</p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <div
                key={step.title}
                className="relative space-y-3 overflow-hidden rounded-2xl border border-slate-100 bg-gradient-to-b from-slate-50 to-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg motion-reduce:transform-none"
              >
                <span aria-hidden="true" className="absolute right-5 top-2 text-7xl font-extrabold text-blue-600/[0.06]">{i + 1}</span>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600 ring-1 ring-inset ring-blue-600/10">
                  <Icon name={step.icon} className="h-5 w-5" filled={step.icon === 'star'} />
                </div>
                <h3 className="text-base font-bold text-slate-900">{step.title}</h3>
                <p className="text-sm leading-relaxed text-slate-600">{step.text}</p>
                {i < STEPS.length - 1 && (
                  <svg aria-hidden="true" viewBox="0 0 32 24" fill="none" className="absolute -right-8 top-1/2 hidden h-6 w-8 -translate-y-1/2 text-blue-300 md:block">
                    <path d="M2 12h24m0 0-6-6m6 6-6 6" stroke="currentColor" strokeWidth="2" strokeDasharray="3 4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* 5. Top rated this month */}
        <section id="find-tutors" className="mx-auto max-w-7xl scroll-mt-24 px-6 py-12">
          <div className="mb-8 flex items-end justify-between">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">Top rated this month</h2>
            <Link to="/register" className={`rounded-md text-sm font-semibold text-blue-600 transition hover:text-blue-700 ${focusRing}`}>
              See all tutors &rarr;
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {TOP_TUTORS.map((t) => (
              <article
                key={t.name}
                className="space-y-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm ring-1 ring-slate-900/[0.03] transition hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-900/10 motion-reduce:transform-none"
              >
                <TutorArt name={t.name} tone={t.tone} className="h-36" />
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{t.name}</h3>
                      <p className="mt-0.5 text-xs text-slate-500">{t.subject}</p>
                    </div>
                    <VerifiedBadge />
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <Rating value={t.rating} />
                    <span className="text-xs font-bold text-slate-900">{t.price}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 6. Are you a tutor? */}
        <section id="become-tutor" className="mx-auto max-w-7xl scroll-mt-24 px-6 py-12">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 to-blue-700 p-8 text-white shadow-xl shadow-blue-600/25 md:p-12">
            <div aria-hidden="true" className="absolute -right-20 -top-24 h-72 w-72 rounded-full border border-white/15" />
            <div aria-hidden="true" className="absolute -right-6 -top-10 h-44 w-44 rounded-full border border-white/20" />
            <div aria-hidden="true" className="absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-blue-400/30 blur-3xl" />
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                backgroundImage: 'radial-gradient(rgba(255,255,255,0.14) 1px, transparent 1px)',
                backgroundSize: '18px 18px',
                WebkitMaskImage: 'linear-gradient(to left, #000, transparent 60%)',
                maskImage: 'linear-gradient(to left, #000, transparent 60%)',
              }}
            />
            <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="space-y-2">
                <h2 className="text-2xl font-extrabold tracking-tight md:text-3xl">Are you a tutor?</h2>
                <p className="max-w-xl text-blue-100">
                  Create a profile, set your own timetable and get paid securely after every class.
                </p>
              </div>
              <Link
                to="/register"
                className={`whitespace-nowrap rounded-xl bg-white px-6 py-3 text-sm font-semibold text-blue-600 shadow-md transition hover:-translate-y-0.5 hover:bg-blue-50 hover:shadow-lg motion-reduce:transform-none ${focusRing}`}
              >
                Become a tutor
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 7. Footer */}
      <footer className="mx-auto flex max-w-7xl flex-col items-center justify-between border-t border-slate-100 px-6 py-8 text-xs text-slate-400 sm:flex-row">
        <p>&copy; 2026 EduConnect. All rights reserved.</p>
        <div className="mt-4 flex gap-6 font-medium sm:mt-0">
          <a href="#" className={`rounded-md transition hover:text-slate-600 ${focusRing}`}>Terms of Service</a>
          <a href="#" className={`rounded-md transition hover:text-slate-600 ${focusRing}`}>Privacy Policy</a>
          <a href="#" className={`rounded-md transition hover:text-slate-600 ${focusRing}`}>Contact</a>
        </div>
      </footer>
    </div>
  );
}