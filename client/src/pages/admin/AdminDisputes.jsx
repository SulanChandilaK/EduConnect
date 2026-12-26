import { useEffect, useState } from "react";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { ListRowSkeleton, Spinner } from "../../components/ui/Skeleton";
import {
  cardClass,
  errorBox,
  focusRing,
  labelClass,
  primaryBtn,
  successBox,
  textareaClass,
} from "../../components/ui/styles";
import { getDisputes, resolveDispute } from "../../services/adminDisputeService";
import { formatDate } from "../../utils/format";

const TABS = [
  ["open", "Open"],
  ["resolved", "Resolved"],
];

const ICONS = {
  alert: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 8v4M12 16h.01" />
    </>
  ),
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6" />
    </>
  ),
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

function DisputeCard({ dispute, onResolve }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    await onResolve(dispute.id, text.trim());
    setBusy(false);
  }

  const isResolved = dispute.status === "resolved";

  return (
    <li className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-all duration-200 hover:border-blue-200 hover:shadow-md hover:shadow-blue-950/5 motion-reduce:transition-none sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex min-w-0 items-start gap-3.5">
          <span
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1 ${
              isResolved
                ? "bg-emerald-50 text-emerald-600 ring-emerald-200/70"
                : "bg-amber-50 text-amber-600 ring-amber-200/70"
            }`}
          >
            <Icon name={isResolved ? "checkCircle" : "alert"} className="h-5 w-5" />
          </span>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-base font-bold text-slate-900">
                Booking #{dispute.bookingId}
              </p>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${
                  isResolved
                    ? "bg-emerald-50 text-emerald-800 ring-emerald-200"
                    : "bg-amber-50 text-amber-800 ring-amber-200"
                }`}
              >
                {dispute.status}
              </span>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="user" className="h-3.5 w-3.5 text-slate-400" />
                Raised by{" "}
                <strong className="font-semibold text-slate-700">
                  {dispute.raisedBy}
                </strong>
                <span className="rounded-md bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold capitalize text-blue-700">
                  {dispute.raisedByRole}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="calendar" className="h-3.5 w-3.5 text-slate-400" />
                {formatDate(dispute.createdAt)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-xl bg-slate-50/80 p-4 ring-1 ring-slate-200/60">
        <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">
          Issue description
        </p>
        <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-slate-700">
          {dispute.description}
        </p>
      </div>

      {isResolved ? (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-4 text-sm text-emerald-950">
          <Icon
            name="checkCircle"
            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
          />
          <div>
            <p className="text-xs font-bold tracking-wide text-emerald-800 uppercase">
              Resolution
            </p>
            <p className="mt-1 whitespace-pre-wrap leading-6">
              {dispute.resolution}
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-3 border-t border-slate-100 pt-4">
          <div>
            <label htmlFor={`res-${dispute.id}`} className={labelClass}>
              Resolution
            </label>
            <textarea
              id={`res-${dispute.id}`}
              rows={3}
              maxLength={1000}
              required
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Explain the decision clearly for both parties..."
              className={textareaClass}
            />
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={busy} className={primaryBtn}>
              {busy ? (
                <Spinner />
              ) : (
                <Icon name="checkCircle" className="h-4 w-4" />
              )}
              {busy ? "Resolving..." : "Mark resolved"}
            </button>
          </div>
        </form>
      )}
    </li>
  );
}

export default function AdminDisputes() {
  const [status, setStatus] = useState("open");
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");
    getDisputes(status)
      .then((d) => !ignore && setList(d))
      .catch((err) => !ignore && setError(err.message))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [status]);

  async function handleResolve(id, resolution) {
    setError("");
    setNotice("");
    try {
      await resolveDispute(id, resolution);
      setList((items) => items.filter((d) => d.id !== id));
      setNotice("Dispute resolved.");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <DashboardLayout
      title="Disputes"
      subtitle="Review and resolve issues raised by students and tutors."
    >
      {/* Royal-Blue Gradient Summary Strip */}
      <section
        aria-label="Disputes overview"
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
              <Icon name="alert" className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold tracking-wider text-blue-200 uppercase">
                Resolution Center
              </p>
              <h2 className="mt-0.5 text-lg font-extrabold tracking-tight text-white sm:text-xl">
                {loading
                  ? "Loading disputes..."
                  : `${list.length} ${status} ${
                      list.length === 1 ? "dispute" : "disputes"
                    }`}
              </h2>
              <p className="mt-1 text-xs leading-5 text-blue-100/90 sm:text-sm">
                Investigate booking issues fairly and record a clear resolution
                for students and tutors.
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

      {notice && (
        <div
          role="status"
          className={`${successBox} mb-5 flex items-start justify-between gap-3`}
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

      <div
        role="tablist"
        aria-label="Filter disputes by status"
        className="mb-5 flex flex-wrap gap-2"
      >
        {TABS.map(([value, label]) => {
          const active = status === value;
          return (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setStatus(value);
                setNotice("");
              }}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-all motion-reduce:transition-none sm:text-sm ${focusRing} ${
                active
                  ? "bg-blue-600 text-white shadow-xs shadow-blue-600/25"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-blue-50/50 hover:text-blue-700"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className={cardClass}>
          <ListRowSkeleton count={3} />
        </div>
      ) : list.length === 0 ? (
        <div className={`${cardClass} border-dashed border-slate-300 bg-slate-50/70 py-12 text-center`}>
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-200/70">
            <Icon name="checkCircle" className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold text-slate-900">
            No {status} disputes
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {status === "open"
              ? "You're all caught up! There are no open disputes waiting for review."
              : "No resolved disputes found yet."}
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {list.map((d) => (
            <DisputeCard key={d.id} dispute={d} onResolve={handleResolve} />
          ))}
        </ul>
      )}
    </DashboardLayout>
  );
}