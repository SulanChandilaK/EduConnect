import { useEffect, useState } from "react";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import ConfirmModal from "../../components/ui/ConfirmModal";
import StatusBadge from "../../components/ui/StatusBadge";
import { ListRowSkeleton } from "../../components/ui/Skeleton";
import {
  cardClass, dangerBtn, errorBox, labelClass, primaryBtn, successBox, textareaClass,
} from "../../components/ui/styles";
import { decideRefund, getRefunds } from "../../services/adminRefundService";
import { formatDate, formatLKR } from "../../utils/format";

const TABS = [["pending", "Pending"], ["approved", "Approved"], ["rejected", "Rejected"]];

function RefundCard({ refund, onDecide }) {
  const [note, setNote] = useState("");

  return (
    <li className={cardClass}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-bold text-slate-900">
          {formatLKR(refund.amount)}, booking #{refund.bookingId}
        </p>
        <StatusBadge status={refund.status} />
      </div>
      <p className="mt-1 text-xs text-slate-500">
        {refund.studentName} with {refund.tutorName}, requested {formatDate(refund.createdAt)}
      </p>
      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">{refund.reason}</p>

      {refund.status !== "pending" ? (
        <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
          <strong>Decision note:</strong> {refund.note}
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          <div>
            <label htmlFor={`note-${refund.id}`} className={labelClass}>Decision note</label>
            <textarea
              id={`note-${refund.id}`}
              rows={2}
              maxLength={1000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Why are you approving or rejecting this?"
              className={textareaClass}
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={!note.trim()} className={primaryBtn} onClick={() => onDecide(refund, "approved", note.trim())}>Approve</button>
            <button type="button" disabled={!note.trim()} className={dangerBtn} onClick={() => onDecide(refund, "rejected", note.trim())}>Reject</button>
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
    <DashboardLayout title="Refund requests" subtitle="Approve or reject student refund requests.">
      <ConfirmModal
        open={Boolean(decision)}
        title={approving ? "Approve this refund?" : "Reject this refund?"}
        message={decision && `${formatLKR(decision.refund.amount)} for ${decision.refund.studentName}. This decision cannot be changed.`}
        confirmLabel={approving ? "Approve refund" : "Reject refund"}
        variant={approving ? "primary" : "danger"}
        busy={busy}
        onConfirm={confirm}
        onCancel={() => setDecision(null)}
      />

      {error && <p role="alert" className={`${errorBox} mb-5`}>{error}</p>}
      {notice && <p role="status" className={`${successBox} mb-5`}>{notice}</p>}

      <div className="mb-5 flex flex-wrap gap-2">
        {TABS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={status === value}
            onClick={() => { setStatus(value); setNotice(""); }}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              status === value ? "bg-blue-600 text-white shadow-xs" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className={cardClass}><ListRowSkeleton count={3} /></div>
      ) : list.length === 0 ? (
        <p className={`${cardClass} text-sm text-slate-600`}>No {status} refund requests.</p>
      ) : (
        <ul className="space-y-4">
          {list.map((r) => (
            <RefundCard key={r.id} refund={r} onDecide={(refund, s, note) => { setNotice(""); setDecision({ refund, status: s, note }); }} />
          ))}
        </ul>
      )}
    </DashboardLayout>
  );
}