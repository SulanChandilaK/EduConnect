const STYLES = {
  pending: "bg-amber-50 text-amber-800 ring-amber-200",
  accepted: "bg-green-50 text-green-800 ring-green-200",
  verified: "bg-green-50 text-green-800 ring-green-200",
  approved: "bg-green-50 text-green-800 ring-green-200",
  declined: "bg-red-50 text-red-800 ring-red-200",
  rejected: "bg-red-50 text-red-800 ring-red-200",
  completed: "bg-slate-100 text-slate-700 ring-slate-200",
  draft: "bg-slate-100 text-slate-700 ring-slate-200",
};

const LABELS = {
  pending: "Pending",
  accepted: "Accepted",
  verified: "Verified",
  approved: "Approved",
  declined: "Declined",
  rejected: "Rejected",
  completed: "Completed",
  draft: "Draft",
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
        STYLES[status] ?? STYLES.pending
      }`}
    >
      {LABELS[status] ?? status}
    </span>
  );
}
