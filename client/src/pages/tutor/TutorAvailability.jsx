import { useEffect, useState } from "react";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import ConfirmModal from "../../components/ui/ConfirmModal";
import WifiLoader from "../../components/ui/WifiLoader";
import { Spinner } from "../../components/ui/Skeleton";
import {
  cardClass,
  errorBox,
  focusRing,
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

const ICONS = {
  calendar: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </>
  ),
  sparkles: (
    <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
  ),
  copy: (
    <>
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </>
  ),
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4M12 8h.01" />
    </>
  ),
  trash: (
    <>
      <path d="M3 6h18" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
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
        next[day] = WEEKDAYS.includes(day)
          ? [...eveningSlots]
          : [...(week[day] ?? [])];
      } else if (preset === "weekend-mornings") {
        next[day] = WEEKENDS.includes(day)
          ? [...morningSlots]
          : [...(week[day] ?? [])];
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
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-amber-500"
              />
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

      {savedBanner && (
        <div
          role="status"
          className={`${successBox} mb-5 flex items-start justify-between gap-3`}
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <Icon
              name="checkCircle"
              className="h-4 w-4 shrink-0 text-emerald-600"
            />
            {profile?.status === "verified"
              ? "Weekly availability saved! Students will now see your updated open slots."
              : "Schedule saved. Students will see it once your profile is verified."}
          </span>
          <button
            type="button"
            onClick={() => setSavedBanner(false)}
            aria-label="Dismiss message"
            className={`rounded-md p-0.5 text-emerald-800 transition hover:bg-emerald-100 ${focusRing}`}
          >
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>
      )}

      {profile && profile.status !== "verified" && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/75 px-5 py-3.5 text-sm text-blue-950">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-blue-100 text-blue-700">
            <Icon name="info" className="h-4 w-4" />
          </span>
          <p className="leading-6">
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
          {/* Royal-Blue Gradient Summary Strip */}
          <section
            aria-label="Weekly availability summary"
            className="relative isolate overflow-hidden rounded-2xl bg-linear-to-r from-blue-600 via-blue-700 to-blue-950 p-6 text-white shadow-lg shadow-blue-950/15 sm:p-7"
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

            <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-4">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-xs">
                  <Icon name="calendar" className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-bold tracking-wider text-blue-200 uppercase">
                    Weekly Teaching Capacity
                  </p>
                  <p
                    role="status"
                    className="mt-0.5 text-xl font-extrabold tracking-tight text-white sm:text-2xl"
                  >
                    {totalSlots} {totalSlots === 1 ? "hour" : "hours"}{" "}
                    <span className="text-sm font-medium text-blue-100/90">
                      across {activeDaysCount}{" "}
                      {activeDaysCount === 1 ? "day" : "days"}
                    </span>
                  </p>
                  <p className="mt-1 text-xs leading-5 text-blue-100/90 sm:text-sm">
                    Toggle individual time slots below or use quick presets to
                    build your weekly schedule.
                  </p>
                </div>
              </div>

              {totalSlots > 0 && (
                <button
                  type="button"
                  disabled={saving || loadFailed}
                  onClick={() => setConfirmClearOpen(true)}
                  className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-xs font-bold text-rose-600 shadow-sm transition hover:bg-rose-50 disabled:opacity-50 motion-reduce:transition-none ${focusRing}`}
                >
                  <Icon name="trash" className="h-3.5 w-3.5" />
                  Clear all
                </button>
              )}
            </div>
          </section>

          {/* Quick Fill Presets Card */}
          <section className={`${cardClass} flex flex-wrap items-center justify-between gap-4`}>
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-200/60">
                <Icon name="sparkles" className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Quick Fill Presets
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Populate common Sri Lankan after-school &amp; weekend windows
                  in one click
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={saving || loadFailed}
                onClick={() => applyPreset("weekday-evenings")}
                className={`inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50 motion-reduce:transition-none ${focusRing}`}
              >
                <Icon name="clock" className="h-3.5 w-3.5" />
                + Weekday evenings
              </button>

              <button
                type="button"
                disabled={saving || loadFailed}
                onClick={() => applyPreset("weekend-mornings")}
                className={`inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50 motion-reduce:transition-none ${focusRing}`}
              >
                <Icon name="calendar" className="h-3.5 w-3.5" />
                + Weekend mornings
              </button>
            </div>
          </section>

          {/* Day Filter Tabs */}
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
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-all motion-reduce:transition-none sm:text-sm ${focusRing} ${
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
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all motion-reduce:transition-none sm:text-sm ${focusRing} ${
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

          {/* Day Cards & Time Slot Grid */}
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
                  className={`${cardClass} transition-all motion-reduce:transition-none ${
                    selectedSlots.length > 0
                      ? "border-blue-200/90 hover:border-blue-300"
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
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 ${focusRing}`}
                        >
                          <Icon name="copy" className="h-3.5 w-3.5" />
                          Copy to Mon–Fri
                        </button>
                      )}

                      {!allSelected && (
                        <button
                          type="button"
                          onClick={() => selectAllForDay(day)}
                          className={`rounded-lg px-2.5 py-1 font-semibold text-blue-700 transition hover:bg-blue-50 ${focusRing}`}
                        >
                          Select all
                        </button>
                      )}

                      {selectedSlots.length > 0 && (
                        <button
                          type="button"
                          onClick={() => clearDay(day)}
                          className={`rounded-lg px-2.5 py-1 font-semibold text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 ${focusRing}`}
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
                          className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all active:scale-[0.98] motion-reduce:transform-none motion-reduce:transition-none ${focusRing} ${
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
            <div className="sticky bottom-20 z-20 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-white/95 px-5 py-3.5 shadow-xl shadow-blue-950/10 backdrop-blur-md md:bottom-4">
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