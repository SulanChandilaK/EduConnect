import { useEffect, useState } from "react";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import {
  cardClass,
  errorBox,
  primaryBtn,
  successBox,
} from "../../components/ui/styles";
import { useAuth } from "../../context/AuthContext";
import { DAYS, TIME_SLOTS } from "../../mocks/tutors";
import { getMyTutorProfile, saveMyTutorProfile } from "../../services/tutorService";
import { formatTime } from "../../utils/format";

export default function TutorAvailability() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [availability, setAvailability] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    getMyTutorProfile(user)
      .then((p) => {
        setProfile(p);
        setAvailability(p.availability ?? {});
      })
      .catch((err) => setError(err.message));
  }, [user]);

  function toggleSlot(day, slot) {
    const current = availability[day] ?? [];
    const next = current.includes(slot)
      ? current.filter((s) => s !== slot)
      : [...current, slot].sort();
    setAvailability({ ...availability, [day]: next });
    setNotice("");
  }

  function clearDay(day) {
    setAvailability({ ...availability, [day]: [] });
    setNotice("");
  }

  async function handleSave() {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const saved = await saveMyTutorProfile(user, { ...profile, availability });
      setProfile(saved);
      setNotice("Availability saved. Students can now book these slots.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const totalSlots = Object.values(availability).reduce((n, list) => n + list.length, 0);

  return (
    <DashboardLayout
      title="Weekly availability"
      subtitle="Select the one-hour slots you can teach each week."
      actions={
        <button type="button" onClick={handleSave} disabled={saving || !profile} className={primaryBtn}>
          {saving ? "Saving..." : "Save availability"}
        </button>
      }
    >
      {error && <p role="alert" className={`${errorBox} mb-6`}>{error}</p>}
      {notice && <p role="status" className={`${successBox} mb-6`}>{notice}</p>}

      {!profile ? (
        <p className="text-slate-500">Loading...</p>
      ) : (
        <>
          <p className="mb-4 text-sm text-slate-600" aria-live="polite">
            {totalSlots} slot{totalSlots === 1 ? "" : "s"} selected per week
          </p>

          <div className="space-y-4">
            {DAYS.map((day) => {
              const selected = availability[day] ?? [];
              return (
                <section key={day} className={cardClass}>
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold">{day}</h2>
                    {selected.length > 0 && (
                      <button
                        type="button"
                        onClick={() => clearDay(day)}
                        className="text-sm font-semibold text-blue-700 hover:underline"
                      >
                        Clear day
                      </button>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {TIME_SLOTS.map((slot) => (
                      <label key={slot} className="cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selected.includes(slot)}
                          onChange={() => toggleSlot(day, slot)}
                          className="peer sr-only"
                        />
                        <span className="block rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors peer-checked:border-blue-600 peer-checked:bg-blue-600 peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600">
                          {formatTime(slot)}
                        </span>
                      </label>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
