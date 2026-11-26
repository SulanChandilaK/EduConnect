import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import StatusBadge from "../../components/ui/StatusBadge";
import {
  cardClass,
  errorBox,
  primaryBtn,
  secondaryBtn,
} from "../../components/ui/styles";
import { useAuth } from "../../context/AuthContext";
import {
  getMyBookings,
  updateBookingStatus,
} from "../../services/tutorService";
import { getTutorProfile } from "../../services/tutorProfileService";
import { formatDate, formatLKR, formatTime } from "../../utils/format";

function StatCard({ label, value }) {
  return (
    <div className={cardClass}>
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold tracking-tight">{value}</p>
    </div>
  );
}

function profileIsComplete(profile) {
  return Boolean(
    profile.headline?.trim() &&
    profile.offerings?.length > 0 &&
    Number(profile.hourlyRate) > 0 &&
    profile.qualifications?.length > 0
  );
}

export default function TutorDashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      const [p, b] = await Promise.all([
        getTutorProfile(),
        getMyBookings(user),
      ]);
      setProfile(p);
      setBookings(b);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  async function changeStatus(id, status) {
    setBusyId(id);
    setError("");
    try {
      await updateBookingStatus(id, status);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  const pending = bookings.filter((b) => b.status === "pending");
  const upcoming = bookings.filter((b) => b.status === "accepted");
  const completed = bookings.filter((b) => b.status === "completed");
  const earnings = completed.reduce((sum, b) => sum + Number(b.hourlyRate || 0), 0);

  return (
    <DashboardLayout
      title={`Welcome, ${user.fullName.split(" ")[0]}`}
      subtitle="Manage your profile, availability and booking requests."
    >
      {error && <p className={`${errorBox} mb-6`}>{error}</p>}

      {!loading && profile && (
        <section className={`${cardClass} mb-8 flex flex-wrap items-center justify-between gap-4`}>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-bold">Profile status</h2>
              <StatusBadge status={profile.status} />
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {profile.status === "pending"
                ? "Your profile has been submitted and is awaiting administrator review."
                : profile.status === "verified"
                  ? "Your profile is verified. Real Student discovery is not connected yet."
                  : profile.latestApplication?.status === "rejected"
                    ? `Your last application was rejected. Reason: ${profile.latestApplication.decisionReason}`
                    : "Your profile is a draft. Saving does not submit it for verification."}
            </p>
          </div>

          <div className="flex gap-3">
            <Link to="/tutor/profile" className={primaryBtn}>
              {profileIsComplete(profile) ? "Edit profile" : "Complete profile"}
            </Link>
            <Link to="/tutor/availability" className={secondaryBtn}>
              Set availability
            </Link>
          </div>
        </section>
      )}

      <p className="mb-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
        Profile status uses the real database. Booking requests, session
        statistics, and earnings below are still demo data.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="New requests" value={pending.length} />
        <StatCard label="Upcoming sessions" value={upcoming.length} />
        <StatCard label="Completed sessions" value={completed.length} />
        <StatCard label="Earnings (before commission)" value={formatLKR(earnings)} />
      </div>

      <section className={`${cardClass} mt-8`}>
        <h2 className="text-lg font-bold">Booking requests</h2>

        {loading ? (
          <p className="mt-4 text-slate-500">Loading...</p>
        ) : bookings.length === 0 ? (
          <p className="mt-4 rounded-xl bg-slate-50 p-6 text-center text-slate-600">
            No booking requests yet. Once your profile is verified, students can book you.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-200">
            {bookings.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <p className="font-semibold">{b.studentName}</p>
                  <p className="text-sm text-slate-600">
                    {b.subject} · {formatDate(b.date)} at {formatTime(b.time)}
                  </p>
                  {b.note && <p className="mt-1 text-sm text-slate-500">“{b.note}”</p>}
                </div>

                <div className="flex items-center gap-2">
                  <StatusBadge status={b.status} />

                  {b.status === "pending" && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => changeStatus(b.id, "accepted")}
                        className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => changeStatus(b.id, "declined")}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                      >
                        Decline
                      </button>
                    </>
                  )}

                  {b.status === "accepted" && (
                    <button
                      type="button"
                      disabled={busyId === b.id}
                      onClick={() => changeStatus(b.id, "completed")}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                    >
                      Mark completed
                    </button>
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
