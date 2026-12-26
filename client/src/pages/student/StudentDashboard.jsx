import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import ConfirmModal from "../../components/ui/ConfirmModal";
import StatusBadge from "../../components/ui/StatusBadge";
import WifiLoader from "../../components/ui/WifiLoader";
import { Spinner } from "../../components/ui/Skeleton";
import {
  cardClass,
  dangerBtn,
  errorBox,
  labelClass,
  primaryBtn,
  secondaryBtn,
  successBox,
  textareaClass,
} from "../../components/ui/styles";
import { useAuth } from "../../context/AuthContext";
import { cancelBooking, getMyBookings } from "../../services/tutorService";
import { createReview } from "../../services/reviewService";
import { formatDate, formatLKR, formatTime } from "../../utils/format";
import PayButton from "../../components/payment/PayButton";
import PaymentReturnNotice from "../../components/payment/PaymentReturnNotice";

const VIEW_TABS = [
  { value: "", label: "All" },
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
  { value: "cancelled", label: "Cancelled" },
];

function isFutureSession(dateISO, timeStr) {
  const [y, m, d] = dateISO.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  return new Date(y, m - 1, d, hh, mm) > new Date();
}

function StatCard({ label, value, tone = "blue" }) {
  const tones = {
    blue: "bg-blue-50 text-blue-600 ring-blue-200/60",
    amber: "bg-amber-50 text-amber-600 ring-amber-200/60",
    emerald: "bg-emerald-50 text-emerald-600 ring-emerald-200/60",
  };

  return (
    <div className={cardClass}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-600">{label}</p>
        <span
          aria-hidden="true"
          className={`grid h-9 w-9 place-items-center rounded-xl text-xs font-extrabold ring-1 ${tones[tone]}`}
        >
          {value}
        </span>
      </div>
      <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
        {value}
      </p>
    </div>
  );
}

