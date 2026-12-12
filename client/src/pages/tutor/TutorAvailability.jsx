import { useEffect, useState } from "react";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import ConfirmModal from "../../components/ui/ConfirmModal";
import WifiLoader from "../../components/ui/WifiLoader";
import { Spinner } from "../../components/ui/Skeleton";
import {
  cardClass,
  errorBox,
  primaryBtn,
  secondaryBtn,
  successBox,
} from "../../components/ui/styles";
import { useAuth } from "../../context/AuthContext";
import { DAYS, TIME_SLOTS } from "../../mocks/tutors";
import { getTutorProfile } from "../../services/tutorProfileService";
import {
  getMyAvailability,
  saveMyAvailability,
} from "../../services/tutorService";
import { formatTime } from "../../utils/format";

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const WEEKENDS = ["Saturday", "Sunday"];

export default function TutorAvailability() {
  const { user } = useAuth();
  const [week, setWeek] = useState({});
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [error, setError] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);

  // "all" shows the full 7-day planner; selecting a day focuses on that day
  const [activeDay, setActiveDay] = useState("all");
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");

    Promise.all([getMyAvailability(user), getTutorProfile()])
      .then(([availability, prof]) => {
        if (ignore) return;
        setWeek(availability || {});
        setProfile(prof);
      })
      .catch((err) => {
        if (ignore) return;
        setError(err.message);
        setLoadFailed(true);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [user]);

  function applyWeekChange(nextWeek) {
    setWeek(nextWeek);
    setDirty(true);
    setSavedBanner(false);
  }

  function toggle(day, slot) {
    const current = week[day] ?? [];
    const next = current.includes(slot)
      ? current.filter((s) => s !== slot)
      : [...current, slot].sort();
    applyWeekChange({ ...week, [day]: next });
  }

  function selectAllForDay(day) {
    applyWeekChange({ ...week, [day]: [...TIME_SLOTS].sort() });
  }

  function clearDay(day) {
    applyWeekChange({ ...week, [day]: [] });
  }

  function copyDayToWeekdays(sourceDay) {
    const sourceSlots = [...(week[sourceDay] ?? [])];
    const next = { ...week };
    for (const wd of WEEKDAYS) {
      next[wd] = [...sourceSlots];
    }
    applyWeekChange(next);
  }

  function applyPreset(preset) {
    const eveningSlots = TIME_SLOTS.filter((s) => Number(s.split(":")[0]) >= 16);
    const morningSlots = TIME_SLOTS.filter((s) => Number(s.split(":")[0]) < 13);
    const next = {};

    for (const day of DAYS) {
      if (preset === "weekday-evenings") {
        next[day] = WEEKDAYS.includes(day) ? [...eveningSlots] : [...(week[day] ?? [])];
      } else if (preset === "weekend-mornings") {
        next[day] = WEEKENDS.includes(day) ? [...morningSlots] : [...(week[day] ?? [])];
      } else {
        next[day] = [];
      }
    }
    applyWeekChange(next);
  }

  async function save() {
    setSaving(true);
    setError("");
    setSavedBanner(false);
    try {
      await saveMyAvailability(user, week, profile);
      setDirty(false);
      setSavedBanner(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function discard() {
    setLoading(true);
    getMyAvailability(user)
      .then((availability) => {
        setWeek(availability || {});
        setDirty(false);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  const totalSlots = Object.values(week).reduce(
    (sum, slots) => sum + (slots?.length ?? 0),
    0
  );
  const activeDaysCount = DAYS.filter((d) => (week[d]?.length ?? 0) > 0).length;
  const visibleDays = activeDay === "all" ? DAYS : [activeDay];

  return (
    <DashboardLayout
      title="Weekly availability"
      subtitle="Select the one-hour slots you can teach each week. Students can only request open times."
      actions={
        <div className="flex flex-wrap items-center gap-2.5">
          {dirty && (
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
              Unsaved changes
            </span>
          )}
          <button
            type="button"
            onClick={save}
            disabled={!dirty || saving || loadFailed}
            className={primaryBtn}
          >
            {saving && <Spinner />}
            {saving ? "Saving..." : "Save availability"}
          </button>
        </div>
      }
    >
      <ConfirmModal
        open={confirmClearOpen}
        title="Clear all weekly time slots?"
        message="This will deselect all teaching slots across every day of the week. Your changes will take effect once you click Save availability."
        confirmLabel="Clear all slots"
        variant="danger"
        onConfirm={() => {
          applyPreset("clear");
          setConfirmClearOpen(false);
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />

      {error && (
        <p role="alert" className={`${errorBox} mb-5`}>
          {error}
        </p>
      )}

      {savedBanner && (
        <p role="status" className={`${successBox} mb-5`}>
          {profile?.status === "verified"
            ? "Weekly availability saved! Students will now see your updated open slots."
            : "Schedule saved. Students will see it once your profile is verified."}
        </p>
      )}

      {profile && profile.status !== "verified" && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 px-5 py-3.5 text-sm text-blue-950">
          <p>
            <strong className="font-bold">Draft schedule:</strong> You can set
            up your weekly hours now—students will see these slots once your
            tutor profile is verified.
          </p>
        </div>
      )}

      {loading ? (
        <div className="py-12">
          <WifiLoader text="Loading availability" />
        </div>
      ) : (
        <div className="space-y-6">
          <section className="grid gap-4 lg:grid-cols-12">
            <div className={`${cardClass} flex items-center justify-between gap-4 lg:col-span-5`}>
              <div>
                <p className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                  Weekly Teaching Capacity
                </p>
                <p
                  role="status"
                  className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900"
                >
                  {totalSlots} {totalSlots === 1 ? "hour" : "hours"}{" "}
                  <span className="text-sm font-medium text-slate-500">
                    across {activeDaysCount}{" "}
                    {activeDaysCount === 1 ? "day" : "days"}
                  </span>
                </p>
              </div>
              <div
                aria-hidden="true"
                className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-200/70"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <path d="M16 2v4M8 2v4M3 10h18" />
                </svg>
              </div>
            </div>

            <div className={`${cardClass} flex flex-col justify-center lg:col-span-7`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                    Quick Fill Presets
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Populate common Sri Lankan after-school &amp; weekend windows in one click
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={saving || loadFailed}
                    onClick={() => applyPreset("weekday-evenings")}
                    className="rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50"
                  >
                    + Weekday evenings
                  </button>

                  <button
                    type="button"
                    disabled={saving || loadFailed}
                    onClick={() => applyPreset("weekend-mornings")}
                    className="rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50"
                  >
                    + Weekend mornings
                  </button>

                  {totalSlots > 0 && (
                    <button
                      type="button"
                      disabled={saving || loadFailed}
                      onClick={() => setConfirmClearOpen(true)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:border-rose-200 hover:bg-rose-50 disabled:opacity-50"
                    >
                      Clear all
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>

          <div
            role="tablist"
            aria-label="Filter schedule by day"
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeDay === "all"}
              onClick={() => setActiveDay("all")}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-all sm:text-sm ${
                activeDay === "all"
                  ? "bg-blue-600 text-white shadow-sm shadow-blue-600/20"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:text-blue-700"
              }`}
            >
              All 7 days ({totalSlots})
            </button>

            {DAYS.map((day) => {
              const count = week[day]?.length ?? 0;
              const selected = activeDay === day;
              return (
                <button
                  key={day}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveDay(day)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm ${
                    selected
                      ? "bg-blue-600 text-white shadow-sm shadow-blue-600/20"
                      : "border border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:text-blue-700"
                  }`}
                >
                  <span>{day.slice(0, 3)}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                      selected
                        ? "bg-white/20 text-white"
                        : count > 0
                        ? "bg-blue-50 text-blue-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="space-y-4">
            {visibleDays.map((day) => {
              const selectedSlots = week[day] ?? [];
              const allSelected =
                TIME_SLOTS.length > 0 &&
                selectedSlots.length === TIME_SLOTS.length;

              return (
                <fieldset
                  key={day}
                  disabled={saving || loadFailed}
                  className={`${cardClass} transition-all ${
                    selectedSlots.length > 0
                      ? "border-blue-200/80"
                      : "border-slate-200/90"
                  }`}
                >
                  <legend className="sr-only">{day}</legend>

                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-base font-bold text-slate-900">
                        {day}
                      </h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          selectedSlots.length > 0
                            ? "bg-blue-50 text-blue-700 ring-1 ring-blue-200/70"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {selectedSlots.length}{" "}
                        {selectedSlots.length === 1 ? "slot" : "slots"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {WEEKDAYS.includes(day) && selectedSlots.length > 0 && (
                        <button
                          type="button"
                          onClick={() => copyDayToWeekdays(day)}
                          className="rounded-lg px-2.5 py-1 font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                        >
                          Copy to Mon–Fri
                        </button>
                      )}

                      {!allSelected && (
                        <button
                          type="button"
                          onClick={() => selectAllForDay(day)}
                          className="rounded-lg px-2.5 py-1 font-semibold text-blue-700 transition hover:bg-blue-50"
                        >
                          Select all
                        </button>
                      )}

                      {selectedSlots.length > 0 && (
                        <button
                          type="button"
                          onClick={() => clearDay(day)}
                          className="rounded-lg px-2.5 py-1 font-semibold text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7">
                    {TIME_SLOTS.map((slot) => {
                      const on = selectedSlots.includes(slot);
                      return (
                        <button
                          key={slot}
                          type="button"
                          aria-pressed={on}
                          onClick={() => toggle(day, slot)}
                          className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all active:scale-[0.98] ${
                            on
                              ? "border-blue-600 bg-blue-600 text-white shadow-xs shadow-blue-600/20"
                              : "border-slate-200 bg-slate-50/60 text-slate-700 hover:border-blue-300 hover:bg-blue-50/40 hover:text-blue-700"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full ${
                              on ? "bg-white" : "bg-slate-300"
                            }`}
                          />
                          {formatTime(slot)}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              );
            })}
          </div>

          {dirty && (
            <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-white/95 px-5 py-3.5 shadow-xl shadow-blue-950/10 backdrop-blur-md">
              <p className="text-sm font-semibold text-slate-800">
                You have unsaved schedule changes ({totalSlots}{" "}
                {totalSlots === 1 ? "slot" : "slots"} selected).
              </p>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={discard}
                  className={secondaryBtn}
                >
                  Discard
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={save}
                  className={primaryBtn}
                >
                  {saving && <Spinner />}
                  {saving ? "Saving..." : "Save availability"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}