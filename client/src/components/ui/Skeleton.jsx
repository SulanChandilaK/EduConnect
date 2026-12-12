import { cardClass } from "./styles";

/**
 * Inline rotating spinner for submit and action buttons.
 */
export function Spinner({ className = "h-4 w-4" }) {
  return (
    <svg
      className={`animate-spin ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3.5"
      />
      <path
        className="opacity-90"
        fill="currentColor"
        d="M4 12a8 8 0 018-8v3.5a4.5 4.5 0 00-4.5 4.5H4z"
      />
    </svg>
  );
}

/**
 * Shimmering placeholder for dashboard KPI stat cards.
 */
export function StatCardSkeleton() {
  return (
    <div className={`${cardClass} animate-pulse`} aria-hidden="true">
      <div className="flex items-center justify-between">
        <div className="h-4 w-28 rounded-md bg-slate-200" />
        <div className="h-9 w-9 rounded-xl bg-slate-100" />
      </div>
      <div className="mt-4 h-8 w-20 rounded-lg bg-slate-200" />
    </div>
  );
}

/**
 * Shimmering placeholder for booking/application list rows.
 */
export function ListRowSkeleton({ count = 3 }) {
  return (
    <div className="divide-y divide-slate-100" aria-hidden="true">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="flex flex-wrap items-center justify-between gap-4 py-4 animate-pulse"
        >
          <div className="space-y-2">
            <div className="h-4 w-44 rounded-md bg-slate-200" />
            <div className="h-3.5 w-64 rounded-md bg-slate-100" />
          </div>
          <div className="h-7 w-20 rounded-full bg-slate-200" />
        </div>
      ))}
    </div>
  );
}

/**
 * Shimmering placeholder matching the TutorCard layout.
 */
export function TutorCardSkeleton() {
  return (
    <div
      className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs animate-pulse"
      aria-hidden="true"
    >
      <div className="h-40 w-full bg-blue-100/70" />
      <div className="p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2 flex-1">
            <div className="h-4 w-3/4 rounded-md bg-slate-200" />
            <div className="h-3.5 w-1/2 rounded-md bg-slate-100" />
          </div>
          <div className="h-5 w-16 rounded-full bg-slate-100" />
        </div>
        <div className="h-3.5 w-full rounded-md bg-slate-100" />
        <div className="h-3.5 w-5/6 rounded-md bg-slate-100" />
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
          <div className="space-y-1.5">
            <div className="h-3.5 w-20 rounded-md bg-slate-200" />
            <div className="h-4 w-24 rounded-md bg-slate-200" />
          </div>
          <div className="h-10 w-28 rounded-xl bg-slate-200" />
        </div>
      </div>
    </div>
  );
}