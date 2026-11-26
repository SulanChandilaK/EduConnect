import { useEffect, useState } from "react";
import { Link } from "react-router";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import StatusBadge from "../../components/ui/StatusBadge";
import { cardClass, errorBox, secondaryBtn } from "../../components/ui/styles";
import { getApplications } from "../../services/adminService";

const TABS = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

export default function AdminApplications() {
  const [status, setStatus] = useState("pending");
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    setLoading(true);
    setError("");

    getApplications(status)
      .then((items) => {
        if (!ignore) setApplications(items);
      })
      .catch((err) => {
        if (!ignore) {
          setApplications([]);
          setError(err.message);
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [status]);

  return (
    <DashboardLayout
      title="Tutor applications"
      subtitle="Review qualification evidence and approve or reject tutors."
    >
      <div className="mb-6 flex gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setStatus(tab.value)}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              status === tab.value
                ? "bg-blue-600 text-white"
                : "border border-slate-300 text-slate-700 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className={`${errorBox} mb-6`}>
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-slate-500">Loading applications...</p>
      ) : applications.length === 0 && !error ? (
        <p className="rounded-xl bg-slate-50 p-6 text-center text-slate-600">
          No {status} applications.
        </p>
      ) : (
        <ul className="space-y-4">
          {applications.map((item) => (
            <li
              key={item.id}
              className={`${cardClass} flex flex-wrap items-center justify-between gap-4`}
            >
              <div>
                <div className="flex items-center gap-3">
                  <p className="font-semibold">{item.tutorName}</p>
                  <StatusBadge status={item.status} />
                </div>
                <p className="text-sm text-slate-600">{item.tutorEmail}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {item.headline || "No headline"} · {item.documentCount}{" "}
                  document{item.documentCount === 1 ? "" : "s"}
                </p>
                <p className="text-xs text-slate-500">
                  Submitted {new Date(item.submittedAt).toLocaleString()}
                </p>
              </div>

              <Link
                to={`/admin/applications/${item.id}`}
                className={secondaryBtn}
              >
                Review
              </Link>
            </li>
          ))}
        </ul>
      )}
    </DashboardLayout>
  );
}