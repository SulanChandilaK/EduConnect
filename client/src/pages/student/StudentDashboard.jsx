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
  focusRing,
  interactiveCardClass,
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
import RescheduleButton from "../../components/booking/RescheduleButton";
import ReportProblemModal from "../../components/booking/ReportProblemModal";
import MyDisputesSection from "../../components/booking/MyDisputesSection";
import { getMyDisputes } from "../../services/disputeService";

const VIEW_TABS = [
  { value: "", label: "All" },
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
  { value: "cancelled", label: "Cancelled" },
  { value: "rescheduled", label: "Rescheduled" },
];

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
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  star: (
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  ),
  book: (
    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
  ),
  check: <path d="M20 6 9 17l-5-5" />,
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

function isFutureSession(dateISO, timeStr) {
  const [y, m, d] = dateISO.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  return new Date(y, m - 1, d, hh, mm) > new Date();
}

function StatCard({
  label,
  value,
  icon,
  tone = "blue",
  active = false,
  onClick,
  helper,
}) {
  const tones = {
    blue: "bg-blue-50 text-blue-600 ring-blue-200/70 group-hover:bg-blue-600 group-hover:text-white",
    amber:
      "bg-amber-50 text-amber-600 ring-amber-200/70 group-hover:bg-amber-500 group-hover:text-white",
    emerald:
      "bg-emerald-50 text-emerald-600 ring-emerald-200/70 group-hover:bg-emerald-600 group-hover:text-white",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`${interactiveCardClass} ${focusRing} group flex w-full flex-col text-left motion-reduce:transform-none motion-reduce:transition-none ${active ? "border-blue-400 bg-blue-50/40 ring-2 ring-blue-600/20" : ""
        }`}
    >
      <div className="flex w-full items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-600">{label}</p>
        <span
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1 transition-colors duration-200 motion-reduce:transition-none ${tones[tone]}`}
        >
          <Icon name={icon} className="h-5 w-5" />
        </span>
      </div>

      <div className="mt-3 flex w-full items-baseline justify-between gap-2">
        <p className="text-3xl font-extrabold tracking-tight text-slate-900">
          {value}
        </p>
        {helper && (
          <span className="text-xs font-semibold text-blue-600 opacity-80 transition-opacity group-hover:opacity-100">
            {helper}
          </span>
        )}
      </div>
    </button>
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
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              id="review-modal-title"
              className="text-lg font-bold text-slate-900"
            >
              Review {booking.tutorName}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              {booking.subject} · {formatDate(booking.date)} at{" "}
              {formatTime(booking.time)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close review modal"
            className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 ${focusRing}`}
          >
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>

        <div>
          <span className={labelClass}>Rating</span>
          <div
            className="flex items-center gap-2"
            role="radiogroup"
            aria-label="Star rating"
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                role="radio"
                aria-checked={rating === star}
                aria-label={`${star} star${star === 1 ? "" : "s"}`}
                onClick={() => setRating(star)}
                className={`grid h-10 w-10 place-items-center rounded-xl border transition duration-150 motion-reduce:transition-none ${focusRing} ${star <= rating
                    ? "border-amber-300 bg-amber-50 text-amber-500 shadow-2xs"
                    : "border-slate-200 bg-white text-slate-300 hover:border-slate-300 hover:text-amber-300"
                  }`}
              >
                <Icon name="star" filled className="h-5 w-5" />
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
  const [disputes, setDisputes] = useState([]);
  const [disputesLoading, setDisputesLoading] = useState(true);
  const [disputesError, setDisputesError] = useState("");
  const [reporting, setReporting] = useState(null);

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

  const loadDisputes = useCallback(async () => {
    setDisputesLoading(true);
    setDisputesError("");
    try {
      const list = await getMyDisputes();
      setDisputes(list);
    } catch (err) {
      setDisputesError(err.message);
    } finally {
      setDisputesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDisputes();
  }, [loadDisputes]);

  async function handleDisputeSubmitted() {
    setReporting(null);
    setNotice("Your problem was reported. An administrator will review it.");
    await loadDisputes();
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
          <Icon name="search" className="h-4 w-4" />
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

      <ReportProblemModal
        booking={reporting}
        onClose={() => setReporting(null)}
        onSubmitted={handleDisputeSubmitted}
      />

      {/* Gradient Summary Strip (matches Landing page visual language) */}
      <section
        aria-label="Student dashboard overview"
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

        <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-xs">
              <Icon name="book" className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold tracking-wider text-blue-200 uppercase">
                Student Learning Hub
              </p>
              <h2 className="mt-0.5 text-lg font-extrabold tracking-tight text-white sm:text-xl">
                {counts.accepted > 0
                  ? `You have ${counts.accepted} accepted ${counts.accepted === 1 ? "session" : "sessions"}`
                  : counts.pending > 0
                    ? `You have ${counts.pending} booking ${counts.pending === 1 ? "request" : "requests"} awaiting reply`
                    : "Ready to book your next session?"}
              </h2>
              <p className="mt-1 text-xs leading-5 text-blue-100/90 sm:text-sm">
                Keep track of tutor replies, payments, and completed class
                reviews in one place.
              </p>
            </div>
          </div>

          <Link
            to="/student/tutors"
            className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-blue-700 shadow-sm transition-all hover:bg-blue-50 hover:shadow-md motion-reduce:transition-none ${focusRing}`}
          >
            <Icon name="search" className="h-4 w-4" />
            Browse tutors
          </Link>
        </div>
      </section>

      <PaymentReturnNotice user={user} onPaid={loadBookings} />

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
            className={`rounded-lg p-1 text-red-700 transition hover:bg-red-100 ${focusRing}`}
          >
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className={`${successBox} mb-6 flex items-start justify-between gap-3`}
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <Icon
              name="checkCircle"
              className="h-4 w-4 shrink-0 text-emerald-600"
            />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss message"
            className={`rounded-lg p-1 text-emerald-800 transition hover:bg-emerald-100 ${focusRing}`}
          >
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Clickable Stat Cards */}
      <section aria-label="Booking summary" className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total bookings"
          value={counts.total}
          icon="calendar"
          tone="blue"
          active={view === ""}
          helper="View all →"
          onClick={() => setView("")}
        />
        <StatCard
          label="Awaiting tutor reply"
          value={counts.pending}
          icon="clock"
          tone="amber"
          active={view === "upcoming"}
          helper="Upcoming →"
          onClick={() => setView("upcoming")}
        />
        <StatCard
          label="Accepted sessions"
          value={counts.accepted}
          icon="checkCircle"
          tone="emerald"
          active={view === "upcoming"}
          helper="Upcoming →"
          onClick={() => setView("upcoming")}
        />
      </section>

      <section className={`${cardClass} mt-6`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-bold text-slate-900">My sessions</h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
              {loading ? "..." : bookings.length}
            </span>
          </div>

          <div
            className="flex flex-wrap gap-2"
            role="tablist"
            aria-label="Filter bookings"
          >
            {VIEW_TABS.map((tab) => {
              const active = view === tab.value;
              return (
                <button
                  key={tab.label}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setView(tab.value)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all motion-reduce:transition-none ${focusRing} ${active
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

        {loading ? (
          <div className="py-12">
            <WifiLoader text="Loading sessions" />
          </div>
        ) : bookings.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
            {view === "" && !studyImgError ? (
              <img
                src="/images/dashboard-study.jpeg"
                alt="Study desk and weekly schedule illustration"
                onError={() => setStudyImgError(true)}
                className="mx-auto mb-5 h-36 w-auto rounded-2xl object-contain mix-blend-multiply"
              />
            ) : (
              <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-200/70">
                <Icon name="calendar" className="h-7 w-7" />
              </div>
            )}
            <p className="text-base font-bold text-slate-900">
              {view
                ? `No ${view} sessions found`
                : "No tutoring sessions booked yet"}
            </p>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
              Explore verified Sri Lankan GCE O/L and A/L tutors and request a
              time slot that matches your schedule.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {view && (
                <button
                  type="button"
                  onClick={() => setView("")}
                  className={secondaryBtn}
                >
                  Show all sessions
                </button>
              )}
              <Link to="/student/tutors" className={primaryBtn}>
                <Icon name="search" className="h-4 w-4" />
                Find a tutor
              </Link>
            </div>
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {bookings.map((b) => {
              const canCancel =
                ["pending", "accepted"].includes(b.status) &&
                isFutureSession(b.date, b.time);

              // Payment opens once the tutor accepts
              const canPay = b.status === "completed" && !b.isPaid;

              // report button only shows for accepted or completed sessions that are not in the future
              const canReport =
                ["accepted", "completed"].includes(b.status) &&
                !isFutureSession(b.date, b.time);



              return (
                <li
                  key={b.id}
                  className="group flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 transition-all duration-200 hover:border-blue-200 hover:bg-blue-50/20 hover:shadow-md hover:shadow-blue-950/5 motion-reduce:transition-none sm:p-5"
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div className="hidden h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-200/60 transition-colors group-hover:bg-blue-600 group-hover:text-white motion-reduce:transition-none sm:grid">
                      <Icon name="book" className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900">
                        {b.subject} with{" "}
                        <Link
                          to={`/student/tutors/${b.tutorId}`}
                          className={`rounded-sm text-blue-700 hover:underline ${focusRing}`}
                        >
                          {b.tutorName}
                        </Link>
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-600 sm:text-sm">
                        <span className="inline-flex items-center gap-1.5">
                          <Icon
                            name="calendar"
                            className="h-3.5 w-3.5 text-slate-400"
                          />
                          {formatDate(b.date)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Icon
                            name="clock"
                            className="h-3.5 w-3.5 text-slate-400"
                          />
                          {formatTime(b.time)}
                        </span>
                        <span className="font-semibold text-slate-800">
                          {formatLKR(b.hourlyRate)}/hr
                        </span>
                      </div>
                      {b.note && (
                        <p className="mt-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600 ring-1 ring-slate-200/70">
                          Note: {b.note}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <StatusBadge status={b.status} />

                    <RescheduleButton booking={b} onDone={(msg) => { setNotice(msg); loadBookings(); }} />
                    {canPay && <PayButton booking={b} />}
                    {Boolean(b.isPaid) && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/15 ring-inset">
                        <Icon name="check" className="h-3.5 w-3.5" />
                        Paid
                      </span>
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
                        <Icon name="star" className="h-4 w-4" />
                        Leave review
                      </button>
                    )}

                    {canReport && (
                      <button
                        type="button"
                        onClick={() => setReporting(b)}
                        className={secondaryBtn}
                      >
                        Report a problem
                      </button>
                    )}

                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <MyDisputesSection
        disputes={disputes}
        loading={disputesLoading}
        error={disputesError}
      />

    </DashboardLayout>
  );
}