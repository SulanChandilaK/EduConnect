import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import StatusBadge from "../../components/ui/StatusBadge";
import WifiLoader from "../../components/ui/WifiLoader";
import {
  cardClass,
  errorBox,
  focusRing,
  primaryBtn,
  secondaryBtn,
} from "../../components/ui/styles";
import { useAuth } from "../../context/AuthContext";
import { getTutorReviews } from "../../services/reviewService";
import { getTutorProfile } from "../../services/tutorProfileService";
import { getMyAvailability, getMyBookings } from "../../services/tutorService";
import { formatDate, formatTime, weekdayOf } from "../../utils/format";

const ICONS = {
  calendar: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </>
  ),
  star: (
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  ),
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  arrowRight: <path d="M5 12h14m-7-7 7 7-7 7" />,
  chevronLeft: <path d="m15 18-6-6 6-6" />,
  chevronRight: <path d="m9 18 6-6-6-6" />,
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

// 7 consecutive days starting at offsetDays from today, as YYYY-MM-DD
function getSevenDays(offsetDays = 0) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays + i);
    return d.toLocaleDateString("en-CA");
  });
}

// Average rating and reviews per month, oldest first
function monthlyTrend(reviews) {
  const months = {};
  for (const r of reviews) {
    const key = new Date(r.createdAt).toLocaleDateString("en-CA").slice(0, 7);
    (months[key] ||= []).push(r);
  }
  return Object.keys(months)
    .sort()
    .map((key) => {
      const items = months[key];
      const average =
        items.reduce((sum, r) => sum + r.rating, 0) / items.length;
      return {
        key,
        label: new Date(`${key}-01T00:00:00`).toLocaleDateString("en-GB", {
          month: "short",
          year: "numeric",
        }),
        count: items.length,
        average,
        reviews: items,
      };
    });
}

const FILTER_TABS = [
  { value: "all", label: "All activity" },
  { value: "accepted", label: "Accepted" },
  { value: "pending", label: "Pending" },
  { value: "open", label: "Open slots" },
];

