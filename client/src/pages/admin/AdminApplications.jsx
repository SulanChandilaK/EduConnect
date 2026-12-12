import { useEffect, useState } from "react";
import { Link } from "react-router";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import StatusBadge from "../../components/ui/StatusBadge";
import { ListRowSkeleton } from "../../components/ui/Skeleton";
import { cardClass, errorBox, primaryBtn } from "../../components/ui/styles";
import { getApplications } from "../../services/adminService";
import { formatDate, formatLKR } from "../../utils/format";

const TABS = [
  { value: "pending", label: "Pending review" },
  { value: "verified", label: "Verified" },
  { value: "rejected", label: "Rejected" },
];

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
      {error && <p className={`${errorBox} mb-6`}>{error}</p>}

      {/* Filter Tabs */}
      <div className="mb-5 flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const active = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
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

      <section className={cardClass}>
        {loading && <ListRowSkeleton count={4} />}

        {!loading && applications.length === 0 && (
          <p className="rounded-xl bg-slate-50 p-6 text-sm text-slate-600">
            No tutor applications found in this category.
          </p>
        )}

        {!loading && applications.length > 0 && (
          <ul className="divide-y divide-slate-200">
            {applications.map((app) => {
              const subjectNames =
                app.subjects ||
                (app.offerings || []).map((o) => o.subject);
              return (
                <li
                  key={app.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <p className="font-bold text-slate-900">
                        {app.fullName || app.user?.fullName || "Tutor"}
                      </p>
                      <StatusBadge status={app.status} />
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      {subjectNames.length > 0
                        ? subjectNames.join(", ")
                        : "No subjects"}{" "}
                      ·{" "}
                      {app.hourlyRate
                        ? `${formatLKR(app.hourlyRate)}/hr`
                        : "Rate not set"}
                    </p>
                    {app.submittedAt && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        Submitted {formatDate(app.submittedAt)}
                      </p>
                    )}
                  </div>

                  <Link
                    to={`/admin/applications/${app.id}`}
                    className={primaryBtn}
                  >
                    Review application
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