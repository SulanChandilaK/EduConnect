import { useEffect, useState } from "react";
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
} from "../../components/ui/styles";
import { useAuth } from "../../context/AuthContext";
import { getTutorProfile } from "../../services/tutorProfileService";
import { getMyBookings, updateBookingStatus } from "../../services/tutorService";
import { formatDate, formatLKR, formatTime } from "../../utils/format";

function computeProfileCompletion(profile) {
  if (!profile) return 15;
  let score = 20; // base account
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
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [declining, setDeclining] = useState(null);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");

    Promise.all([getTutorProfile(), getMyBookings(user)])
      .then(([prof, list]) => {
        if (ignore) return;
        setProfile(prof);
        setBookings(list);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [user]);

  async function decide(bookingId, status) {
    setBusyId(`${bookingId}-${status}`);
    setError("");
    try {
      const updated = await updateBookingStatus(bookingId, status);
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status: updated.status } : b))
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
      setDeclining(null);
    }
  }

  const pending = bookings.filter((b) => b.status === "pending");
  const confirmed = bookings.filter((b) => b.status === "accepted");
  const completion = computeProfileCompletion(profile);

  return (
    <DashboardLayout
      title={`Welcome back, ${user.fullName}`}
      subtitle="Manage your teaching profile, weekly availability and student requests."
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
        open={Boolean(declining)}
        title="Decline this request?"
        message="The student will see it as declined and the slot opens again."
        confirmLabel="Decline request"
        variant="danger"
        busy={busyId !== null}
        onConfirm={() => decide(declining.id, "declined")}
        onCancel={() => setDeclining(null)}
      />

      {error && <p className={`${errorBox} mb-6`}>{error}</p>}

      {/* Profile Completeness Progress Card */}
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

      {/* KPI Cards */}
      <section aria-label="Tutor summary" className="grid gap-4 sm:grid-cols-3">
        {loading ? (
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
                {pending.length}
              </p>
            </div>

            <div className={cardClass}>
              <p className="text-sm font-medium text-slate-600">Accepted sessions</p>
              <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
                {confirmed.length}
              </p>
            </div>
          </>
        )}
      </section>

      {/* Incoming Booking Requests */}
      <section className={`${cardClass} mt-6`}>
        <h2 className="text-lg font-bold text-slate-900">Student booking requests</h2>

        {loading && (
          <div className="mt-4">
            <ListRowSkeleton count={3} />
          </div>
        )}

        {!loading && bookings.length === 0 && (
          <p className="mt-4 rounded-xl bg-slate-50 p-6 text-sm text-slate-600">
            No student booking requests yet. Make sure your profile is verified and your weekly schedule has open slots.
          </p>
        )}

        {!loading && bookings.length > 0 && (
          <ul className="mt-4 divide-y divide-slate-200">
            {bookings.map((b) => (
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

                <div className="flex items-center gap-2.5">
                  {b.status === "pending" ? (
                    <>
                      <button
                        type="button"
                        disabled={busyId !== null}
                        onClick={() => decide(b.id, "accepted")}
                        className={primaryBtn}
                      >
                        {busyId === `${b.id}-accepted` && <Spinner />}
                        Accept
                      </button>
                      <button
                        type="button"
                        disabled={busyId !== null}
                        onClick={() => setDeclining(b)}
                        className={dangerBtn}
                      >
                        Decline
                      </button>
                    </>
                  ) : (
                    <StatusBadge status={b.status} />
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </DashboardLayout>
  );
}