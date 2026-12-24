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
import { formatDate, formatLKR, formatTime, todayISO, weekdayOf } from "../../utils/format";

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

  const availableDays = DAYS.filter((d) => (tutor.availability[d] ?? []).length > 0);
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
        className="mb-5 inline-block text-sm font-semibold text-blue-700 hover:underline"
      >
        ← Back to tutor search
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Profile details */}
        <div className="space-y-6 lg:col-span-2">
          {/* Brand Blue Studio Profile Header Card */}
          <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
            <div className="relative bg-linear-to-r from-blue-600 via-blue-700 to-blue-950 px-6 py-7 text-white">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 text-white opacity-12"
                style={{
                  backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)",
                  backgroundSize: "16px 16px",
                }}
              />
              <div className="relative z-10 flex flex-wrap items-center gap-5">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-white/15 ring-2 ring-white/30">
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
                    <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold text-blue-100">
                      Verified Educator
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-blue-100">{tutor.headline}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
                    <span className="font-semibold text-amber-300">
                      {tutor.reviewCount > 0
                        ? `★ ${Number(tutor.rating).toFixed(1)} (${tutor.reviewCount} ${
                            tutor.reviewCount === 1 ? "review" : "reviews"
                          })`
                        : "New tutor · No reviews yet"}
                    </span>
                    <span className="font-bold text-white">
                      {formatLKR(tutor.hourlyRate)} / hour
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6">
              <h3 className="text-lg font-bold text-slate-900">About the tutor</h3>
              <p className="mt-2.5 leading-7 text-slate-700">
                {tutor.bio || "No description added yet."}
              </p>
            </div>
          </section>

          <section className={cardClass}>
            <h2 className="text-lg font-bold">Subjects and levels</h2>
            <div className="mt-3 flex flex-wrap gap-2">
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

            <h2 className="mt-6 text-lg font-bold">Qualifications</h2>
            {tutor.qualifications.length === 0 ? (
              <p className="mt-2 text-sm text-slate-600">No qualifications listed.</p>
            ) : (
              <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-slate-700">
                {tutor.qualifications.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            )}
          </section>

          <section className={cardClass}>
            <h2 className="text-lg font-bold">Weekly availability</h2>
            {availableDays.length === 0 ? (
              <p className="mt-2 text-slate-600">No availability published yet.</p>
            ) : (
              <dl className="mt-3 divide-y divide-slate-100 text-sm">
                {availableDays.map((day) => (
                  <div key={day} className="flex flex-wrap items-center gap-3 py-2.5">
                    <dt className="w-28 shrink-0 font-semibold text-slate-900">{day}</dt>
                    <dd className="flex flex-wrap gap-1.5">
                      {tutor.availability[day].map((slot) => (
                        <span
                          key={slot}
                          className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                        >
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900">Student reviews</h2>
              {reviewsData.reviewCount > 0 && (
                <span className="text-sm font-bold text-slate-800">
                  <span className="text-amber-500">★</span>{" "}
                  {Number(reviewsData.rating).toFixed(1)}{" "}
                  <span className="font-normal text-slate-500">
                    ({reviewsData.reviewCount})
                  </span>
                </span>
              )}
            </div>

            {reviewsLoading ? (
              <p className="mt-3 text-sm text-slate-500">Loading reviews...</p>
            ) : reviewsData.reviews.length === 0 ? (
              <p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                No verified student reviews yet. Reviews can only be submitted after completing a paid session.
              </p>
            ) : (
              <>
                <ul className="mt-4 divide-y divide-slate-100">
                  {reviewsData.reviews.map((rev) => (
                    <li key={rev.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">
                            {rev.studentName}
                          </span>
                          <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                            {rev.subject}
                          </span>
                        </div>
                        <span className="text-xs text-slate-500">
                          {formatDate(rev.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-bold text-amber-500">
                        {"★".repeat(rev.rating)}
                        <span className="text-slate-200">{"★".repeat(5 - rev.rating)}</span>
                      </p>
                      {rev.comment && (
                        <p className="mt-1.5 text-sm leading-6 text-slate-700">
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
                    <span className="text-xs font-medium text-slate-500">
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
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <form onSubmit={handleSubmit} className={`${cardClass} space-y-4`}>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold">Request a session</h2>
              <span className="text-sm font-extrabold text-blue-700">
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
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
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
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          selected
                            ? "border-blue-600 bg-blue-600 text-white shadow-xs"
                            : "border-slate-300 bg-white text-slate-700 hover:border-blue-400 hover:bg-blue-50/50"
                        }`}
                      >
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
              <p role="alert" className={errorBox}>
                {formError}
              </p>
            )}

            {success && (
              <p role="status" className={successBox}>
                Request sent! The tutor will accept or decline it.{" "}
                <Link to="/student" className="font-semibold underline">
                  View my bookings
                </Link>
              </p>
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