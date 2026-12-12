import { useEffect, useState } from "react";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import WifiLoader from "../../components/ui/WifiLoader";
import { Spinner } from "../../components/ui/Skeleton";
import { cardClass, errorBox, primaryBtn, successBox } from "../../components/ui/styles";
import { useAuth } from "../../context/AuthContext";
import { DAYS, TIME_SLOTS } from "../../mocks/tutors";
import { getTutorProfile } from "../../services/tutorProfileService";
import { getMyAvailability, saveMyAvailability } from "../../services/tutorService";
import { formatTime } from "../../utils/format";

export default function TutorAvailability() {
  const { user } = useAuth();
  const [week, setWeek] = useState({});
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    Promise.all([getMyAvailability(user), getTutorProfile()])
      .then(([availability, prof]) => {
        setWeek(availability);
        setProfile(prof);
      })
      .catch((err) => {
        setError(err.message);
        setLoadFailed(true);
      })
      .finally(() => setLoading(false));
  }, [user]);

  function toggle(day, slot) {
    const current = week[day] ?? [];
    const next = current.includes(slot)
      ? current.filter((s) => s !== slot)
      : [...current, slot].sort();
    setWeek({ ...week, [day]: next });
    setDirty(true);
  }

  async function save() {
    setSaving(true);
    setError("");
    try {
      await saveMyAvailability(user, week, profile);
      setDirty(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const total = Object.values(week).reduce((sum, slots) => sum + slots.length, 0);

  return (
    <DashboardLayout
      title="Weekly availability"
      subtitle="Select the one-hour slots you can teach each week."
      actions={
        <button type="button" onClick={save} disabled={!dirty || saving || loadFailed} className={primaryBtn}>
          {saving && <Spinner />}
          {saving ? "Saving..." : "Save availability"}
        </button>
      }
    >
      {error && <p role="alert" className={`${errorBox} mb-4`}>{error}</p>}
      {profile && profile.status !== "verified" && (
        <p className={`${successBox} mb-4`}>
          Students will see these slots after your profile is verified.
        </p>
      )}

      {loading ? (
        <WifiLoader text="Loading availability" />
      ) : (
        <section className={`${cardClass} space-y-4`}>
          <p role="status" className="text-sm font-semibold text-slate-700">
            {total} slot{total === 1 ? "" : "s"} selected{dirty ? " (not saved yet)" : ""}
          </p>
          {DAYS.map((day) => (
            <fieldset key={day} disabled={saving || loadFailed} className="border-t border-slate-100 pt-3">
              <legend className="sr-only">{day}</legend>
              <p aria-hidden="true" className="mb-2 text-sm font-bold text-slate-900">{day}</p>
              <div className="flex flex-wrap gap-2">
                {TIME_SLOTS.map((slot) => {
                  const on = (week[day] ?? []).includes(slot);
                  return (
                    <button
                      key={slot}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(day, slot)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        on
                          ? "border-blue-600 bg-blue-600 text-white"
                          : "border-slate-300 bg-white text-slate-700 hover:border-blue-400"
                      }`}
                    >
                      {formatTime(slot)}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </section>
      )}
    </DashboardLayout>
  );
}