export default function TutorInsights() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [ratings, setRatings] = useState(null);
  const [error, setError] = useState("");

  // Interactive controls
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDate, setSelectedDate] = useState(() => getSevenDays(0)[0]);
  const [slotFilter, setSlotFilter] = useState("all");
  const [selectedMonthKey, setSelectedMonthKey] = useState(null);

  useEffect(() => {
    let ignore = false;

    Promise.all([getMyBookings(user), getMyAvailability(user)])
      .then(
        ([bookings, availability]) =>
          !ignore && setData({ bookings, availability })
      )
      .catch((err) => !ignore && setError(err.message));

    // Loaded separately: unverified tutors have no public reviews yet
    getTutorProfile()
      .then((p) => getTutorReviews(p.id, { page: 1, limit: 50 }))
      .then((r) => !ignore && setRatings(r))
      .catch(
        () => !ignore && setRatings({ rating: 0, reviewCount: 0, reviews: [] })
      );

    return () => {
      ignore = true;
    };
  }, [user]);

  const days = useMemo(() => getSevenDays(weekOffset), [weekOffset]);

  // Ensure selectedDate stays inside the visible 7-day window when switching weeks
  const activeDate = days.includes(selectedDate) ? selectedDate : days[0];

  const scheduleByDay = useMemo(() => {
    if (!data) return {};
    const map = {};
    for (const date of days) {
      const booked = data.bookings
        .filter(
          (b) => b.date === date && ["pending", "accepted"].includes(b.status)
        )
        .sort((a, b) => a.time.localeCompare(b.time));
      const taken = booked.map((b) => b.time);
      const open = (data.availability[weekdayOf(date)] ?? [])
        .filter((t) => !taken.includes(t))
        .sort();

      map[date] = {
        booked,
        accepted: booked.filter((b) => b.status === "accepted"),
        pending: booked.filter((b) => b.status === "pending"),
        open,
      };
    }
    return map;
  }, [data, days]);

  const totals = useMemo(() => {
    let accepted = 0;
    let pending = 0;
    let open = 0;
    for (const d of days) {
      const entry = scheduleByDay[d];
      if (!entry) continue;
      accepted += entry.accepted.length;
      pending += entry.pending.length;
      open += entry.open.length;
    }
    return { accepted, pending, open };
  }, [days, scheduleByDay]);

  const trend = useMemo(
    () => monthlyTrend(ratings?.reviews ?? []),
    [ratings?.reviews]
  );

  const activeMonth = selectedMonthKey
    ? trend.find((m) => m.key === selectedMonthKey) ?? null
    : null;

  const activeDayData = scheduleByDay[activeDate] ?? {
    booked: [],
    accepted: [],
    pending: [],
    open: [],
  };

  const filteredBookings = activeDayData.booked.filter((b) => {
    if (slotFilter === "all") return true;
    if (slotFilter === "accepted") return b.status === "accepted";
    if (slotFilter === "pending") return b.status === "pending";
    return false;
  });

  const showOpenSlots = slotFilter === "all" || slotFilter === "open";
  const todayStr = new Date().toLocaleDateString("en-CA");

  return (
    <DashboardLayout
      title="Schedule & ratings"
      subtitle="Explore your upcoming 7-day calendar, open time slots, and monthly student ratings."
      actions={
        <div className="flex flex-wrap gap-2">
          <Link to="/tutor/availability" className={secondaryBtn}>
            <Icon name="calendar" className="h-4 w-4" />
            Edit availability
          </Link>
          <Link to="/tutor" className={primaryBtn}>
            Manage requests
            <Icon name="arrowRight" className="h-4 w-4" />
          </Link>
        </div>
      }
    >
      {/* Royal-Blue Interactive Summary Strip */}
      <section
        aria-label="Schedule overview"
        className="relative isolate mb-6 overflow-hidden rounded-2xl bg-linear-to-r from-blue-600 via-blue-700 to-blue-950 p-6 text-white shadow-lg shadow-blue-950/15 sm:p-7"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 text-white opacity-10"
          style={{
            backgroundImage:
              "radial-gradient(currentColor 1px, transparent 1px)",
            backgroundSize: "18px 18px",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 -z-10 h-56 w-56 rounded-full bg-blue-400/25 blur-3xl"
        />

        <div className="flex flex-col items-start justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <p className="text-xs font-bold tracking-wider text-blue-200 uppercase">
              {weekOffset === 0
                ? "Next 7 days"
                : `${formatDate(days[0])} – ${formatDate(days[6])}`}
            </p>
            <h2 className="mt-0.5 text-lg font-extrabold tracking-tight text-white sm:text-xl">
              {data
                ? `${totals.accepted} accepted ${
                    totals.accepted === 1 ? "session" : "sessions"
                  }`
                : "Loading your schedule..."}
            </h2>
            <p className="mt-1 text-sm text-blue-100/90">
              {ratings?.reviewCount
                ? `Rated ${Number(ratings.rating).toFixed(1)} of 5 from ${
                    ratings.reviewCount
                  } ${ratings.reviewCount === 1 ? "review" : "reviews"}`
                : "No student reviews yet"}
            </p>
          </div>

          {/* Clickable Quick Stats */}
          {data && (
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setSlotFilter("accepted")}
                className={`rounded-xl px-3.5 py-2 text-left transition ${focusRing} ${
                  slotFilter === "accepted"
                    ? "bg-white text-blue-900 shadow-sm"
                    : "bg-white/15 text-white ring-1 ring-white/25 hover:bg-white/25"
                }`}
              >
                <span className="block text-xs font-medium opacity-80">
                  Accepted
                </span>
                <span className="text-lg font-extrabold">{totals.accepted}</span>
              </button>

              <button
                type="button"
                onClick={() => setSlotFilter("pending")}
                className={`rounded-xl px-3.5 py-2 text-left transition ${focusRing} ${
                  slotFilter === "pending"
                    ? "bg-white text-blue-900 shadow-sm"
                    : "bg-white/15 text-white ring-1 ring-white/25 hover:bg-white/25"
                }`}
              >
                <span className="block text-xs font-medium opacity-80">
                  Pending
                </span>
                <span className="text-lg font-extrabold">{totals.pending}</span>
              </button>

              <button
                type="button"
                onClick={() => setSlotFilter("open")}
                className={`rounded-xl px-3.5 py-2 text-left transition ${focusRing} ${
                  slotFilter === "open"
                    ? "bg-white text-blue-900 shadow-sm"
                    : "bg-white/15 text-white ring-1 ring-white/25 hover:bg-white/25"
                }`}
              >
                <span className="block text-xs font-medium opacity-80">
                  Open slots
                </span>
                <span className="text-lg font-extrabold">{totals.open}</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className={`${errorBox} mb-6 flex items-start justify-between gap-3`}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
            className={`rounded-md p-0.5 text-red-700 transition hover:bg-red-100 ${focusRing}`}
          >
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>
      )}

      {!data ? (
        !error && (
          <div className="py-12">
            <WifiLoader text="Loading schedule" />
          </div>
        )
      ) : (
        <div className="space-y-6">
          {/* Week Navigation & Filter Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setWeekOffset((w) => Math.max(0, w - 7))}
                disabled={weekOffset === 0}
                aria-label="Previous 7 days"
                className={`grid h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:border-blue-300 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`}
              >
                <Icon name="chevronLeft" className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setWeekOffset(0)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${focusRing} ${
                  weekOffset === 0
                    ? "border-blue-200 bg-blue-50 text-blue-700"
                    : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:text-blue-700"
                }`}
              >
                Today
              </button>

              <button
                type="button"
                onClick={() => setWeekOffset((w) => w + 7)}
                aria-label="Next 7 days"
                className={`grid h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:border-blue-300 hover:text-blue-700 ${focusRing}`}
              >
                <Icon name="chevronRight" className="h-4 w-4" />
              </button>
            </div>

            <div
              role="tablist"
              aria-label="Filter day details"
              className="flex flex-wrap gap-2"
            >
              {FILTER_TABS.map((tab) => {
                const active = slotFilter === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSlotFilter(tab.value)}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all motion-reduce:transition-none ${focusRing} ${
                      active
                        ? "bg-blue-600 text-white shadow-xs shadow-blue-600/25"
                        : "border border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:bg-blue-50/50 hover:text-blue-700"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive 7-Day Selector Strip */}
          <section
            aria-label="Weekly calendar"
            className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7"
          >
            {days.map((date) => {
              const info = scheduleByDay[date];
              const isSelected = date === activeDate;
              const isToday = date === todayStr;
              const dayName = weekdayOf(date).slice(0, 3);
              const dayNum = new Date(`${date}T00:00:00`).getDate();

              return (
                <button
                  key={date}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedDate(date)}
                  className={`flex flex-col rounded-2xl border p-3.5 text-left transition-all duration-150 motion-reduce:transition-none ${focusRing} ${
                    isSelected
                      ? "border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/25"
                      : "border-slate-200/90 bg-white text-slate-900 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-sm"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span
                      className={`text-xs font-bold uppercase ${
                        isSelected ? "text-blue-100" : "text-slate-500"
                      }`}
                    >
                      {dayName}
                    </span>
                    {isToday && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                          isSelected
                            ? "bg-white/20 text-white"
                            : "bg-blue-50 text-blue-700"
                        }`}
                      >
                        Today
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-2xl font-extrabold tracking-tight">
                    {dayNum}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                    {info.accepted.length > 0 && (
                      <span
                        className={`rounded-md px-1.5 py-0.5 ${
                          isSelected
                            ? "bg-white/20 text-white"
                            : "bg-blue-50 text-blue-700"
                        }`}
                      >
                        {info.accepted.length} booked
                      </span>
                    )}
                    {info.pending.length > 0 && (
                      <span
                        className={`rounded-md px-1.5 py-0.5 ${
                          isSelected
                            ? "bg-amber-300/30 text-white"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {info.pending.length} pending
                      </span>
                    )}
                    {info.booked.length === 0 && info.open.length > 0 && (
                      <span
                        className={`rounded-md px-1.5 py-0.5 ${
                          isSelected
                            ? "bg-white/15 text-blue-50"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {info.open.length} open
                      </span>
                    )}
                    {info.booked.length === 0 && info.open.length === 0 && (
                      <span
                        className={
                          isSelected ? "text-blue-200" : "text-slate-400"
                        }
                      >
                        No slots
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </section>

          {/* Selected Day Detail Panel */}
          <section className={cardClass}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-200/60">
                  <Icon name="calendar" className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {weekdayOf(activeDate)}, {formatDate(activeDate)}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {activeDayData.booked.length} scheduled ·{" "}
                    {activeDayData.open.length} open{" "}
                    {activeDayData.open.length === 1 ? "slot" : "slots"}
                  </p>
                </div>
              </div>

              {slotFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => setSlotFilter("all")}
                  className={`text-xs font-semibold text-blue-700 hover:underline ${focusRing}`}
                >
                  Show all activity
                </button>
              )}
            </div>

            {filteredBookings.length === 0 &&
            (!showOpenSlots || activeDayData.open.length === 0) ? (
              <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center">
                <p className="text-sm font-bold text-slate-900">
                  Nothing matching this filter on {formatDate(activeDate)}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Pick another day above or change your filter tab.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-5">
                {filteredBookings.length > 0 && (
                  <ul className="space-y-3">
                    {filteredBookings.map((b) => (
                      <li
                        key={b.id}
                        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-200/70 bg-blue-50/40 p-4 transition hover:border-blue-300"
                      >
                        <div className="flex items-start gap-3">
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-600 text-white shadow-xs">
                            <Icon name="clock" className="h-4.5 w-4.5" />
                          </span>
                          <div>
                            <p className="text-sm font-extrabold text-slate-900">
                              {formatTime(b.time)} · {b.subject}
                            </p>
                            <p className="mt-0.5 text-xs font-medium text-slate-600">
                              With{" "}
                              <strong className="text-slate-800">
                                {b.studentName || "Student"}
                              </strong>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <StatusBadge status={b.status} />
                          <Link
                            to="/tutor"
                            className={`rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-50 ${focusRing}`}
                          >
                            View
                          </Link>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {showOpenSlots && activeDayData.open.length > 0 && (
                  <div>
                    <p className="mb-2.5 text-xs font-bold tracking-wide text-slate-500 uppercase">
                      Available open slots
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {activeDayData.open.map((slot) => (
                        <span
                          key={slot}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
                        >
                          <Icon
                            name="clock"
                            className="h-3.5 w-3.5 text-slate-400"
                          />
                          {formatTime(slot)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Interactive Monthly Rating Trend */}
      <section className={`${cardClass} mt-6`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-200/60">
              <Icon name="star" filled className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Rating trend</h2>
              {trend.length > 0 && (
                <p className="text-xs text-slate-500">
                  Click any month to inspect its student reviews
                </p>
              )}
            </div>
          </div>

          {activeMonth && (
            <button
              type="button"
              onClick={() => setSelectedMonthKey(null)}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 ${focusRing}`}
            >
              <Icon name="x" className="h-3.5 w-3.5" />
              Clear selection
            </button>
          )}
        </div>

        {!ratings ? (
          <p className="mt-4 text-sm text-slate-500">Loading ratings...</p>
        ) : trend.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center text-sm text-slate-600">
            Your monthly ratings will appear here after students review
            completed sessions.
          </p>
        ) : (
          <>
            <ul className="mt-4 space-y-2.5">
              {trend.map((m) => {
                const isSelected = m.key === selectedMonthKey;
                return (
                  <li key={m.key}>
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() =>
                        setSelectedMonthKey(isSelected ? null : m.key)
                      }
                      className={`w-full rounded-xl border p-3 text-left transition-all motion-reduce:transition-none ${focusRing} ${
                        isSelected
                          ? "border-amber-300 bg-amber-50/60 ring-2 ring-amber-400/20"
                          : "border-transparent hover:border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <div className="mb-1.5 flex items-center justify-between text-sm font-semibold text-slate-700">
                        <span className="font-bold text-slate-900">
                          {m.label}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Icon
                            name="star"
                            filled
                            className="h-3.5 w-3.5 text-amber-500"
                          />
                          {m.average.toFixed(1)} of 5
                          <span className="text-xs font-medium text-slate-500">
                            ({m.count}{" "}
                            {m.count === 1 ? "review" : "reviews"})
                          </span>
                        </span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-amber-500 transition-all duration-500 motion-reduce:transition-none"
                          style={{ width: `${(m.average / 5) * 100}%` }}
                        />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>

            {activeMonth && (
              <div className="mt-5 rounded-2xl border border-amber-200/80 bg-amber-50/40 p-4 sm:p-5">
                <h3 className="text-sm font-bold text-slate-900">
                  Reviews in {activeMonth.label} ({activeMonth.count})
                </h3>
                <ul className="mt-3 space-y-2.5">
                  {activeMonth.reviews.map((rev) => (
                    <li
                      key={rev.id}
                      className="rounded-xl border border-slate-200/80 bg-white p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {rev.studentName || "Student"}
                          </span>
                          {rev.subject && (
                            <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
                              {rev.subject}
                            </span>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                          <Icon name="star" filled className="h-3.5 w-3.5" />
                          {rev.rating} / 5
                        </span>
                      </div>
                      {rev.comment && (
                        <p className="mt-1.5 text-sm leading-6 text-slate-700">
                          {rev.comment}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </section>
    </DashboardLayout>
  );
}