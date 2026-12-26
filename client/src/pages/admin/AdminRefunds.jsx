import { useEffect, useState } from "react";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import ConfirmModal from "../../components/ui/ConfirmModal";
import StatusBadge from "../../components/ui/StatusBadge";
import { ListRowSkeleton } from "../../components/ui/Skeleton";
import {
  cardClass,
  dangerBtn,
  errorBox,
  focusRing,
  labelClass,
  primaryBtn,
  successBox,
  textareaClass,
} from "../../components/ui/styles";
import { decideRefund, getRefunds } from "../../services/adminRefundService";
import { formatDate, formatLKR } from "../../utils/format";

const TABS = [
  ["pending", "Pending"],
  ["approved", "Approved"],
  ["rejected", "Rejected"],
];

const ICONS = {
  refund: (
    <>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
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
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  xCircle: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m15 9-6 6M9 9l6 6" />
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

function RefundCard({ refund, onDecide }) {
  const [note, setNote] = useState("");
  const isApproved = refund.status === "approved";
  const isRejected = refund.status === "rejected";

  return (
    <li className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-all duration-200 hover:border-blue-200 hover:shadow-md hover:shadow-blue-950/5 motion-reduce:transition-none sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex min-w-0 items-start gap-3.5">
          <span
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1 ${
              isApproved
                ? "bg-emerald-50 text-emerald-600 ring-emerald-200/70"
                : isRejected
                  ? "bg-red-50 text-red-600 ring-red-200/70"
                  : "bg-blue-50 text-blue-600 ring-blue-200/70"
            }`}
          >
            <Icon
              name={
                isApproved
                  ? "checkCircle"
                  : isRejected
                    ? "xCircle"
                    : "refund"
              }
              className="h-5 w-5"
            />
          </span>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="text-base font-extrabold text-slate-900">
                {formatLKR(refund.amount)}
              </p>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                Booking #{refund.bookingId}
              </span>
              <StatusBadge status={refund.status} />
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="user" className="h-3.5 w-3.5 text-slate-400" />
                <strong className="font-semibold text-slate-700">
                  {refund.studentName}
                </strong>{" "}
                with{" "}
                <strong className="font-semibold text-slate-700">
                  {refund.tutorName}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="calendar" className="h-3.5 w-3.5 text-slate-400" />
                Requested {formatDate(refund.createdAt)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-xl bg-slate-50/80 p-4 ring-1 ring-slate-200/60">
        <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">
          Refund reason
        </p>
        <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-slate-700">
          {refund.reason}
        </p>
      </div>

      {refund.status !== "pending" ? (
        <div
          className={`mt-4 flex items-start gap-2.5 rounded-xl border p-4 text-sm ${
            isApproved
              ? "border-emerald-200/80 bg-emerald-50/70 text-emerald-950"
              : "border-red-200/80 bg-red-50/70 text-red-950"
          }`}
        >
          <Icon
            name={isApproved ? "checkCircle" : "xCircle"}
            className={`mt-0.5 h-4 w-4 shrink-0 ${
              isApproved ? "text-emerald-600" : "text-red-600"
            }`}
          />
          <div>
            <p className="text-xs font-bold tracking-wide uppercase">
              Decision note
            </p>
            <p className="mt-1 whitespace-pre-wrap leading-6">{refund.note}</p>
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
          <div>
            <label htmlFor={`note-${refund.id}`} className={labelClass}>
              Decision note
            </label>
            <textarea
              id={`note-${refund.id}`}
              rows={2}
              maxLength={1000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Why are you approving or rejecting this refund request?"
              className={textareaClass}
            />
          </div>
          <div className="flex flex-wrap justify-end gap-2.5">
            <button
              type="button"
              disabled={!note.trim()}
              className={dangerBtn}
              onClick={() => onDecide(refund, "rejected", note.trim())}
            >
              <Icon name="xCircle" className="h-4 w-4" />
              Reject
            </button>
            <button
              type="button"
              disabled={!note.trim()}
              className={primaryBtn}
              onClick={() => onDecide(refund, "approved", note.trim())}
            >
              <Icon name="checkCircle" className="h-4 w-4" />
              Approve
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

export default function AdminRefunds() {
  const [status, setStatus] = useState("pending");
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [decision, setDecision] = useState(null); // { refund, status, note }
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");
    getRefunds(status)
      .then((r) => !ignore && setList(r))
      .catch((err) => !ignore && setError(err.message))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [status]);

  async function confirm() {
    setBusy(true);
    setError("");
    try {
      await decideRefund(decision.refund.id, decision.status, decision.note);
      setList((items) => items.filter((r) => r.id !== decision.refund.id));
      setNotice(`Refund ${decision.status}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
      setDecision(null);
    }
  }

  const approving = decision?.status === "approved";

  return (
    <DashboardLayout
      title="Refund requests"
      subtitle="Approve or reject student refund requests."
    >
      <ConfirmModal
        open={Boolean(decision)}
        title={approving ? "Approve this refund?" : "Reject this refund?"}
        message={
          decision &&
          `${formatLKR(decision.refund.amount)} for ${
            decision.refund.studentName
          }. This decision cannot be changed.`
        }
        confirmLabel={approving ? "Approve refund" : "Reject refund"}
        variant={approving ? "primary" : "danger"}
        busy={busy}
        onConfirm={confirm}
        onCancel={() => setDecision(null)}
      />

      {/* Royal-Blue Gradient Summary Strip */}
      <section
        aria-label="Refunds overview"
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
              <Icon name="refund" className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold tracking-wider text-blue-200 uppercase">
                Payment Refunds
              </p>
              <h2 className="mt-0.5 text-lg font-extrabold tracking-tight text-white sm:text-xl">
                {loading
                  ? "Loading refund requests..."
                  : `${list.length} ${status} refund ${
                      list.length === 1 ? "request" : "requests"
                    }`}
              </h2>
              <p className="mt-1 text-xs leading-5 text-blue-100/90 sm:text-sm">
                Review student refund reasons carefully and leave a clear
                decision note before approving or rejecting.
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
        aria-label="Filter refund requests by status"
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
        <div
          className={`${cardClass} border-dashed border-slate-300 bg-slate-50/70 py-12 text-center`}
        >
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-200/70">
            <Icon name="checkCircle" className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold text-slate-900">
            No {status} refund requests
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {status === "pending"
              ? "You're all caught up! There are no pending refund requests right now."
              : `No ${status} refund requests found.`}
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {list.map((r) => (
            <RefundCard
              key={r.id}
              refund={r}
              onDecide={(refund, s, note) => {
                setNotice("");
                setDecision({ refund, status: s, note });
              }}
            />
          ))}
        </ul>
      )}
    </DashboardLayout>
  );
}