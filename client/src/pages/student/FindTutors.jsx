import { useEffect, useState } from "react";
import { Link } from "react-router";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import StatusBadge from "../../components/ui/StatusBadge";
import {
  cardClass,
  errorBox,
  inputClass,
  labelClass,
  secondaryBtn,
} from "../../components/ui/styles";
import { DAYS, LEVELS, SUBJECTS } from "../../mocks/tutors";
import { getTutors } from "../../services/tutorService";
import { formatLKR } from "../../utils/format";

const EMPTY_FILTERS = {
  subject: "",
  level: "",
  maxPrice: "",
  minRating: "",
  day: "",
};

function TutorCard({ tutor }) {
  return (
    <article className={`${cardClass} flex flex-col`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            aria-hidden="true"
            className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-blue-100 text-lg font-bold text-blue-700"
          >
            {tutor.fullName.replace(/^(Eng\.|Dr\.|Mr\.|Ms\.)\s*/, "").charAt(0)}
          </div>
          <div>
            <h3 className="font-semibold leading-tight">{tutor.fullName}</h3>
            <p className="mt-0.5 text-sm text-slate-600">{tutor.subjects.join(", ")}</p>
          </div>
        </div>
        <StatusBadge status="verified" />
      </div>

      <p className="mt-4 flex-1 text-sm leading-6 text-slate-600">{tutor.headline}</p>

      <p className="mt-3 text-sm text-slate-500">{tutor.levels.join(" · ")}</p>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
        <div>
          <p className="text-sm font-semibold">
            {tutor.reviewCount > 0 ? `★ ${tutor.rating.toFixed(1)}` : "New tutor"}
            {tutor.reviewCount > 0 && (
              <span className="font-normal text-slate-500"> ({tutor.reviewCount})</span>
            )}
          </p>
          <p className="text-sm font-bold">{formatLKR(tutor.hourlyRate)} / hr</p>
        </div>

        <Link to={`/student/tutors/${tutor.id}`} className={secondaryBtn}>
          View profile
        </Link>
      </div>
    </article>
  );
}

export default function FindTutors() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [tutors, setTutors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  return (
    <DashboardLayout
      title="Find a tutor"
      subtitle="Search verified tutors by subject, level, price, rating and availability."
    >
      <form
        onSubmit={(e) => e.preventDefault()}
        className={`${cardClass} grid gap-4 sm:grid-cols-2 lg:grid-cols-5`}
      >
        <div>
          <label htmlFor="subject" className={labelClass}>Subject</label>
          <select id="subject" value={filters.subject} onChange={update("subject")} className={inputClass}>
            <option value="">All subjects</option>
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="level" className={labelClass}>Level</label>
          <select id="level" value={filters.level} onChange={update("level")} className={inputClass}>
            <option value="">All levels</option>
            {LEVELS.map((l) => (
              <option key={l} value={l}>{l}</option>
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
          <label htmlFor="minRating" className={labelClass}>Minimum rating</label>
          <select id="minRating" value={filters.minRating} onChange={update("minRating")} className={inputClass}>
            <option value="">Any rating</option>
            <option value="4.5">4.5 and above</option>
            <option value="4">4.0 and above</option>
            <option value="3">3.0 and above</option>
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
      </form>

      <div className="mt-6 flex items-center justify-between">
        <p className="text-sm text-slate-600" aria-live="polite">
          {loading ? "Searching..." : `${tutors.length} tutor${tutors.length === 1 ? "" : "s"} found`}
        </p>

        <button
          type="button"
          onClick={() => setFilters(EMPTY_FILTERS)}
          className="text-sm font-semibold text-blue-700 hover:underline"
        >
          Clear filters
        </button>
      </div>

      {error && <p className={`${errorBox} mt-4`}>{error}</p>}

      {!loading && !error && tutors.length === 0 && (
        <div className={`${cardClass} mt-4 text-center`}>
          <p className="font-medium">No tutors match these filters</p>
          <p className="mt-1 text-sm text-slate-600">
            Try a different subject, day or price range.
          </p>
        </div>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tutors.map((tutor) => (
          <TutorCard key={tutor.id} tutor={tutor} />
        ))}
      </div>
    </DashboardLayout>
  );
}
