import { useEffect, useState } from "react";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import WifiLoader from "../../components/ui/WifiLoader";
import { Spinner } from "../../components/ui/Skeleton";
import {
  cardClass,
  errorBox,
  focusRing,
  inputClass,
  labelClass,
  primaryBtn,
  successBox,
} from "../../components/ui/styles";
import {
  addItem,
  getSettings,
  saveCommission,
  setItemActive,
} from "../../services/adminSettingsService";

const ICONS = {
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </>
  ),
  book: (
    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
  ),
  award: (
    <>
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
    </>
  ),
  percent: (
    <>
      <line x1="19" y1="5" x2="5" y2="19" />
      <circle cx="6.5" cy="6.5" r="2.5" />
      <circle cx="17.5" cy="17.5" r="2.5" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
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

function CatalogCard({ title, icon, items, busy, onAdd, onToggle }) {
  const [name, setName] = useState("");
  const activeCount = items.filter((i) => i.isActive).length;

  async function submit(e) {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed && (await onAdd(trimmed))) setName("");
  }

  return (
    <section className={cardClass}>
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-200/60">
            <Icon name={icon} className="h-4 w-4" />
          </span>
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
          {activeCount} active
        </span>
      </div>

      <form onSubmit={submit} className="mt-4 flex gap-2.5">
        <input
          aria-label={`New ${title.toLowerCase()} name`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          required
          placeholder={`Add new ${title.toLowerCase().replace(/s$/, "")}...`}
          className={inputClass}
        />
        <button
          type="submit"
          disabled={busy}
          className={`${primaryBtn} shrink-0`}
        >
          <Icon name="plus" className="h-4 w-4" />
          Add
        </button>
      </form>

      {items.length === 0 ? (
        <p className="mt-4 rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">
          No {title.toLowerCase()} added yet.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-slate-100">
          {items.map((i) => (
            <li
              key={i.id}
              className="flex items-center justify-between gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-blue-50/30"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    i.isActive ? "bg-emerald-500" : "bg-slate-300"
                  }`}
                />
                <span
                  className={`truncate text-sm font-semibold ${
                    i.isActive ? "text-slate-900" : "text-slate-400"
                  }`}
                >
                  {i.name}
                </span>
                {!i.isActive && (
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                    Hidden
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => onToggle(i)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${focusRing} ${
                  i.isActive
                    ? "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    : "text-blue-700 hover:bg-blue-50"
                }`}
              >
                {i.isActive ? "Hide" : "Show"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function AdminSettings() {
  const [data, setData] = useState(null);
  const [rate, setRate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    getSettings()
      .then((d) => {
        setData(d);
        setRate(String(d.commissionRate));
      })
      .catch((err) => setError(err.message));
  }, []);

  async function run(action, message) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(message);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  const catalog = (type, title, icon) => (
    <CatalogCard
      title={title}
      icon={icon}
      items={data[type]}
      busy={busy}
      onAdd={(name) =>
        run(async () => {
          const created = await addItem(type, name);
          setData((d) => ({ ...d, [type]: [...d[type], created] }));
        }, `${name} added.`)
      }
      onToggle={(item) =>
        run(async () => {
          const saved = await setItemActive(type, item.id, !item.isActive);
          setData((d) => ({
            ...d,
            [type]: d[type].map((i) => (i.id === item.id ? saved : i)),
          }));
        }, `${item.name} ${item.isActive ? "hidden" : "shown"}.`)
      }
    />
  );

  return (
    <DashboardLayout
      title="Platform settings"
      subtitle="Manage subjects, academic levels and commission."
    >
      {/* Royal-Blue Gradient Summary Strip */}
      <section
        aria-label="Platform settings overview"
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
              <Icon name="settings" className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold tracking-wider text-blue-200 uppercase">
                Configuration
              </p>
              <h2 className="mt-0.5 text-lg font-extrabold tracking-tight text-white sm:text-xl">
                {!data
                  ? "Loading platform settings..."
                  : `${data.commissionRate}% platform commission`}
              </h2>
              <p className="mt-1 text-xs leading-5 text-blue-100/90 sm:text-sm">
                Control the commission fee, active tutoring subjects, and
                supported academic levels across EduConnect.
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

      {!data ? (
        !error && (
          <div className="py-12">
            <WifiLoader text="Loading settings" />
          </div>
        )
      ) : (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                await saveCommission(Number(rate));
                setData((d) => ({ ...d, commissionRate: Number(rate) }));
              }, "Commission rate saved.");
            }}
            className={`${cardClass} flex flex-wrap items-end justify-between gap-4`}
          >
            <div className="flex flex-1 flex-wrap items-end gap-4">
              <div className="flex items-center gap-3 self-center">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-200/70">
                  <Icon name="percent" className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Platform commission
                  </h2>
                  <p className="text-xs text-slate-500">
                    Percentage deducted from each completed booking
                  </p>
                </div>
              </div>

              <div className="w-full max-w-44">
                <label htmlFor="rate" className={labelClass}>
                  Commission (%)
                </label>
                <input
                  id="rate"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  required
                  value={rate}
                  onChange={(e) => setRate(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <button type="submit" disabled={busy} className={primaryBtn}>
              {busy && <Spinner />}
              Save rate
            </button>
          </form>

          <div className="grid items-start gap-6 lg:grid-cols-2">
            {catalog("subjects", "Subjects", "book")}
            {catalog("levels", "Academic levels", "award")}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}