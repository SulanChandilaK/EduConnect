import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import ConfirmModal from "../../components/ui/ConfirmModal";
import StatusBadge from "../../components/ui/StatusBadge";
import { ListRowSkeleton, Spinner, StatCardSkeleton } from "../../components/ui/Skeleton";
import {
  cardClass,
  dangerBtn,
  errorBox,
  primaryBtn,
  secondaryBtn,
  successBox,
} from "../../components/ui/styles";
import { useAuth } from "../../context/AuthContext";
import { getTutorProfile } from "../../services/tutorProfileService";
import {
  cancelBooking,
  completeBooking,
  getMyBookings,
  updateBookingStatus,
} from "../../services/tutorService";
import { formatDate, formatLKR, formatTime } from "../../utils/format";

const VIEW_TABS = [
  { value: "", label: "All" },
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
  { value: "cancelled", label: "Cancelled" },
];

function sessionStart(dateISO, timeStr) {
  const [y, m, d] = dateISO.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  return new Date(y, m - 1, d, hh, mm);
}

function computeProfileCompletion(profile) {
  if (!profile) return 15;
  let score = 20;
  if (profile.headline?.trim()) score += 15;
  if (profile.bio?.trim()) score += 15;
  if (profile.offerings?.length > 0) score += 25;
  if (Number(profile.hourlyRate) > 0) score += 15;
  if (profile.qualifications?.length > 0) score += 10;
  return Math.min(100, score);
}

