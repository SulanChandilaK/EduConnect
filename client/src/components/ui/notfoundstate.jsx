import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { homePathForRole, useAuth } from "../../context/AuthContext";
import { cardClass, primaryBtn, secondaryBtn } from "./styles";

const POPULAR_SUBJECTS = [
  "Combined Maths",
  "Physics",
  "Chemistry",
  "Biology",
  "ICT",
];

/**
 * Reusable interactive empty / not-found recovery card used across:
 * - Global 404 route (App.jsx)
 * - Missing Tutor listing (TutorDetail.jsx)
 * - Missing Tutor application (AdminApplicationDetail.jsx)
 */
export default function NotFoundState({
  badge = "Not Found",
  title = "We couldn't find what you're looking for",
  description = "The link may be outdated, moved, or no longer available. Use the quick actions below to get back on track.",
  showSubjectSearch = true,
  primaryAction,
  secondaryAction,
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  function handleSearch(e) {
    e.preventDefault();
    const trimmed = query.trim();
    if (user?.role === "student") {
      navigate(
        trimmed
          ? `/student/tutors?subject=${encodeURIComponent(trimmed)}`
          : "/student/tutors"
      );
    } else if (user?.role === "admin") {
      navigate("/admin");
    } else if (user?.role === "tutor") {
      navigate("/tutor");
    } else {
      navigate("/#subjects");
    }
  }

  const defaultPrimary = primaryAction || {
    to: user ? homePathForRole(user.role) : "/",
    label: user ? "Back to my dashboard" : "Back to home",
  };

  const defaultSecondary =
    secondaryAction ||
    (user?.role === "student"
      ? { to: "/student/tutors", label: "Browse all verified tutors" }
      : user?.role === "admin"
      ? { to: "/admin", label: "Back to verification queue" }
      : null);

  return (
    <div className={`${cardClass} mx-auto max-w-2xl py-10 text-center sm:px-10`}>
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-200/80">
        <svg
          viewBox="0 0 24 24"
          className="h-8 w-8"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
          <path d="M8.5 11h5" />
        </svg>
      </div>

      <span className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-extrabold tracking-wider text-blue-700 uppercase">
        {badge}
      </span>

      <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
        {title}
      </h2>

      <p className="mx-auto mt-2.5 max-w-md text-sm leading-6 text-slate-600 sm:text-base">
        {description}
      </p>

      {showSubjectSearch && (
        <div className="mx-auto mt-6 max-w-md">
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search a subject (e.g. Physics, ICT)..."
              className="h-11 flex-1 rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/15"
            />
            <button type="submit" className={`${primaryBtn} shrink-0`}>
              Search
            </button>
          </form>

          {(!user || user.role === "student") && (
            <div className="mt-5">
              <p className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                Jump straight to a subject
              </p>
              <div className="mt-2.5 flex flex-wrap justify-center gap-2">
                {POPULAR_SUBJECTS.map((subj) => (
                  <Link
                    key={subj}
                    to={
                      user?.role === "student"
                        ? `/student/tutors?subject=${encodeURIComponent(subj)}`
                        : "/#subjects"
                    }
                    className="rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                  >
                    {subj} →
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3 border-t border-slate-100 pt-6">
        <Link to={defaultPrimary.to} className={primaryBtn}>
          {defaultPrimary.label}
        </Link>

        {defaultSecondary && (
          <Link to={defaultSecondary.to} className={secondaryBtn}>
            {defaultSecondary.label}
          </Link>
        )}
      </div>
    </div>
  );
}