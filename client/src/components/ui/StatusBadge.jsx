const STYLES = {
  pending: "bg-amber-50 text-amber-800 ring-amber-200",
  awaiting_payment: "bg-amber-50 text-amber-800 ring-amber-200",
  accepted: "bg-green-50 text-green-800 ring-green-200",
  confirmed: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  verified: "bg-green-50 text-green-800 ring-green-200",
  approved: "bg-green-50 text-green-800 ring-green-200",
  declined: "bg-red-50 text-red-800 ring-red-200",
  rejected: "bg-red-50 text-red-800 ring-red-200",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
  rescheduled: "bg-blue-50 text-blue-700 ring-blue-200",
  completed: "bg-slate-100 text-slate-700 ring-slate-200",
  refunded: "bg-purple-50 text-purple-700 ring-purple-200",
  draft: "bg-slate-100 text-slate-700 ring-slate-200",
};

const LABELS = {
  pending: "Pending",
  awaiting_payment: "Awaiting payment",
  accepted: "Accepted",
  confirmed: "Confirmed",
  verified: "Verified",
  approved: "Approved",
  declined: "Declined",
  rejected: "Rejected",
  cancelled: "Cancelled",
  rescheduled: "Rescheduled",
  completed: "Completed",
  refunded: "Refunded",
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