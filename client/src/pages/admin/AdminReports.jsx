import { useEffect, useState } from "react";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { StatCardSkeleton } from "../../components/ui/Skeleton";
import { cardClass, errorBox } from "../../components/ui/styles";
import { getReports } from "../../services/adminReportService";
import { formatLKR } from "../../utils/format";

function Stat({ label, value }) {
  return (
    <div className={cardClass}>
      <p className="text-sm font-medium text-slate-600">{label}</p>
      <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">{value}</p>
    </div>
  );
}

export default function AdminReports() {
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getReports().then(setReport).catch((err) => setError(err.message));
  }, []);

  const bookings = report ? Object.entries(report.bookings) : [];
  const total = bookings.reduce((sum, [, n]) => sum + n, 0);

  return (
    <DashboardLayout title="Reports" subtitle="Platform users, bookings, revenue and tutor performance.">
      {error && <p role="alert" className={`${errorBox} mb-5`}>{error}</p>}

      {!report ? (
        !error && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => <StatCardSkeleton key={n} />)}
          </div>
        )
      ) : (
        <div className="space-y-6">
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Students" value={report.users.students} />
            <Stat label="Tutors" value={report.users.tutors} />
            <Stat label="Gross revenue" value={formatLKR(report.revenue)} />
            <Stat label="Commission earned" value={formatLKR(report.commission)} />
          </section>

          <section className={cardClass}>
            <h2 className="text-lg font-bold text-slate-900">Bookings by status ({total})</h2>
            <ul className="mt-4 space-y-3">
              {bookings.map(([status, count]) => (
                <li key={status}>
                  <div className="mb-1 flex justify-between text-sm font-semibold text-slate-700">
                    <span className="capitalize">{status}</span>
                    <span>{count}</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-blue-600" style={{ width: `${total ? (count / total) * 100 : 0}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className={cardClass}>
            <h2 className="text-lg font-bold text-slate-900">Tutor performance</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-120 text-left text-sm">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    {["Tutor", "Sessions", "Earnings", "Rating"].map((h) => (
                      <th key={h} scope="col" className="py-2 pr-4 font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.tutors.map((t) => (
                    <tr key={t.id}>
                      <td className="py-3 pr-4 font-bold text-slate-900">{t.name}</td>
                      <td className="py-3 pr-4">{t.sessions}</td>
                      <td className="py-3 pr-4">{formatLKR(t.earnings)}</td>
                      <td className="py-3 pr-4">{t.reviewCount ? `${t.rating} (${t.reviewCount})` : "No reviews"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </DashboardLayout>
  );
}