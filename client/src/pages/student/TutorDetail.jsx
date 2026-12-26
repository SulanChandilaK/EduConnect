import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import NotFoundState from "../../components/ui/NotFoundState";
import StatusBadge from "../../components/ui/StatusBadge";
import WifiLoader from "../../components/ui/WifiLoader";
import { Spinner } from "../../components/ui/Skeleton";
import {
  cardClass,
  errorBox,
  focusRing,
  inputClass,
  labelClass,
  primaryBtn,
  secondaryBtn,
  successBox,
  textareaClass,
} from "../../components/ui/styles";
import { useAuth } from "../../context/AuthContext";
import { DAYS } from "../../mocks/tutors";
import { getTutorReviews } from "../../services/reviewService";
import {
  createBooking,
  getBookedSlots,
  getTutorById,
} from "../../services/tutorService";
import {
  formatDate,
  formatLKR,
  formatTime,
  todayISO,
  weekdayOf,
} from "../../utils/format";

const ICONS = {
  arrowLeft: <path d="m15 18-6-6 6-6" />,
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
  award: (
    <>
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
    </>
  ),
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
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  message: (
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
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

function isPastSlotToday(dateISO, slot) {
  if (dateISO !== todayISO()) return false;
  const now = new Date();
  const [hours, minutes] = slot.split(":").map(Number);
  const slotDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    hours,
    minutes,
    0
  );
  return slotDate <= now;
}

export default function TutorDetail() {
  const { id } = useParams();
  const { user } = useAuth();

  const [tutor, setTutor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [imgError, setImgError] = useState(false);

  const [subject, setSubject] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [note, setNote] = useState("");
  const [bookedSlots, setBookedSlots] = useState([]);
  const [slotRefreshKey, setSlotRefreshKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState(false);

  const [reviewsData, setReviewsData] = useState({
    reviews: [],
    rating: 0,
    reviewCount: 0,
    pagination: { page: 1, totalPages: 1 },
  });
  const [reviewsPage, setReviewsPage] = useState(1);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    setLoadError("");
    getTutorById(id)
      .then((data) => {
        setTutor(data);
        setSubject(data.subjects[0] ?? "");
      })
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  // Refresh already-booked slots whenever date changes or after a booking / conflict
  useEffect(() => {
    if (!tutor || !date) return;
    getBookedSlots(tutor.id, date)
      .then(setBookedSlots)
      .catch(() => setBookedSlots([]));
  }, [tutor, date, success, slotRefreshKey]);

  // Fetch verified public reviews for this tutor
  useEffect(() => {
    if (!tutor) return;
    let ignore = false;
    setReviewsLoading(true);
    getTutorReviews(tutor.id, { page: reviewsPage, limit: 5 })
      .then((data) => {
        if (!ignore) setReviewsData(data);
      })
      .catch(() => {})
      .finally(() => {
        if (!ignore) setReviewsLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [tutor, reviewsPage]);

  const freeSlots = useMemo(() => {
    if (!tutor || !date) return [];
    const offered = tutor.availability[weekdayOf(date)] ?? [];
    return offered.filter(
      (slot) => !bookedSlots.includes(slot) && !isPastSlotToday(date, slot)
    );
  }, [tutor, date, bookedSlots]);

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    if (!date || !time) {
      setFormError("Please choose a date and select an available time slot.");
      return;
    }

    setSubmitting(true);
    try {
      await createBooking(user, { tutor, subject, date, time, note: note.trim() });
      setSuccess(true);
      setTime("");
      setNote("");
    } catch (err) {
      setFormError(err.message);
      setSlotRefreshKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <DashboardLayout title="Tutor profile">
        <div className="py-12">
          <WifiLoader text="Loading profile" />
        </div>
      </DashboardLayout>
    );
  }

  if (loadError || !tutor) {
    return (
      <DashboardLayout
        title="Tutor profile"
        subtitle="We couldn't find that educator's listing."
      >
        <NotFoundState
          badge="Tutor Unavailable"
          title={loadError || "This tutor profile isn't available"}
          description="The link may be outdated, or the tutor may have temporarily paused their public profile. Explore other verified Sri Lankan tutors below."
          primaryAction={{
            to: "/student/tutors",
            label: "Browse all verified tutors",
          }}
          secondaryAction={{
            to: "/student",
            label: "Back to dashboard",
          }}
        />
      </DashboardLayout>
    );
  }

  const availableDays = DAYS.filter(
    (d) => (tutor.availability[d] ?? []).length > 0
  );
  const initial = tutor.fullName
    .replace(/^(Eng\.|Dr\.|Mr\.|Ms\.)\s*/, "")
    .charAt(0);

  return (
    <DashboardLayout
      title={tutor.fullName}
      subtitle={tutor.headline}
      actions={<StatusBadge status={tutor.status} />}
    >
      <Link
        to="/student/tutors"
        className={`mb-5 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs transition hover:border-blue-200 hover:bg-blue-50/50 hover:text-blue-700 motion-reduce:transition-none ${focusRing}`}
      >
        <Icon name="arrowLeft" className="h-3.5 w-3.5" />
        Back to tutor search
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Profile details */}
        <div className="space-y-6 lg:col-span-2">
          {/* Brand Blue Studio Profile Header Card */}
          <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
            <div className="relative isolate overflow-hidden bg-linear-to-r from-blue-600 via-blue-700 to-blue-950 px-6 py-7 text-white sm:px-7">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 text-white opacity-10"
                style={{
                  backgroundImage:
                    "radial-gradient(currentColor 1px, transparent 1px)",
                  backgroundSize: "16px 16px",
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 -z-10 h-56 w-56 rounded-full bg-blue-400/25 blur-3xl"
              />

              <div className="relative z-10 flex flex-wrap items-center gap-5">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-white/15 ring-2 ring-white/30 backdrop-blur-xs sm:h-22 sm:w-22">
                  {tutor.photo && !imgError ? (
                    <img
                      src={tutor.photo}
                      alt={tutor.fullName}
                      onError={() => setImgError(true)}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-3xl font-extrabold text-white">
                      {initial}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                      {tutor.fullName}
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold text-blue-100 ring-1 ring-white/20">
                      <Icon name="shield" className="h-3.5 w-3.5" />
                      Verified Educator
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-blue-100/95">
                    {tutor.headline}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
                      <Icon name="star" filled className="h-4 w-4" />
                      {tutor.reviewCount > 0
                        ? `${Number(tutor.rating).toFixed(1)} (${tutor.reviewCount} ${
                            tutor.reviewCount === 1 ? "review" : "reviews"
                          })`
                        : "New tutor · No reviews yet"}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-extrabold text-white ring-1 ring-white/20">
                      {formatLKR(tutor.hourlyRate)} / hour
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-blue-50 text-blue-600 ring-1 ring-blue-200/60">
                  <Icon name="book" className="h-3.5 w-3.5" />
                </span>
                <h3 className="text-lg font-bold text-slate-900">
                  About the tutor
                </h3>
              </div>
              <p className="mt-3 leading-7 text-slate-700">
                {tutor.bio || "No description added yet."}
              </p>
            </div>
          </section>

          <section className={cardClass}>
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-blue-50 text-blue-600 ring-1 ring-blue-200/60">
                <Icon name="award" className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-lg font-bold text-slate-900">
                Subjects and levels
              </h2>
            </div>

            <div className="mt-3.5 flex flex-wrap gap-2">
              {tutor.subjects.map((s) => (
                <span
                  key={s}
                  className="rounded-full bg-blue-50 px-3.5 py-1 text-sm font-semibold text-blue-700 ring-1 ring-blue-200/70"
                >
                  {s}
                </span>
              ))}
              {tutor.levels.map((l) => (
                <span
                  key={l}
                  className="rounded-full bg-slate-100 px-3.5 py-1 text-sm font-medium text-slate-700"
                >
                  {l}
                </span>
              ))}
            </div>

            <h2 className="mt-6 border-t border-slate-100 pt-5 text-lg font-bold text-slate-900">
              Qualifications
            </h2>
            {tutor.qualifications.length === 0 ? (
              <p className="mt-2 rounded-xl bg-slate-50 p-3.5 text-sm text-slate-600">
                No qualifications listed.
              </p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                {tutor.qualifications.map((q) => (
                  <li
                    key={q}
                    className="flex items-start gap-2.5 rounded-xl bg-slate-50/80 px-3.5 py-2.5 ring-1 ring-slate-200/60"
                  >
                    <Icon
                      name="checkCircle"
                      className="mt-0.5 h-4 w-4 shrink-0 text-blue-600"
                    />
                    <span>{q}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={cardClass}>
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-blue-50 text-blue-600 ring-1 ring-blue-200/60">
                <Icon name="calendar" className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-lg font-bold text-slate-900">
                Weekly availability
              </h2>
            </div>

            {availableDays.length === 0 ? (
              <p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                No availability published yet.
              </p>
            ) : (
              <dl className="mt-4 divide-y divide-slate-100 text-sm">
                {availableDays.map((day) => (
                  <div
                    key={day}
                    className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <dt className="w-28 shrink-0 font-bold text-slate-900">
                      {day}
                    </dt>
                    <dd className="flex flex-wrap gap-1.5">
                      {tutor.availability[day].map((slot) => (
                        <span
                          key={slot}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-50/70 px-2.5 py-1 text-xs font-semibold text-blue-800 ring-1 ring-blue-200/60"
                        >
                          <Icon name="clock" className="h-3 w-3 text-blue-500" />
                          {formatTime(slot)}
                        </span>
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          <section className={cardClass}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-amber-50 text-amber-600 ring-1 ring-amber-200/60">
                  <Icon name="message" className="h-3.5 w-3.5" />
                </span>
                <h2 className="text-lg font-bold text-slate-900">
                  Student reviews
                </h2>
              </div>
              {reviewsData.reviewCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-200/70">
                  <Icon name="star" filled className="h-3.5 w-3.5 text-amber-500" />
                  {Number(reviewsData.rating).toFixed(1)}
                  <span className="font-normal text-amber-700/80">
                    ({reviewsData.reviewCount})
                  </span>
                </span>
              )}
            </div>

            {reviewsLoading ? (
              <div className="py-6 text-center text-sm text-slate-500">
                Loading reviews...
              </div>
            ) : reviewsData.reviews.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center">
                <div className="mx-auto mb-2.5 grid h-11 w-11 place-items-center rounded-xl bg-amber-50 text-amber-500 ring-1 ring-amber-200/60">
                  <Icon name="star" className="h-5 w-5" />
                </div>
                <p className="text-sm font-bold text-slate-900">
                  No verified student reviews yet
                </p>
                <p className="mx-auto mt-1 max-w-sm text-xs text-slate-600">
                  Reviews can only be submitted after completing a paid session.
                </p>
              </div>
            ) : (
              <>
                <ul className="mt-4 space-y-3">
                  {reviewsData.reviews.map((rev) => (
                    <li
                      key={rev.id}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-4 transition hover:border-blue-200/80 motion-reduce:transition-none"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                            {rev.studentName?.charAt(0) || "S"}
                          </span>
                          <span className="text-sm font-bold text-slate-900">
                            {rev.studentName}
                          </span>
                          <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700 ring-1 ring-blue-200/60">
                            {rev.subject}
                          </span>
                        </div>
                        <span className="text-xs font-medium text-slate-500">
                          {formatDate(rev.createdAt)}
                        </span>
                      </div>
                      <div
                        className="mt-2 flex items-center gap-0.5 text-amber-400"
                        aria-label={`${rev.rating} out of 5 stars`}
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Icon
                            key={n}
                            name="star"
                            filled
                            className={`h-3.5 w-3.5 ${
                              n <= rev.rating
                                ? "text-amber-400"
                                : "text-slate-200"
                            }`}
                          />
                        ))}
                      </div>
                      {rev.comment && (
                        <p className="mt-2 text-sm leading-6 text-slate-700">
                          {rev.comment}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>

                {reviewsData.pagination?.totalPages > 1 && (
                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      disabled={reviewsPage <= 1}
                      onClick={() => setReviewsPage((p) => p - 1)}
                      className={secondaryBtn}
                    >
                      Previous
                    </button>
                    <span className="text-xs font-semibold text-slate-500">
                      Page {reviewsPage} of {reviewsData.pagination.totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={reviewsPage >= reviewsData.pagination.totalPages}
                      onClick={() => setReviewsPage((p) => p + 1)}
                      className={secondaryBtn}
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>

        {/* Booking request sidebar */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <form
            onSubmit={handleSubmit}
            className={`${cardClass} space-y-4 border-blue-200/70`}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-blue-600 text-white shadow-xs">
                  <Icon name="calendar" className="h-4 w-4" />
                </span>
                <h2 className="text-base font-bold text-slate-900">
                  Request a session
                </h2>
              </div>
              <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-extrabold text-blue-700 ring-1 ring-blue-200/60">
                {formatLKR(tutor.hourlyRate)}/hr
              </span>
            </div>

            <div>
              <label htmlFor="bookSubject" className={labelClass}>
                Subject
              </label>
              <select
                id="bookSubject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className={inputClass}
              >
                {tutor.subjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="bookDate" className={labelClass}>
                Date
              </label>
              <input
                id="bookDate"
                type="date"
                min={todayISO()}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setTime("");
                  setSuccess(false);
                }}
                className={inputClass}
              />
            </div>

            <div>
              <span className={labelClass}>Available time slots</span>
              {!date ? (
                <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-3 text-xs text-slate-500">
                  Choose a date above to see open time slots.
                </p>
              ) : freeSlots.length === 0 ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs leading-5 text-amber-900">
                  No free slots on {weekdayOf(date)}. This tutor teaches on:{" "}
                  <strong>{availableDays.join(", ") || "no days yet"}</strong>.
                </div>
              ) : (
                <div
                  className="grid grid-cols-2 gap-2"
                  role="radiogroup"
                  aria-label="Time slots"
                >
                  {freeSlots.map((slot) => {
                    const selected = time === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setTime(slot)}
                        className={`inline-flex items-center justify-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold transition motion-reduce:transition-none ${focusRing} ${
                          selected
                            ? "border-blue-600 bg-blue-600 text-white shadow-xs shadow-blue-600/25"
                            : "border-slate-300 bg-white text-slate-700 hover:border-blue-400 hover:bg-blue-50/50 hover:text-blue-700"
                        }`}
                      >
                        <Icon name="clock" className="h-3 w-3" />
                        {formatTime(slot)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="bookNote" className={labelClass}>
                Note to tutor (optional)
              </label>
              <textarea
                id="bookNote"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Topics or past papers you want to cover"
                className={textareaClass}
              />
            </div>

            {formError && (
              <div
                role="alert"
                className={`${errorBox} flex items-start justify-between gap-2`}
              >
                <span>{formError}</span>
                <button
                  type="button"
                  onClick={() => setFormError("")}
                  aria-label="Dismiss error"
                  className={`rounded-md p-0.5 text-red-700 transition hover:bg-red-100 ${focusRing}`}
                >
                  <Icon name="x" className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {success && (
              <div role="status" className={successBox}>
                <p className="inline-flex items-center gap-1.5 font-semibold">
                  <Icon name="checkCircle" className="h-4 w-4 shrink-0 text-emerald-600" />
                  Request sent!
                </p>
                <p className="mt-1 text-xs">
                  The tutor will accept or decline it.{" "}
                  <Link
                    to="/student"
                    className={`font-semibold underline ${focusRing}`}
                  >
                    View my bookings
                  </Link>
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className={`${primaryBtn} w-full`}
            >
              {submitting && <Spinner />}
              {submitting ? "Sending request..." : "Send booking request"}
            </button>
          </form>
        </aside>
      </div>
    </DashboardLayout>
  );
}