export default function TutorDashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [view, setView] = useState("");
  const [bookings, setBookings] = useState([]);
  const [counts, setCounts] = useState({ pending: 0, accepted: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // { type: 'decline'|'cancel'|'complete', booking }

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [prof, list] = await Promise.all([
        getTutorProfile(),
        getMyBookings(user, view),
      ]);
      setProfile(prof);
      setBookings(list);
      if (view === "") {
        setCounts({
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
    loadData();
  }, [loadData]);

  async function acceptBooking(bookingId) {
    setBusyId(`${bookingId}-accepted`);
    setError("");
    setNotice("");
    try {
      await updateBookingStatus(bookingId, "accepted");
      setNotice("Booking accepted.");
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function runConfirmedAction() {
    if (!confirmAction) return;
    const { type, booking } = confirmAction;
    setBusyId(`${booking.id}-${type}`);
    setError("");
    setNotice("");
    try {
      if (type === "decline") {
        await updateBookingStatus(booking.id, "declined");
        setNotice("Booking request declined.");
      } else if (type === "cancel") {
        await cancelBooking(booking.id);
        setNotice("Booking cancelled and the slot is open again.");
      } else if (type === "complete") {
        await completeBooking(booking.id);
        setNotice("Session marked as completed.");
      }
      setConfirmAction(null);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  const completion = computeProfileCompletion(profile);
  const now = new Date();

  const modalCopy = {
    decline: {
      title: "Decline this request?",
      message: "The student will see it as declined and the slot opens again.",
      confirmLabel: "Decline request",
      variant: "danger",
    },
    cancel: {
      title: "Cancel this session?",
      message: "The student will be notified and this slot will become available again.",
      confirmLabel: "Cancel session",
      variant: "danger",
    },
    complete: {
      title: "Mark session as completed?",
      message: "Once marked completed, the student will be notified and can leave a verified review after payment.",
      confirmLabel: "Mark completed",
      variant: "primary",
    },
  };

  const activeModal = confirmAction ? modalCopy[confirmAction.type] : null;

  return (
    <DashboardLayout
      title={`Welcome back, ${user.fullName}`}
      subtitle="Manage your teaching profile, weekly availability and student sessions."
      actions={
        <div className="flex flex-wrap gap-2.5">
          <Link to="/tutor/profile" className={secondaryBtn}>
            Edit profile
          </Link>
          <Link to="/tutor/availability" className={primaryBtn}>
            Manage schedule
          </Link>
        </div>
      }
    >
      <ConfirmModal
        open={Boolean(activeModal)}
        title={activeModal?.title}
        message={activeModal?.message}
        confirmLabel={activeModal?.confirmLabel}
        variant={activeModal?.variant}
        busy={busyId !== null}
        onConfirm={runConfirmedAction}
        onCancel={() => setConfirmAction(null)}
      />

      {error && <p role="alert" className={`${errorBox} mb-6`}>{error}</p>}
      {notice && <p role="status" className={`${successBox} mb-6`}>{notice}</p>}

      {!loading && profile?.status !== "verified" && (
        <section className={`${cardClass} mb-6 border-blue-200 bg-blue-50/40`}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-bold text-slate-900">
                  Verification readiness
                </h2>
                <StatusBadge status={profile?.status || "draft"} />
              </div>
              <p className="mt-1 text-sm text-slate-600">
                Complete your subjects, hourly rate, bio, and qualification documents to get listed publicly.
              </p>
            </div>
            <Link to="/tutor/profile" className={primaryBtn}>
              Complete profile
            </Link>
          </div>

          <div className="mt-4">
            <div className="mb-1.5 flex justify-between text-xs font-semibold text-slate-700">
              <span>Profile completeness</span>
              <span>{completion}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-500"
                style={{ width: `${completion}%` }}
              />
            </div>
          </div>
        </section>
      )}

      <section aria-label="Tutor summary" className="grid gap-4 sm:grid-cols-3">
        {loading && !profile ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : (
          <>
            <div className={cardClass}>
              <p className="text-sm font-medium text-slate-600">Profile status</p>
              <div className="mt-3">
                <StatusBadge status={profile?.status || "draft"} />
              </div>
            </div>

            <div className={cardClass}>
              <p className="text-sm font-medium text-slate-600">Pending requests</p>
              <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
                {counts.pending}
              </p>
            </div>

            <div className={cardClass}>
              <p className="text-sm font-medium text-slate-600">Accepted sessions</p>
              <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
                {counts.accepted}
              </p>
            </div>
          </>
        )}
      </section>

      <section className={`${cardClass} mt-6`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">Student sessions</h2>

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
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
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

        {loading && (
          <div className="mt-4">
            <ListRowSkeleton count={3} />
          </div>
        )}

        {!loading && bookings.length === 0 && (
          <p className="mt-4 rounded-xl bg-slate-50 p-6 text-sm text-slate-600">
            {view
              ? `No ${view} bookings found.`
              : "No student booking requests yet. Make sure your profile is verified and your weekly schedule has open slots."}
          </p>
        )}

        {!loading && bookings.length > 0 && (
          <ul className="mt-4 divide-y divide-slate-200">
            {bookings.map((b) => {
              const started = sessionStart(b.date, b.time) <= now;
              const canCancel = ["pending", "accepted"].includes(b.status) && !started;
              const canComplete = b.status === "accepted" && started;

              return (
                <li
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-4"
                >
                  <div>
                    <p className="font-bold text-slate-900">
                      {b.subject} — {b.studentName || "Student"}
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
                    {b.status === "pending" ? (
                      <>
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => acceptBooking(b.id)}
                          className={primaryBtn}
                        >
                          {busyId === `${b.id}-accepted` && <Spinner />}
                          Accept
                        </button>
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => setConfirmAction({ type: "decline", booking: b })}
                          className={dangerBtn}
                        >
                          Decline
                        </button>
                      </>
                    ) : (
                      <>
                        <StatusBadge status={b.status} />

                        {canComplete && (
                          <button
                            type="button"
                            disabled={busyId !== null}
                            onClick={() => setConfirmAction({ type: "complete", booking: b })}
                            className={primaryBtn}
                          >
                            Mark completed
                          </button>
                        )}

                        {canCancel && (
                          <button
                            type="button"
                            disabled={busyId !== null}
                            onClick={() => setConfirmAction({ type: "cancel", booking: b })}
                            className={dangerBtn}
                          >
                            Cancel
                          </button>
                        )}
                      </>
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