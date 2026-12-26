import { useEffect, useState } from "react";
import { Link } from "react-router";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import StatusBadge from "../../components/ui/StatusBadge";
import { ListRowSkeleton } from "../../components/ui/Skeleton";
import {
  cardClass,
  errorBox,
  focusRing,
  primaryBtn,
} from "../../components/ui/styles";
import { getApplications } from "../../services/adminService";
import { formatDate, formatLKR } from "../../utils/format";

// The server accepts pending | approved | rejected
const TABS = [
  { value: "pending", label: "Pending review" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

const ICONS = {
  shield: (
    <>
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  file: (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </>
  ),
  arrowRight: <path d="M5 12h14m-7-7 7 7-7 7" />,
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

export default function AdminApplications() {
  const [statusFilter, setStatusFilter] = useState("pending");
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");

    getApplications(statusFilter)
      .then((list) => !ignore && setApplications(list))
      .catch((err) => !ignore && setError(err.message))
      .finally(() => !ignore && setLoading(false));

    return () => {
      ignore = true;
    };
  }, [statusFilter]);

  return (
    <DashboardLayout
      title="Tutor verification queue"
      subtitle="Review tutor qualifications and supporting documents before approving public listings."
    >
      {/* Royal-Blue Gradient Summary Strip */}
      <section
        aria-label="Verification queue overview"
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
              <Icon name="shield" className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold tracking-wider text-blue-200 uppercase">
                Verification Queue
              </p>
              <h2 className="mt-0.5 text-lg font-extrabold tracking-tight text-white sm:text-xl">
                {loading
                  ? "Loading applications..."
                  : `${applications.length} ${statusFilter} ${
                      applications.length === 1 ? "application" : "applications"
                    }`}
              </h2>
              <p className="mt-1 text-xs leading-5 text-blue-100/90 sm:text-sm">
                Inspect declared qualifications and uploaded evidence before
                publishing tutor profiles.
              </p>
            </div>
          </div>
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

      {/* Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter applications by status"
        className="mb-5 flex flex-wrap gap-2"
      >
        {TABS.map((tab) => {
          const active = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStatusFilter(tab.value)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-all motion-reduce:transition-none sm:text-sm ${focusRing} ${
                active
                  ? "bg-blue-600 text-white shadow-xs shadow-blue-600/25"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-blue-50/50 hover:text-blue-700"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <section className={cardClass}>
        <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
          <h2 className="text-base font-bold text-slate-900">
            Tutor applications
          </h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
            {loading ? "..." : applications.length}
          </span>
        </div>

        {loading && <ListRowSkeleton count={4} />}

        {!loading && applications.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-200/70">
              <Icon name="shield" className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-slate-900">
              No {statusFilter} applications
            </p>
            <p className="mt-1 text-xs text-slate-600">
              No tutor applications found in this category right now.
            </p>
          </div>
        )}

        {!loading && applications.length > 0 && (
          <ul className="space-y-3">
            {applications.map((app) => {
              const initials =
                app.tutorName
                  ?.trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((p) => p[0])
                  .join("")
                  .toUpperCase() || "T";

              return (
                <li
                  key={app.id}
                  className="group flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 transition-all duration-200 hover:border-blue-200 hover:bg-blue-50/20 hover:shadow-md hover:shadow-blue-950/5 motion-reduce:transition-none sm:p-5"
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div
                      aria-hidden="true"
                      className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-sm font-extrabold text-blue-700 ring-1 ring-blue-200/60 transition-colors group-hover:bg-blue-600 group-hover:text-white motion-reduce:transition-none"
                    >
                      {initials}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <p className="font-bold text-slate-900">
                          {app.tutorName || "Tutor"}
                        </p>
                        <StatusBadge status={app.status} />
                      </div>

                      <p className="mt-1 text-sm text-slate-600">
                        {app.headline || "No headline"}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-slate-500">
                        <span className="font-semibold text-slate-800">
                          {app.hourlyRate
                            ? `${formatLKR(app.hourlyRate)}/hr`
                            : "Rate not set"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Icon name="file" className="h-3.5 w-3.5 text-slate-400" />
                          {app.documentCount ?? 0}{" "}
                          {app.documentCount === 1 ? "document" : "documents"}
                        </span>
                        {app.submittedAt && (
                          <span className="inline-flex items-center gap-1">
                            <Icon
                              name="calendar"
                              className="h-3.5 w-3.5 text-slate-400"
                            />
                            Submitted {formatDate(app.submittedAt)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <Link
                    to={`/admin/applications/${app.id}`}
                    className={primaryBtn}
                  >
                    Review application
                    <Icon name="arrowRight" className="h-4 w-4" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </DashboardLayout>
  );
}