import { useEffect, useState } from "react";
import { Link } from "react-router";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import StatusBadge from "../../components/ui/StatusBadge";
import WifiLoader from "../../components/ui/WifiLoader";
import { cardClass, errorBox, primaryBtn } from "../../components/ui/styles";
import { useAuth } from "../../context/AuthContext";
import { getMyBookings } from "../../services/tutorService";
import { formatDate, formatLKR, formatTime } from "../../utils/format";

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

export default function StudentDashboard() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [studyImgError, setStudyImgError] = useState(false);

  useEffect(() => {
    getMyBookings(user)
      .then(setBookings)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [user]);

  const pendingCount = bookings.filter((b) => b.status === "pending").length;
  const acceptedCount = bookings.filter((b) => b.status === "accepted").length;

  return (
    <DashboardLayout
      title={`Welcome back, ${user.fullName}`}
      subtitle="Search verified tutors, book sessions and track your requests."
      actions={
        <Link to="/student/tutors" className={primaryBtn}>
          Find a tutor
        </Link>
      }
    >
      {error && <p className={`${errorBox} mb-6`}>{error}</p>}

      {loading ? (
        <div className="py-12">
          <WifiLoader text="Loading your dashboard" />
        </div>
      ) : (
        <>
          <section aria-label="Booking summary" className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Total bookings" value={bookings.length} tone="blue" />
            <StatCard label="Awaiting tutor reply" value={pendingCount} tone="amber" />
            <StatCard label="Confirmed sessions" value={acceptedCount} tone="emerald" />
          </section>

          <section className={`${cardClass} mt-6`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900">My booking requests</h2>
              <Link to="/student/tutors" className="text-sm font-semibold text-blue-700 hover:underline">
                Browse tutors →
              </Link>
            </div>

            {bookings.length === 0 && (
              <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
                {!studyImgError && (
                  <img
                    src="/images/dashboard-study.jpeg"
                    alt="Study desk and weekly schedule illustration"
                    onError={() => setStudyImgError(true)}
                    className="mx-auto mb-5 h-36 w-auto rounded-2xl object-contain mix-blend-multiply"
                  />
                )}
                <p className="text-base font-bold text-slate-900">
                  No tutoring sessions booked yet
                </p>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
                  Explore verified Sri Lankan GCE O/L and A/L tutors and request a time slot that matches your schedule.
                </p>
                <Link to="/student/tutors" className={`${primaryBtn} mt-5`}>
                  Find a tutor
                </Link>
              </div>
            )}

            {bookings.length > 0 && (
              <ul className="mt-4 divide-y divide-slate-200">
                {bookings.map((b) => (
                  <li key={b.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                    <div>
                      <p className="font-bold text-slate-900">
                        {b.subject} with{" "}
                        <Link to={`/student/tutors/${b.tutorId}`} className="text-blue-700 hover:underline">
                          {b.tutorName}
                        </Link>
                      </p>
                      <p className="mt-1 text-sm text-slate-600">
                        {formatDate(b.date)} at {formatTime(b.time)} · {formatLKR(b.hourlyRate)}/hr
                      </p>
                      {b.note && <p className="mt-1 text-xs text-slate-500">Note: {b.note}</p>}
                    </div>

                    <StatusBadge status={b.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </DashboardLayout>
  );
}