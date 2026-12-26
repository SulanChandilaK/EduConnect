import { useEffect, useState } from "react";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { ListRowSkeleton, Spinner } from "../../components/ui/Skeleton";
import {
  cardClass, errorBox, labelClass, primaryBtn, successBox, textareaClass,
} from "../../components/ui/styles";
import { getDisputes, resolveDispute } from "../../services/adminDisputeService";
import { formatDate } from "../../utils/format";

const TABS = [["open", "Open"], ["resolved", "Resolved"]];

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

  return (
    <li className={cardClass}>
      <p className="font-bold text-slate-900">Booking #{dispute.bookingId}</p>
      <p className="mt-1 text-xs text-slate-500">
        Raised by {dispute.raisedBy} ({dispute.raisedByRole}) on {formatDate(dispute.createdAt)}
      </p>
      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">{dispute.description}</p>

      {dispute.status === "resolved" ? (
        <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
          <strong>Resolution:</strong> {dispute.resolution}
        </p>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-3">
          <div>
            <label htmlFor={`res-${dispute.id}`} className={labelClass}>Resolution</label>
            <textarea
              id={`res-${dispute.id}`}
              rows={3}
              maxLength={1000}
              required
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Explain the decision"
              className={textareaClass}
            />
          </div>
          <button type="submit" disabled={busy} className={primaryBtn}>
            {busy && <Spinner />}
            Mark resolved
          </button>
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
    <DashboardLayout title="Disputes" subtitle="Review and resolve issues raised by students and tutors.">
      {error && <p role="alert" className={`${errorBox} mb-5`}>{error}</p>}
      {notice && <p role="status" className={`${successBox} mb-5`}>{notice}</p>}

      <div className="mb-5 flex gap-2">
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
        <p className={`${cardClass} text-sm text-slate-600`}>No {status} disputes.</p>
      ) : (
        <ul className="space-y-4">
          {list.map((d) => <DisputeCard key={d.id} dispute={d} onResolve={handleResolve} />)}
        </ul>
      )}
    </DashboardLayout>
  );
}