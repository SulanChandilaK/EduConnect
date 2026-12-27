import { useState } from "react";
import { answerReschedule } from "../../services/rescheduleService";
import { formatDate, formatTime } from "../../utils/format";
import { primaryBtn, secondaryBtn } from "../ui/styles";

// Tutor side: shows nothing unless the student is waiting for an answer
export default function RescheduleAnswer({ booking, onDone }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const request = booking.rescheduleRequest;

  if (!request || new Date(`${booking.date}T${booking.time}:00`) <= new Date()) return null;

  async function answer(value) {
    setBusy(true);
    setError("");
    try {
      await answerReschedule(booking.id, value);
      onDone(value === "accepted" ? "Session moved to the new time." : "New time rejected.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full rounded-xl bg-blue-50 p-3 ring-1 ring-blue-200">
      <p className="text-sm font-semibold text-blue-900">
        Student asks to move to {formatDate(request.date)} at {formatTime(request.time)}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" disabled={busy} className={primaryBtn} onClick={() => answer("accepted")}>Accept new time</button>
        <button type="button" disabled={busy} className={secondaryBtn} onClick={() => answer("rejected")}>Keep old time</button>
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-red-700">{error}</p>}
    </div>
  );
}