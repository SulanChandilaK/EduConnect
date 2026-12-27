import { useEffect, useState } from "react";
import { requestReschedule } from "../../services/rescheduleService";
import { getBookedSlots, getTutorById } from "../../services/tutorService";
import { formatDate, formatTime, todayISO, weekdayOf } from "../../utils/format";
import { Spinner } from "../ui/Skeleton";
import { errorBox, inputClass, labelClass, primaryBtn, secondaryBtn } from "../ui/styles";

const isFuture = (date, time) => new Date(`${date}T${time}:00`) > new Date();

// Student side: shows nothing unless the booking can be moved
export default function RescheduleButton({ booking, onDone }) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [slots, setSlots] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !date) return;
    let ignore = false;
    setSlots(null);
    setError("");
    Promise.all([getTutorById(booking.tutorId), getBookedSlots(booking.tutorId, date)])
      .then(([tutor, taken]) => {
        if (ignore) return;
        const offered = tutor.availability[weekdayOf(date)] ?? [];
        setSlots(offered.filter((t) => !taken.includes(t) && isFuture(date, t)));
      })
      .catch((err) => !ignore && setError(err.message));
    return () => {
      ignore = true;
    };
  }, [open, date, booking.tutorId]);

  if (booking.status !== "accepted" || !isFuture(booking.date, booking.time)) return null;

  const waiting = booking.rescheduleRequest;
  if (waiting) {
    return (
      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-200">
        Asked for {formatDate(waiting.date)}, {formatTime(waiting.time)}
      </span>
    );
  }

  async function submit(e) {
    e.preventDefault();
    if (!time) return;
    setBusy(true);
    setError("");
    try {
      await requestReschedule(booking.id, date, time);
      setOpen(false);
      onDone("New time sent to the tutor.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className={secondaryBtn} onClick={() => setOpen(true)}>Reschedule</button>
      {open && (
        <div role="dialog" aria-modal="true" aria-label="Reschedule session" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <form onSubmit={submit} className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900">Reschedule with {booking.tutorName}</h3>
            <div>
              <label htmlFor={`new-date-${booking.id}`} className={labelClass}>New date</label>
              <input id={`new-date-${booking.id}`} type="date" required min={todayISO()} value={date} onChange={(e) => { setDate(e.target.value); setTime(""); }} className={inputClass} />
            </div>
            {date && !error && (
              slots === null ? <p className="text-sm text-slate-500">Loading times...</p>
              : slots.length === 0 ? <p className="text-sm text-amber-800">No free times on this date. Choose another.</p>
              : (
                <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="New time">
                  {slots.map((t) => (
                    <button key={t} type="button" role="radio" aria-checked={time === t} onClick={() => setTime(t)}
                      className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${time === t ? "border-blue-600 bg-blue-600 text-white" : "border-slate-300 bg-white text-slate-700 hover:border-blue-400"}`}>
                      {formatTime(t)}
                    </button>
                  ))}
                </div>
              )
            )}
            {error && <p role="alert" className={errorBox}>{error}</p>}
            <div className="flex justify-end gap-3">
              <button type="button" className={secondaryBtn} disabled={busy} onClick={() => setOpen(false)}>Close</button>
              <button type="submit" className={primaryBtn} disabled={busy || !time}>
                {busy && <Spinner />}
                Send request
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}