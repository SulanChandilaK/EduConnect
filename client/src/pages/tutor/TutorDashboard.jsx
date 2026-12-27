import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import ConfirmModal from "../../components/ui/ConfirmModal";
import StatusBadge from "../../components/ui/StatusBadge";
import {
  ListRowSkeleton,
  Spinner,
  StatCardSkeleton,
} from "../../components/ui/Skeleton";
import {
  cardClass,
  dangerBtn,
  errorBox,
  focusRing,
  interactiveCardClass,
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
import { getMyDisputes } from "../../services/disputeService";
import { formatDate, formatLKR, formatTime } from "../../utils/format";
import RescheduleAnswer from "../../components/booking/RescheduleAnswer";
import ReportProblemModal from "../../components/booking/ReportProblemModal";
import MyDisputesSection from "../../components/booking/MyDisputesSection";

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
  shield: (
    <>
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  book: (
    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6" />
    </>
  ),
  check: <path d="M20 6 9 17l-5-5" />,
  x: <path d="M18 6 6 18M6 6l12 12" />,
};

function Icon({ name, className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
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

function StatCard({
  label,
  value,
  icon,
  tone = "blue",
  active = false,
  onClick,
  helper,
  children,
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
      className={`${interactiveCardClass} ${focusRing} group flex w-full flex-col text-left motion-reduce:transform-none motion-reduce:transition-none ${
        active ? "border-blue-400 bg-blue-50/40 ring-2 ring-blue-600/20" : ""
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
        {children ?? (
          <p className="text-3xl font-extrabold tracking-tight text-slate-900">
            {value}
          </p>
        )}
        {helper && (
          <span className="text-xs font-semibold text-blue-600 opacity-80 transition-opacity group-hover:opacity-100">
            {helper}
          </span>
        )}
      </div>
    </button>
  );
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

  const [disputes, setDisputes] = useState([]);
  const [disputesLoading, setDisputesLoading] = useState(true);
  const [disputesError, setDisputesError] = useState("");
  const [reporting, setReporting] = useState(null);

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
    loadData();
  }, [loadData]);

  useEffect(() => {
    loadDisputes();
  }, [loadDisputes]);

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

  async function handleDisputeSubmitted() {
    setReporting(null);
    setNotice("Your problem was reported. An administrator will review it.");
    await loadDisputes();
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
      message:
        "The student will be notified and this slot will become available again.",
      confirmLabel: "Cancel session",
      variant: "danger",
    },
    complete: {
      title: "Mark session as completed?",
      message:
        "Once marked completed, the student will be notified and can leave a verified review after payment.",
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
            <Icon name="user" className="h-4 w-4" />
            Edit profile
          </Link>
          <Link to="/tutor/availability" className={primaryBtn}>
            <Icon name="calendar" className="h-4 w-4" />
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

      <ReportProblemModal
        booking={reporting}
        onClose={() => setReporting(null)}
        onSubmitted={handleDisputeSubmitted}
      />

      {/* Royal-Blue Gradient Summary Strip */}
      <section
        aria-label="Tutor dashboard overview"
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
                Tutor Teaching Hub
              </p>
              <h2 className="mt-0.5 text-lg font-extrabold tracking-tight text-white sm:text-xl">
                {counts.pending > 0
                  ? `You have ${counts.pending} booking ${
                      counts.pending === 1 ? "request" : "requests"
                    } waiting for review`
                  : counts.accepted > 0
                    ? `You have ${counts.accepted} accepted ${
                        counts.accepted === 1 ? "session" : "sessions"
                      } scheduled`
                    : "Your teaching dashboard is ready"}
              </h2>
              <p className="mt-1 text-xs leading-5 text-blue-100/90 sm:text-sm">
                Respond to student requests, keep your schedule up to date, and
                mark finished sessions complete.
              </p>
            </div>
          </div>

          <Link
            to="/tutor/availability"
            className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-blue-700 shadow-sm transition-all hover:bg-blue-50 hover:shadow-md motion-reduce:transition-none ${focusRing}`}
          >
            <Icon name="calendar" className="h-4 w-4" />
            Update availability
          </Link>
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
            className={`rounded-md p-0.5 text-emerald-800 transition hover:bg-emerald-100 ${focusRing}`}
          >
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>
      )}

      {!loading && profile?.status !== "verified" && (
        <section className={`${cardClass} mb-6 border-blue-200 bg-blue-50/50`}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-100 text-blue-700 ring-1 ring-blue-200/70">
                <Icon name="shield" className="h-5 w-5" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-base font-bold text-slate-900">
                    Verification readiness
                  </h2>
                  <StatusBadge status={profile?.status || "draft"} />
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  Complete your subjects, hourly rate, bio, and qualification
                  documents to get listed publicly.
                </p>
              </div>
            </div>
            <Link to="/tutor/profile" className={primaryBtn}>
              Complete profile
            </Link>
          </div>

          <div className="mt-4">
            <div className="mb-1.5 flex justify-between text-xs font-semibold text-slate-700">
              <span>Profile completeness</span>
              <span className="text-blue-700">{completion}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-500 motion-reduce:transition-none"
                style={{ width: `${completion}%` }}
              />
            </div>
          </div>
        </section>
      )}

      {/* Summary Stat Cards */}
      <section aria-label="Tutor summary" className="grid gap-4 sm:grid-cols-3">
        {loading && !profile ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : (
          <>
            <div className={`${cardClass} flex flex-col justify-between`}>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-600">
                  Profile status
                </p>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-200/70">
                  <Icon name="shield" className="h-5 w-5" />
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <StatusBadge status={profile?.status || "draft"} />
                <Link
                  to="/tutor/profile"
                  className={`text-xs font-semibold text-blue-600 hover:underline ${focusRing}`}
                >
                  Edit →
                </Link>
              </div>
            </div>

            <StatCard
              label="Pending requests"
              value={counts.pending}
              icon="clock"
              tone="amber"
              active={view === "upcoming"}
              helper="Review →"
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
          </>
        )}
      </section>

      <section className={`${cardClass} mt-6`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-bold text-slate-900">
              Student sessions
            </h2>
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

        {loading && (
          <div className="mt-4">
            <ListRowSkeleton count={3} />
          </div>
        )}

        {!loading && bookings.length === 0 && (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-200/70">
              <Icon name="calendar" className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-slate-900">
              {view
                ? `No ${view} bookings found`
                : "No student booking requests yet"}
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs text-slate-600 sm:text-sm">
              {view
                ? "Try switching to another filter tab to see your other sessions."
                : "Make sure your profile is verified and your weekly schedule has open slots."}
            </p>
            {view && (
              <button
                type="button"
                onClick={() => setView("")}
                className={`${secondaryBtn} mt-4`}
              >
                Show all sessions
              </button>
            )}
          </div>
        )}

        {!loading && bookings.length > 0 && (
          <ul className="mt-4 space-y-3">
            {bookings.map((b) => {
              const started = sessionStart(b.date, b.time) <= now;
              const canCancel =
                ["pending", "accepted"].includes(b.status) && !started;
              const canComplete = b.status === "accepted" && started;
              const canReport =
                ["accepted", "completed"].includes(b.status) && started;

              return (
                <li
                  key={b.id}
                  className="group flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 transition-all duration-200 hover:border-blue-200 hover:bg-blue-50/20 hover:shadow-md hover:shadow-blue-950/5 motion-reduce:transition-none sm:p-5"
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div className="hidden h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-200/60 transition-colors group-hover:bg-blue-600 group-hover:text-white motion-reduce:transition-none sm:grid">
                      <Icon name="user" className="h-5 w-5" />
                    </div>

                    <div className="min-w-0">
                      <p className="font-bold text-slate-900">
                        {b.subject} — {b.studentName || "Student"}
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
                    {b.status === "pending" ? (
                      <>
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => acceptBooking(b.id)}
                          className={primaryBtn}
                        >
                          {busyId === `${b.id}-accepted` ? (
                            <Spinner />
                          ) : (
                            <Icon name="check" className="h-4 w-4" />
                          )}
                          Accept
                        </button>
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() =>
                            setConfirmAction({ type: "decline", booking: b })
                          }
                          className={dangerBtn}
                        >
                          Decline
                        </button>
                      </>
                    ) : (
                      <>
                        <StatusBadge status={b.status} />

                        <RescheduleAnswer
                          booking={b}
                          onDone={(msg) => {
                            setNotice(msg);
                            loadData();
                          }}
                        />
                        {canComplete && (
                          <button
                            type="button"
                            disabled={busyId !== null}
                            onClick={() =>
                              setConfirmAction({ type: "complete", booking: b })
                            }
                            className={primaryBtn}
                          >
                            <Icon name="checkCircle" className="h-4 w-4" />
                            Mark completed
                          </button>
                        )}

                        {canCancel && (
                          <button
                            type="button"
                            disabled={busyId !== null}
                            onClick={() =>
                              setConfirmAction({ type: "cancel", booking: b })
                            }
                            className={dangerBtn}
                          >
                            Cancel
                          </button>
                        )}

                        {canReport && (
                          <button
                            type="button"
                            disabled={busyId !== null}
                            onClick={() => setReporting(b)}
                            className={secondaryBtn}
                          >
                            Report a problem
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

      <MyDisputesSection
        disputes={disputes}
        loading={disputesLoading}
        error={disputesError}
      />
    </DashboardLayout>
  );
}