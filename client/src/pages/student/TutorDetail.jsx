import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import StatusBadge from "../../components/ui/StatusBadge";
import {
  cardClass,
  errorBox,
  inputClass,
  labelClass,
  primaryBtn,
  successBox,
  textareaClass,
} from "../../components/ui/styles";
import { useAuth } from "../../context/AuthContext";
import { DAYS } from "../../mocks/tutors";
import {
  createBooking,
  getBookedSlots,
  getTutorById,
} from "../../services/tutorService";
import { formatLKR, formatTime, todayISO, weekdayOf } from "../../utils/format";

export default function TutorDetail() {
  const { id } = useParams();
  const { user } = useAuth();

  const [tutor, setTutor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [subject, setSubject] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [note, setNote] = useState("");
  const [bookedSlots, setBookedSlots] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    getTutorById(id)
      .then((data) => {
        setTutor(data);
        setSubject(data.subjects[0] ?? "");
      })
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  // refresh already-booked slots whenever the date changes
  useEffect(() => {
    if (!tutor || !date) return;
    getBookedSlots(tutor.id, date).then(setBookedSlots).catch(() => setBookedSlots([]));
  }, [tutor, date, success]);

  const freeSlots = useMemo(() => {
    if (!tutor || !date) return [];
    const offered = tutor.availability[weekdayOf(date)] ?? [];
    return offered.filter((slot) => !bookedSlots.includes(slot));
  }, [tutor, date, bookedSlots]);

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    if (!date || !time) {
      setFormError("Please choose a date and an available time slot.");
      return;
    }

    setSubmitting(true);
    try {
      await createBooking(user, { tutor, subject, date, time, note: note.trim() });
      setSuccess(true);
      setTime("");
      setNote("");
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <DashboardLayout title="Tutor profile">
        <p className="text-slate-500">Loading...</p>
      </DashboardLayout>
    );
  }

  if (loadError || !tutor) {
    return (
      <DashboardLayout title="Tutor profile">
        <p className={errorBox}>{loadError || "Tutor not found."}</p>
        <Link to="/student/tutors" className="mt-4 inline-block font-semibold text-blue-700 hover:underline">
          Back to search
        </Link>
      </DashboardLayout>
    );
  }

  const availableDays = DAYS.filter((d) => (tutor.availability[d] ?? []).length > 0);

  return (
    <DashboardLayout
      title={tutor.fullName}
      subtitle={tutor.headline}
      actions={<StatusBadge status={tutor.status} />}
    >
      <Link to="/student/tutors" className="mb-4 inline-block text-sm font-semibold text-blue-700 hover:underline">
        ← Back to search
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Profile details */}
        <div className="space-y-6 lg:col-span-2">
          <section className={cardClass}>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
              <p className="font-semibold">
                {tutor.reviewCount > 0
                  ? `★ ${tutor.rating.toFixed(1)} (${tutor.reviewCount} reviews)`
                  : "New tutor, no reviews yet"}
              </p>
              <p className="font-bold">{formatLKR(tutor.hourlyRate)} / hour</p>
            </div>

            <h2 className="mt-6 text-lg font-bold">About</h2>
            <p className="mt-2 leading-7 text-slate-700">{tutor.bio || "No description added yet."}</p>
          </section>

          <section className={cardClass}>
            <h2 className="text-lg font-bold">Subjects and levels</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {tutor.subjects.map((s) => (
                <span key={s} className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">{s}</span>
              ))}
              {tutor.levels.map((l) => (
                <span key={l} className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-700">{l}</span>
              ))}
            </div>

            <h2 className="mt-6 text-lg font-bold">Qualifications</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-700">
              {tutor.qualifications.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          </section>

          <section className={cardClass}>
            <h2 className="text-lg font-bold">Weekly availability</h2>
            {availableDays.length === 0 ? (
              <p className="mt-2 text-slate-600">No availability published yet.</p>
            ) : (
              <dl className="mt-3 space-y-2 text-sm">
                {availableDays.map((day) => (
                  <div key={day} className="flex gap-4">
                    <dt className="w-24 shrink-0 font-semibold">{day}</dt>
                    <dd className="text-slate-600">
                      {tutor.availability[day].map(formatTime).join(", ")}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        </div>

        {/* Booking request */}
        <aside className="lg:sticky lg:top-36 lg:self-start">
          <form onSubmit={handleSubmit} className={`${cardClass} space-y-4`}>
            <h2 className="text-lg font-bold">Request a session</h2>

            <div>
              <label htmlFor="bookSubject" className={labelClass}>Subject</label>
              <select id="bookSubject" value={subject} onChange={(e) => setSubject(e.target.value)} className={inputClass}>
                {tutor.subjects.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="bookDate" className={labelClass}>Date</label>
              <input
                id="bookDate"
                type="date"
                min={todayISO()}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setTime("");
                  setSuccess(false);
                }}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="bookTime" className={labelClass}>Time slot</label>
              <select
                id="bookTime"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                disabled={!date || freeSlots.length === 0}
                className={inputClass}
              >
                <option value="">
                  {!date
                    ? "Choose a date first"
                    : freeSlots.length === 0
                      ? "No free slots on this day"
                      : "Select a time"}
                </option>
                {freeSlots.map((slot) => (
                  <option key={slot} value={slot}>{formatTime(slot)}</option>
                ))}
              </select>
              {date && freeSlots.length === 0 && (
                <p className="mt-2 text-xs text-slate-500">
                  This tutor teaches on: {availableDays.join(", ") || "no days yet"}.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="bookNote" className={labelClass}>Note to tutor (optional)</label>
              <textarea
                id="bookNote"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Topics you want to cover"
                className={textareaClass}
              />
            </div>

            {formError && <p role="alert" className={errorBox}>{formError}</p>}

            {success && (
              <p role="status" className={successBox}>
                Request sent. The tutor will accept or decline it.{" "}
                <Link to="/student" className="font-semibold underline">View my bookings</Link>
              </p>
            )}

            <button type="submit" disabled={submitting} className={`${primaryBtn} w-full`}>
              {submitting ? "Sending..." : "Send booking request"}
            </button>
          </form>
        </aside>
      </div>
    </DashboardLayout>
  );
}
