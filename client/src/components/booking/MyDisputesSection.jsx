import { cardClass, errorBox } from "../ui/styles";
import { Spinner } from "../ui/Skeleton";
import { formatDate } from "../../utils/format";

const STATUS_STYLES = {
  open: "bg-amber-50 text-amber-700 ring-amber-600/20",
  resolved: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
};

export default function MyDisputesSection({
  disputes = [],
  loading = false,
  error = "",
}) {
  return (
    <section className={`${cardClass} mt-6`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-bold text-slate-900">Reported problems</h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
            {loading ? "..." : disputes.length}
          </span>
        </div>
      </div>

      {error && (
        <p role="alert" className={`${errorBox} mt-4`}>
          {error}
        </p>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
          <Spinner />
          Loading reported problems...
        </div>
      ) : disputes.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">
          You have not reported any problems yet.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {disputes.map((d) => {
            const badgeStyle =
              STATUS_STYLES[d.status] ||
              "bg-slate-100 text-slate-700 ring-slate-600/15";

            return (
              <li
                key={d.id}
                className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900">
                      Booking #{d.bookingId}
                    </p>
                    {d.createdAt && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        Reported on {formatDate(d.createdAt.slice(0, 10))}
                      </p>
                    )}
                  </div>

                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${badgeStyle}`}
                  >
                    {d.status}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-6 text-slate-700">
                  {d.description}
                </p>

                {d.resolution && (
                  <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-sm text-emerald-900">
                    <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                      Resolution
                    </p>
                    <p className="mt-1 whitespace-pre-wrap">{d.resolution}</p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}