import { useEffect, useState } from "react";
import { Link } from "react-router";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import StatusBadge from "../../components/ui/StatusBadge";
import { cardClass, errorBox, primaryBtn } from "../../components/ui/styles";
import { useAuth } from "../../context/AuthContext";
import { getMyBookings } from "../../services/tutorService";
import { formatDate, formatTime, formatLKR } from "../../utils/format";

function StatCard({ label, value }) {
  return (
    <div className={cardClass}>
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold tracking-tight">{value}</p>
    </div>
  );
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getMyBookings(user)
      .then(setBookings)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [user]);

  const pending = bookings.filter((b) => b.status === "pending").length;
  const upcoming = bookings.filter((b) => b.status === "accepted").length;
  const completed = bookings.filter((b) => b.status === "completed").length;

  return (
    <DashboardLayout
      title={`Welcome, ${user.fullName.split(" ")[0]}`}
      subtitle="Your sessions and booking requests in one place."
      actions={
        <Link to="/student/tutors" className={primaryBtn}>
          Find a tutor
        </Link>
      }
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Upcoming sessions" value={upcoming} />
        <StatCard label="Awaiting tutor response" value={pending} />
        <StatCard label="Completed sessions" value={completed} />
      </div>

      <section className={`${cardClass} mt-8`}>
        <h2 className="text-lg font-bold">Your booking requests</h2>

        {error && <p className={`${errorBox} mt-4`}>{error}</p>}

        {loading ? (
          <p className="mt-4 text-slate-500">Loading...</p>
        ) : bookings.length === 0 ? (
          <div className="mt-4 rounded-xl bg-slate-50 p-6 text-center">
            <p className="font-medium">No bookings yet</p>
            <p className="mt-1 text-sm text-slate-600">
              Search for a tutor and send your first booking request.
            </p>
            <Link to="/student/tutors" className={`${primaryBtn} mt-4`}>
              Find a tutor
            </Link>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-slate-200">
            {bookings.map((b) => (
              <li
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-3 py-4"
              >
                <div>
                  <p className="font-semibold">{b.tutorName}</p>
                  <p className="text-sm text-slate-600">
                    {b.subject} · {formatDate(b.date)} at {formatTime(b.time)}
                    {b.hourlyRate ? ` · ${formatLKR(b.hourlyRate)}/hr` : ""}
                  </p>
                </div>
                <StatusBadge status={b.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </DashboardLayout>
  );
}