function ReviewModal({ booking, onClose, onSubmitted }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!booking) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await createReview({ bookingId: booking.id, rating, comment });
      onSubmitted(booking.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
      onClick={() => !submitting && onClose()}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <div>
          <h3 id="review-modal-title" className="text-lg font-bold text-slate-900">
            Review {booking.tutorName}
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            {booking.subject} · {formatDate(booking.date)} at {formatTime(booking.time)}
          </p>
        </div>

        <div>
          <span className={labelClass}>Rating</span>
          <div className="flex items-center gap-2" role="radiogroup" aria-label="Star rating">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                role="radio"
                aria-checked={rating === star}
                onClick={() => setRating(star)}
                className={`grid h-10 w-10 place-items-center rounded-xl border text-lg transition ${star <= rating
                    ? "border-amber-300 bg-amber-50 text-amber-500"
                    : "border-slate-200 bg-white text-slate-300 hover:border-slate-300"
                  }`}
              >
                ★
              </button>
            ))}
            <span className="ml-2 text-sm font-bold text-slate-700">
              {rating} / 5
            </span>
          </div>
        </div>

        <div>
          <label htmlFor="reviewComment" className={labelClass}>
            Comment (optional)
          </label>
          <textarea
            id="reviewComment"
            rows={4}
            maxLength={1000}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share how the session helped you..."
            className={textareaClass}
          />
        </div>

        {error && (
          <p role="alert" className={errorBox}>
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className={secondaryBtn}
          >
            Cancel
          </button>
          <button type="submit" disabled={submitting} className={primaryBtn}>
            {submitting && <Spinner />}
            {submitting ? "Submitting..." : "Submit review"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const [view, setView] = useState("");
  const [bookings, setBookings] = useState([]);
  const [counts, setCounts] = useState({ total: 0, pending: 0, accepted: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [studyImgError, setStudyImgError] = useState(false);

  const [cancelling, setCancelling] = useState(null);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [reviewing, setReviewing] = useState(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await getMyBookings(user, view);
      setBookings(list);
      if (view === "") {
        setCounts({
          total: list.length,
          pending: list.filter((b) => b.status === "pending").length,
          accepted: list.filter((b) => b.status === "accepted").length,
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user, view]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  async function handleConfirmCancel() {
    if (!cancelling) return;
    setCancelBusy(true);
    setError("");
    setNotice("");
    try {
      await cancelBooking(cancelling.id);
      setNotice("Booking cancelled and the time slot has been released.");
      setCancelling(null);
      await loadBookings();
    } catch (err) {
      setError(err.message);
    } finally {
      setCancelBusy(false);
    }
  }

  function handleReviewSubmitted(bookingId) {
    setReviewing(null);
    setNotice("Thank you! Your verified review has been published.");
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, canReview: false } : b))
    );
  }

  return (
    <DashboardLayout
      title={`Welcome back, ${user.fullName}`}
      subtitle="Search verified tutors, manage your sessions and leave reviews after completed classes."
      actions={
        <Link to="/student/tutors" className={primaryBtn}>
          Find a tutor
        </Link>
      }
    >
      <ConfirmModal
        open={Boolean(cancelling)}
        title="Cancel this booking?"
        message="This will cancel your session and release the time slot back to the tutor's schedule."
        confirmLabel="Cancel booking"
        variant="danger"
        busy={cancelBusy}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelling(null)}
      />

      <ReviewModal
        booking={reviewing}
        onClose={() => setReviewing(null)}
        onSubmitted={handleReviewSubmitted}
      />

      <PaymentReturnNotice user={user} onPaid={loadBookings} />

      {error && <p role="alert" className={`${errorBox} mb-6`}>{error}</p>}
      {notice && <p role="status" className={`${successBox} mb-6`}>{notice}</p>}

      <section aria-label="Booking summary" className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total bookings" value={counts.total} tone="blue" />
        <StatCard label="Awaiting tutor reply" value={counts.pending} tone="amber" />
        <StatCard label="Accepted sessions" value={counts.accepted} tone="emerald" />
      </section>

      <section className={`${cardClass} mt-6`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">My sessions</h2>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter bookings">
            {VIEW_TABS.map((tab) => {
              const active = view === tab.value;
              return (
                <button
                  key={tab.label}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setView(tab.value)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${active
                      ? "bg-blue-600 text-white shadow-xs"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="py-10">
            <WifiLoader text="Loading sessions" />
          </div>
        ) : bookings.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
            {view === "" && !studyImgError && (
              <img
                src="/images/dashboard-study.jpeg"
                alt="Study desk and weekly schedule illustration"
                onError={() => setStudyImgError(true)}
                className="mx-auto mb-5 h-36 w-auto rounded-2xl object-contain mix-blend-multiply"
              />
            )}
            <p className="text-base font-bold text-slate-900">
              {view ? `No ${view} sessions found` : "No tutoring sessions booked yet"}
            </p>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
              Explore verified Sri Lankan GCE O/L and A/L tutors and request a time slot that matches your schedule.
            </p>
            <Link to="/student/tutors" className={`${primaryBtn} mt-5`}>
              Find a tutor
            </Link>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-slate-200">
            {bookings.map((b) => {
              const canCancel =
                ["pending", "accepted"].includes(b.status) &&
                isFutureSession(b.date, b.time);

              // Payment opens once the tutor accepts
              const canPay =
                ["accepted", "completed"].includes(b.status) && !b.isPaid;

              return (
                <li
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-4"
                >
                  <div>
                    <p className="font-bold text-slate-900">
                      {b.subject} with{" "}
                      <Link
                        to={`/student/tutors/${b.tutorId}`}
                        className="text-blue-700 hover:underline"
                      >
                        {b.tutorName}
                      </Link>
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      {formatDate(b.date)} at {formatTime(b.time)} ·{" "}
                      {formatLKR(b.hourlyRate)}/hr
                    </p>
                    {b.note && (
                      <p className="mt-1 text-xs text-slate-500">Note: {b.note}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <StatusBadge status={b.status} />

                    {canPay && <PayButton booking={b} />}
                    {Boolean(b.isPaid) && (
                      <span className="text-xs font-semibold text-emerald-700">Paid</span>
                    )}

                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => setCancelling(b)}
                        className={dangerBtn}
                      >
                        Cancel
                      </button>
                    )}

                    {b.canReview && (
                      <button
                        type="button"
                        onClick={() => setReviewing(b)}
                        className={primaryBtn}
                      >
                        Leave review
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </DashboardLayout>
  );
}