import { useEffect, useState } from "react";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import WifiLoader from "../../components/ui/WifiLoader";
import {
  cardClass, errorBox, inputClass, labelClass, primaryBtn, successBox,
} from "../../components/ui/styles";
import { addItem, getSettings, saveCommission, setItemActive } from "../../services/adminSettingsService";

function CatalogCard({ title, items, busy, onAdd, onToggle }) {
  const [name, setName] = useState("");

  async function submit(e) {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed && (await onAdd(trimmed))) setName("");
  }

  return (
    <section className={cardClass}>
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      <form onSubmit={submit} className="mt-4 flex gap-2">
        <input
          aria-label={`New ${title.toLowerCase()} name`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          required
          placeholder="Name"
          className={inputClass}
        />
        <button type="submit" disabled={busy} className={`${primaryBtn} shrink-0`}>Add</button>
      </form>
      <ul className="mt-4 divide-y divide-slate-200">
        {items.map((i) => (
          <li key={i.id} className="flex items-center justify-between gap-3 py-3">
            <span className={`text-sm font-semibold ${i.isActive ? "text-slate-900" : "text-slate-400"}`}>
              {i.name}{!i.isActive && " (hidden)"}
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={() => onToggle(i)}
              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-50 disabled:opacity-50"
            >
              {i.isActive ? "Hide" : "Show"}
            </button>
          </li>
        ))}
      </ul>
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

  const catalog = (type, title) => (
    <CatalogCard
      title={title}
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
          setData((d) => ({ ...d, [type]: d[type].map((i) => (i.id === item.id ? saved : i)) }));
        }, `${item.name} ${item.isActive ? "hidden" : "shown"}.`)
      }
    />
  );

  return (
    <DashboardLayout title="Platform settings" subtitle="Manage subjects, academic levels and commission.">
      {error && <p role="alert" className={`${errorBox} mb-5`}>{error}</p>}
      {notice && <p role="status" className={`${successBox} mb-5`}>{notice}</p>}

      {!data ? (
        !error && <WifiLoader text="Loading settings" />
      ) : (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(() => saveCommission(Number(rate)), "Commission rate saved.");
            }}
            className={`${cardClass} flex flex-wrap items-end gap-3`}
          >
            <div>
              <label htmlFor="rate" className={labelClass}>Platform commission (%)</label>
              <input id="rate" type="number" min="0" max="100" step="0.01" required value={rate} onChange={(e) => setRate(e.target.value)} className={inputClass} />
            </div>
            <button type="submit" disabled={busy} className={primaryBtn}>Save rate</button>
          </form>
          <div className="grid items-start gap-6 lg:grid-cols-2">
            {catalog("subjects", "Subjects")}
            {catalog("levels", "Academic levels")}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}