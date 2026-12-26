import { useEffect, useState } from "react";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { StatCardSkeleton } from "../../components/ui/Skeleton";
import { cardClass, errorBox, focusRing } from "../../components/ui/styles";
import { getReports } from "../../services/adminReportService";
import { formatLKR } from "../../utils/format";

const ICONS = {
  chart: (
    <>
      <path d="M3 3v18h18" />
      <path d="m19 9-5 5-4-4-3 3" />
    </>
  ),
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  book: (
    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
  ),
  wallet: (
    <>
      <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
      <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
      <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
    </>
  ),
  trendingUp: (
    <>
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
      <polyline points="16 7 22 7 22 13" />
    </>
  ),
  star: (
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  ),
  x: <path d="M18 6 6 18M6 6l12 12" />,
};

const BAR_TONES = {
  completed: "bg-emerald-500",
  accepted: "bg-blue-600",
  pending: "bg-amber-500",
  cancelled: "bg-rose-500",
  declined: "bg-slate-400",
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

function Stat({ label, value, icon, tone = "blue" }) {
  const tones = {
    blue: "bg-blue-50 text-blue-600 ring-blue-200/70",
    indigo: "bg-indigo-50 text-indigo-600 ring-indigo-200/70",
    emerald: "bg-emerald-50 text-emerald-600 ring-emerald-200/70",
    amber: "bg-amber-50 text-amber-600 ring-amber-200/70",
  };

  return (
    <div className={`${cardClass} group flex flex-col justify-between transition-all duration-200 hover:border-blue-200 hover:shadow-md hover:shadow-blue-950/5 motion-reduce:transition-none`}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-600">{label}</p>
        <span
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1 ${tones[tone]}`}
        >
          <Icon name={icon} className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
        {value}
      </p>
    </div>
  );
}

export default function AdminReports() {
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getReports()
      .then(setReport)
      .catch((err) => setError(err.message));
  }, []);

  const bookings = report ? Object.entries(report.bookings) : [];
  const total = bookings.reduce((sum, [, n]) => sum + n, 0);

  return (
    <DashboardLayout
      title="Reports"
      subtitle="Platform users, bookings, revenue and tutor performance."
    >
      {/* Royal-Blue Gradient Summary Strip */}
      <section
        aria-label="Platform analytics overview"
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

        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-xs">
              <Icon name="chart" className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold tracking-wider text-blue-200 uppercase">
                Platform Analytics
              </p>
              <h2 className="mt-0.5 text-lg font-extrabold tracking-tight text-white sm:text-xl">
                {!report
                  ? "Loading platform summary..."
                  : `${total} total ${total === 1 ? "booking" : "bookings"} recorded`}
              </h2>
              <p className="mt-1 text-xs leading-5 text-blue-100/90 sm:text-sm">
                Monitor growth across students, verified tutors, session
                statuses, and commission revenue.
              </p>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className={`${errorBox} mb-5 flex items-start justify-between gap-3`}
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

      {!report ? (
        !error && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <StatCardSkeleton key={n} />
            ))}
          </div>
        )
      ) : (
        <div className="space-y-6">
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat
              label="Students"
              value={report.users.students}
              icon="users"
              tone="blue"
            />
            <Stat
              label="Tutors"
              value={report.users.tutors}
              icon="book"
              tone="indigo"
            />
            <Stat
              label="Gross revenue"
              value={formatLKR(report.revenue)}
              icon="wallet"
              tone="emerald"
            />
            <Stat
              label="Commission earned"
              value={formatLKR(report.commission)}
              icon="trendingUp"
              tone="amber"
            />
          </section>

          <section className={cardClass}>
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-200/60">
                  <Icon name="chart" className="h-4 w-4" />
                </span>
                <h2 className="text-lg font-bold text-slate-900">
                  Bookings by status
                </h2>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
                {total} total
              </span>
            </div>

            <ul className="mt-5 space-y-4">
              {bookings.map(([status, count]) => {
                const pct = total ? Math.round((count / total) * 100) : 0;
                const barColor = BAR_TONES[status] || "bg-blue-600";
                return (
                  <li key={status}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="font-semibold capitalize text-slate-800">
                        {status}
                      </span>
                      <span className="font-bold text-slate-900">
                        {count}{" "}
                        <span className="text-xs font-medium text-slate-500">
                          ({pct}%)
                        </span>
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-500 motion-reduce:transition-none ${barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className={cardClass}>
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/60">
                  <Icon name="users" className="h-4 w-4" />
                </span>
                <h2 className="text-lg font-bold text-slate-900">
                  Tutor performance
                </h2>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
                {report.tutors.length}
              </span>
            </div>

            {report.tutors.length === 0 ? (
              <p className="mt-4 rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-600">
                No tutor performance data available yet.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-120 text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs font-bold tracking-wide text-slate-500 uppercase">
                    <tr>
                      {["Tutor", "Sessions", "Earnings", "Rating"].map((h) => (
                        <th key={h} scope="col" className="py-3 pr-4">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.tutors.map((t) => {
                      const initials =
                        t.name
                          ?.trim()
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((p) => p[0])
                          .join("")
                          .toUpperCase() || "T";

                      return (
                        <tr
                          key={t.id}
                          className="transition-colors hover:bg-blue-50/40"
                        >
                          <td className="py-3.5 pr-4">
                            <div className="flex items-center gap-3">
                              <span
                                aria-hidden="true"
                                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-blue-50 text-xs font-bold text-blue-700 ring-1 ring-blue-200/60"
                              >
                                {initials}
                              </span>
                              <span className="font-bold text-slate-900">
                                {t.name}
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 pr-4 font-semibold text-slate-700">
                            {t.sessions}
                          </td>
                          <td className="py-3.5 pr-4 font-bold text-slate-900">
                            {formatLKR(t.earnings)}
                          </td>
                          <td className="py-3.5 pr-4">
                            {t.reviewCount ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                                <Icon
                                  name="star"
                                  filled
                                  className="h-3.5 w-3.5 text-amber-500"
                                />
                                {t.rating}
                                <span className="text-xs font-normal text-slate-500">
                                  ({t.reviewCount})
                                </span>
                              </span>
                            ) : (
                              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                                No reviews
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </DashboardLayout>
  );
}