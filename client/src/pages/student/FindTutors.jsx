import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import StatusBadge from "../../components/ui/StatusBadge";
import WifiLoader from "../../components/ui/WifiLoader";
import {
  cardClass,
  errorBox,
  focusRing,
  inputClass,
  labelClass,
  primaryBtn,
  secondaryBtn,
} from "../../components/ui/styles";
import { DAYS } from "../../mocks/tutors";
import { getCatalogue } from "../../services/catalogueService";
import { getTutors } from "../../services/tutorService";
import { formatLKR } from "../../utils/format";

const EMPTY_FILTERS = {
  subject: "",
  level: "",
  maxPrice: "",
  minRating: "",
  day: "",
  sort: "recommended",
};

const FILTER_LABELS = {
  subject: "Subject",
  level: "Level",
  maxPrice: "Max LKR",
  minRating: "Min Rating",
  day: "Day",
};

const SORT_OPTIONS = [
  { value: "recommended", label: "Recommended (rating & slots)" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "newest", label: "Newest tutors" },
];

const ICONS = {
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  filter: <path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z" />,
  star: (
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  ),
  calendar: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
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
  x: <path d="M18 6 6 18M6 6l12 12" />,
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

function TutorCard({ tutor }) {
  const [imgError, setImgError] = useState(false);
  const initial = tutor.fullName
    .replace(/^(Eng\.|Dr\.|Mr\.|Ms\.)\s*/, "")
    .charAt(0);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-950/5 motion-reduce:transform-none motion-reduce:transition-none">
      <div className="relative h-40 w-full overflow-hidden bg-linear-to-br from-blue-600 via-blue-700 to-blue-900">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 text-white opacity-12"
          style={{
            backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)",
            backgroundSize: "14px 14px",
          }}
        />
        <div className="absolute right-3 top-3 z-20">
          <StatusBadge status="verified" />
        </div>

        {tutor.photo && !imgError ? (
          <img
            src={tutor.photo}
            alt={tutor.fullName}
            onError={() => setImgError(true)}
            className="relative z-10 mx-auto h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none"
          />
        ) : (
          <div className="relative z-10 flex h-full items-center justify-center">
            <div
              aria-hidden="true"
              className="grid h-16 w-16 place-items-center rounded-2xl bg-white/15 text-2xl font-extrabold text-white ring-1 ring-white/25 backdrop-blur-xs transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none"
            >
              {initial}
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div>
          <h3 className="text-base font-bold leading-snug text-slate-900 transition-colors group-hover:text-blue-700">
            {tutor.fullName}
          </h3>
          <p className="mt-1 text-xs font-semibold text-blue-700">
            {tutor.subjects.join(" · ")}
          </p>
        </div>

        <p className="mt-3 flex-1 text-sm leading-6 text-slate-600">
          {tutor.headline}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {tutor.levels.map((lvl) => (
            <span
              key={lvl}
              className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
            >
              {lvl}
            </span>
          ))}
          {typeof tutor.availableSlots === "number" && (
            <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700 ring-1 ring-blue-200/60">
              <Icon name="calendar" className="h-3 w-3" />
              {tutor.availableSlots} open{" "}
              {tutor.availableSlots === 1 ? "slot" : "slots"}
            </span>
          )}
        </div>

        <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-700">
              {tutor.reviewCount > 0 ? (
                <span className="inline-flex items-center gap-1">
                  <Icon name="star" filled className="h-3.5 w-3.5 text-amber-500" />
                  <span>{Number(tutor.rating).toFixed(1)}</span>
                  <span className="font-normal text-slate-500">
                    ({tutor.reviewCount})
                  </span>
                </span>
              ) : (
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  New tutor
                </span>
              )}
            </p>
            <p className="text-sm font-extrabold text-slate-900">
              {formatLKR(tutor.hourlyRate)}{" "}
              <span className="text-xs font-normal text-slate-500">/ hr</span>
            </p>
          </div>

          <Link
            to={`/student/tutors/${tutor.id}`}
            className={`${primaryBtn} w-full whitespace-nowrap`}
          >
            View profile
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function FindTutors() {
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => ({
    ...EMPTY_FILTERS,
    subject: searchParams.get("subject") || "",
    level: searchParams.get("level") || "",
  }));
  const [tutors, setTutors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [catalogue, setCatalogue] = useState({ subjects: [], levels: [] });
  const [catalogueLoading, setCatalogueLoading] = useState(true);
  const [catalogueError, setCatalogueError] = useState("");

  useEffect(() => {
    let ignore = false;
    setCatalogueLoading(true);
    setCatalogueError("");

    getCatalogue()
      .then((data) => !ignore && setCatalogue(data))
      .catch((err) => !ignore && setCatalogueError(err.message))
      .finally(() => !ignore && setCatalogueLoading(false));

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");

    getTutors(filters)
      .then((data) => !ignore && setTutors(data))
      .catch((err) => !ignore && setError(err.message))
      .finally(() => !ignore && setLoading(false));

    return () => {
      ignore = true;
    };
  }, [filters]);

  function update(field) {
    return (event) => setFilters({ ...filters, [field]: event.target.value });
  }

  const activeFilters = Object.entries(filters).filter(
    ([key, val]) => key !== "sort" && Boolean(val)
  );

  return (
    <DashboardLayout
      title="Find a tutor"
      subtitle="Search verified Sri Lankan tutors by subject, level, price, rating and availability."
    >
      <section
        aria-label="Tutor discovery overview"
        className="relative isolate mb-6 overflow-hidden rounded-2xl bg-linear-to-r from-blue-600 via-blue-700 to-blue-950 p-6 text-white shadow-lg shadow-blue-950/15 sm:p-7"
      >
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
          className="pointer-events-none absolute -right-16 -top-16 -z-10 h-56 w-56 rounded-full bg-blue-400/25 blur-3xl"
        />

        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-xs">
              <Icon name="users" className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold tracking-wider text-blue-200 uppercase">
                Verified Mentor Directory
              </p>
              <h2 className="mt-0.5 text-lg font-extrabold tracking-tight text-white sm:text-xl">
                {loading
                  ? "Searching verified tutors..."
                  : `${tutors.length} verified ${tutors.length === 1 ? "tutor" : "tutors"} available`}
              </h2>
              <p className="mt-1 text-xs leading-5 text-blue-100/90 sm:text-sm">
                Filter by syllabus level, hourly rate, rating, and open timetable slots to find the best match.
              </p>
            </div>
          </div>

          {activeFilters.length > 0 && (
            <button
              type="button"
              onClick={() => setFilters(EMPTY_FILTERS)}
              className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-xs font-bold text-blue-700 shadow-sm transition hover:bg-blue-50 motion-reduce:transition-none ${focusRing}`}
            >
              <Icon name="x" className="h-3.5 w-3.5" />
              Clear filters ({activeFilters.length})
            </button>
          )}
        </div>
      </section>

      <form
        onSubmit={(e) => e.preventDefault()}
        className={`${cardClass} space-y-4`}
      >
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-blue-50 text-blue-600 ring-1 ring-blue-200/60">
            <Icon name="filter" className="h-3.5 w-3.5" />
          </span>
          Filter tutors
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <div>
            <label htmlFor="subject" className={labelClass}>Subject</label>
            <select
              id="subject"
              disabled={catalogueLoading}
              value={filters.subject}
              onChange={update("subject")}
              className={`${inputClass} disabled:bg-slate-100`}
            >
              <option value="">
                {catalogueLoading ? "Loading subjects..." : "All subjects"}
              </option>
              {catalogue.subjects.map((s) => (
                <option key={s.id} value={s.name}>{s.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="level" className={labelClass}>Level</label>
            <select
              id="level"
              disabled={catalogueLoading}
              value={filters.level}
              onChange={update("level")}
              className={`${inputClass} disabled:bg-slate-100`}
            >
              <option value="">
                {catalogueLoading ? "Loading levels..." : "All levels"}
              </option>
              {catalogue.levels.map((l) => (
                <option key={l.id} value={l.name}>{l.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="maxPrice" className={labelClass}>Max price (LKR/hr)</label>
            <input
              id="maxPrice"
              type="number"
              min="0"
              step="100"
              placeholder="e.g. 2500"
              value={filters.maxPrice}
              onChange={update("maxPrice")}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="minRating" className={labelClass}>Min rating</label>
            <select id="minRating" value={filters.minRating} onChange={update("minRating")} className={inputClass}>
              <option value="">Any rating</option>
              <option value="4.5">4.5★ &amp; up</option>
              <option value="4">4.0★ &amp; up</option>
              <option value="3">3.0★ &amp; up</option>
            </select>
          </div>

          <div>
            <label htmlFor="day" className={labelClass}>Available on</label>
            <select id="day" value={filters.day} onChange={update("day")} className={inputClass}>
              <option value="">Any day</option>
              {DAYS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="sort" className={labelClass}>Sort by</label>
            <select id="sort" value={filters.sort} onChange={update("sort")} className={inputClass}>
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
        </div>

        {catalogueError && (
          <p role="alert" className={errorBox}>
            Could not load subjects and levels: {catalogueError}
          </p>
        )}
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-medium text-slate-600" aria-live="polite">
            {loading
              ? "Searching verified tutors..."
              : `${tutors.length} tutor${tutors.length === 1 ? "" : "s"} found`}
          </p>

          {activeFilters.map(([key, val]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilters({ ...filters, [key]: "" })}
              className={`inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-200 transition hover:bg-blue-100 motion-reduce:transition-none ${focusRing}`}
            >
              <span>
                {FILTER_LABELS[key]}:{" "}
                {key === "maxPrice" ? `LKR ${val}` : key === "minRating" ? `${val}★+` : val}
              </span>
              <Icon name="x" className="h-3 w-3" />
            </button>
          ))}
        </div>

        {activeFilters.length > 0 && (
          <button
            type="button"
            onClick={() => setFilters(EMPTY_FILTERS)}
            className={`rounded-lg px-2 py-1 text-sm font-semibold text-blue-700 transition hover:bg-blue-50 ${focusRing}`}
          >
            Clear all filters
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className={`${errorBox} mt-4 flex items-start justify-between gap-3`}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
            className={`rounded-lg p-1 text-red-700 transition hover:bg-red-100 ${focusRing}`}
          >
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>
      )}

      {loading && (
        <div className="mt-10 flex justify-center py-8">
          <WifiLoader text="Searching" />
        </div>
      )}

      {!loading && !error && tutors.length === 0 && (
        <div className={`${cardClass} mt-4 border-dashed border-slate-300 bg-slate-50/70 py-12 text-center`}>
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-200/70">
            <Icon name="search" className="h-7 w-7" />
          </div>
          <p className="text-base font-bold text-slate-900">
            No tutors match these filters
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
            Try removing a filter or choosing a different subject, day, or price range.
          </p>
          <button
            type="button"
            onClick={() => setFilters(EMPTY_FILTERS)}
            className={`${secondaryBtn} mt-5`}
          >
            Reset filters
          </button>
        </div>
      )}

      {!loading && tutors.length > 0 && (
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {tutors.map((tutor) => (
            <TutorCard key={tutor.id} tutor={tutor} />
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}