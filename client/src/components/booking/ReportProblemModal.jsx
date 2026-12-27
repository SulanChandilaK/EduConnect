import { useEffect, useState } from "react";
import { createDispute } from "../../services/disputeService";
import { formatDate, formatTime } from "../../utils/format";
import { Spinner } from "../ui/Skeleton";
import {
  errorBox,
  focusRing,
  labelClass,
  primaryBtn,
  secondaryBtn,
  textareaClass,
} from "../ui/styles";

export default function ReportProblemModal({ booking, onClose, onSubmitted }) {
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!booking) return;
    setDescription("");
    setError("");
  }, [booking]);

  useEffect(() => {
    if (!booking) return;
    function handleKeyDown(e) {
      if (e.key === "Escape" && !submitting) {
        onClose?.();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [booking, submitting, onClose]);

  if (!booking) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = description.trim();
    if (!trimmed) {
      setError("Please describe the problem before submitting.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const dispute = await createDispute({
        bookingId: booking.id,
        description: trimmed,
      });
      onSubmitted?.(dispute);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-problem-modal-title"
      onClick={() => !submitting && onClose?.()}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              id="report-problem-modal-title"
              className="text-lg font-bold text-slate-900"
            >
              Report a problem
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              {booking.subject} · {formatDate(booking.date)} at{" "}
              {formatTime(booking.time)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close report problem modal"
            className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 ${focusRing}`}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div>
          <label htmlFor="disputeDescription" className={labelClass}>
            Describe the problem
          </label>
          <textarea
            id="disputeDescription"
            rows={4}
            maxLength={1000}
            required
            disabled={submitting}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. The other participant did not join the session."
            className={textareaClass}
          />
          <p className="mt-1 text-right text-xs text-slate-500">
            {description.length} / 1000
          </p>
        </div>

        {error && (
          <p role="alert" className={errorBox}>
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className={secondaryBtn}
          >
            Cancel
          </button>
          <button type="submit" disabled={submitting} className={primaryBtn}>
            {submitting && <Spinner />}
            {submitting ? "Submitting..." : "Submit report"}
          </button>
        </div>
      </form>
    </div>
  );
}