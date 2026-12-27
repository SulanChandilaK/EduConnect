import { useEffect, useState } from "react";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import TutorDocuments from "../../components/tutor/TutorDocuments";
import ConfirmModal from "../../components/ui/ConfirmModal";
import StatusBadge from "../../components/ui/StatusBadge";
import WifiLoader from "../../components/ui/WifiLoader";
import { Spinner } from "../../components/ui/Skeleton";
import {
  cardClass,
  errorBox,
  focusRing,
  inputClass,
  labelClass,
  primaryBtn,
  secondaryBtn,
  successBox,
  textareaClass,
} from "../../components/ui/styles";
import { useAuth } from "../../context/AuthContext";
import { getCatalogue } from "../../services/catalogueService";
import {
  getTutorProfile,
  saveTutorProfile,
  submitTutorApplication,
} from "../../services/tutorProfileService";

const ICONS = {
  shield: (
    <>
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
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
  plus: <path d="M12 5v14M5 12h14" />,
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  alertTriangle: (
    <>
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <path d="M12 9v4M12 17h.01" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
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

export default function TutorProfile() {
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const [headline, setHeadline] = useState("");
  const [bio, setBio] = useState("");
  const [hourlyRate, setHourlyRate] = useState("");
  const [offerings, setOfferings] = useState([]);
  const [catalogue, setCatalogue] = useState({ subjects: [], levels: [] });
  const [catalogueLoading, setCatalogueLoading] = useState(true);
  const [catalogueError, setCatalogueError] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [selectedLevel, setSelectedLevel] = useState("");
  const [qualificationsText, setQualificationsText] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    getTutorProfile()
      .then((data) => {
        setProfile(data);
        setHeadline(data.headline || "");
        setBio(data.bio || "");
        setHourlyRate(data.hourlyRate ? String(data.hourlyRate) : "");
        setOfferings(data.offerings || []);
        setQualificationsText((data.qualifications || []).join("\n"));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let ignore = false;
    setCatalogueLoading(true);
    setCatalogueError("");

    getCatalogue()
      .then((data) => {
        if (ignore) return;
        setCatalogue(data);
        if (data.subjects.length > 0) setSelectedSubject(data.subjects[0].name);
        if (data.levels.length > 0) setSelectedLevel(data.levels[0].name);
      })
      .catch((err) => !ignore && setCatalogueError(err.message))
      .finally(() => !ignore && setCatalogueLoading(false));

    return () => {
      ignore = true;
    };
  }, []);

  function addOffering() {
    if (!selectedSubject || !selectedLevel) return;
    const exists = offerings.some(
      (o) =>
        o.subject === selectedSubject && o.academicLevel === selectedLevel
    );
    if (!exists) {
      setOfferings([
        ...offerings,
        { subject: selectedSubject, academicLevel: selectedLevel },
      ]);
    }
  }

  function removeOffering(idx) {
    setOfferings(offerings.filter((_, i) => i !== idx));
  }

  function buildPayload() {
    const qualifications = qualificationsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    return {
      headline: headline.trim(),
      bio: bio.trim(),
      hourlyRate: Number(hourlyRate),
      qualifications,
      offerings,
    };
  }

  async function handleSave(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      const updated = await saveTutorProfile(buildPayload());
      setProfile((prev) => ({
        ...updated,
        latestApplication: prev?.latestApplication ?? null,
      }));
      setNotice("Teaching profile saved.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmSubmit() {
    setError("");
    setNotice("");
    setSubmitting(true);
    try {
      await saveTutorProfile(buildPayload());
      const res = await submitTutorApplication();
      setProfile((prev) => ({
        ...prev,
        ...(res?.profile || {}),
        status: "pending",
      }));
      setNotice(
        "Your profile has been submitted for administrator verification."
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
      setConfirmSubmitOpen(false);
    }
  }

  if (loading) {
    return (
      <DashboardLayout title="Teaching profile">
        <div className="py-12">
          <WifiLoader text="Loading profile" />
        </div>
      </DashboardLayout>
    );
  }

  const isPending = profile?.status === "pending";
  const rejectionReason =
    profile?.latestApplication?.decisionReason ||
    profile?.rejectionReason ||
    profile?.adminNotes;
  const showRejectionNotice =
    Boolean(rejectionReason) &&
    (profile?.status === "rejected" ||
      (profile?.status === "draft" &&
        profile?.latestApplication?.status === "rejected"));

  const initials =
    user?.fullName
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "T";

  return (
    <DashboardLayout
      title="Teaching profile"
      subtitle={`Signed in as ${user.fullName}`}
      actions={<StatusBadge status={profile?.status || "draft"} />}
    >
      <ConfirmModal
        open={confirmSubmitOpen}
        title="Submit profile for verification?"
        message="An EduConnect administrator will inspect your profile details and uploaded qualification documents before publishing your tutor listing."
        confirmLabel="Submit for review"
        busy={submitting}
        onConfirm={handleConfirmSubmit}
        onCancel={() => setConfirmSubmitOpen(false)}
      />

      {error && (
        <div
          role="alert"
          className={`${errorBox} mb-6 flex items-start justify-between gap-3`}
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
          className={`${successBox} mb-6 flex items-start justify-between gap-3`}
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

      {isPending && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/80 p-4 text-sm text-blue-950">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-blue-100 text-blue-700">
            <Icon name="clock" className="h-4 w-4" />
          </span>
          <div>
            <p className="font-bold">Profile under review</p>
            <p className="mt-0.5 text-xs leading-5 text-blue-900/80 sm:text-sm">
              Your teaching profile is currently locked while an EduConnect
              administrator verifies your details and documents.
            </p>
          </div>
        </div>
      )}

      {showRejectionNotice && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
            <Icon name="alertTriangle" className="h-4 w-4" />
          </span>
          <div>
            <p className="font-bold">Administrator feedback:</p>
            <p className="mt-1 whitespace-pre-wrap">{rejectionReason}</p>
          </div>
        </div>
      )}

      <div className="space-y-6">
        <form
          onSubmit={handleSave}
          className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs"
        >
          <div className="relative isolate overflow-hidden bg-linear-to-r from-blue-600 via-blue-700 to-blue-950 px-6 py-7 text-white sm:px-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 text-white opacity-10"
              style={{
                backgroundImage:
                  "radial-gradient(currentColor 1px, transparent 1px)",
                backgroundSize: "16px 16px",
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 -z-10 h-56 w-56 rounded-full bg-blue-400/25 blur-3xl"
            />

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-4">
                <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white/15 text-2xl font-extrabold text-white ring-2 ring-white/30 backdrop-blur-xs">
                  <span aria-hidden="true">{initials}</span>
                </div>

                <div className="min-w-0">
                  <h2 className="break-words text-xl font-extrabold tracking-tight sm:text-2xl">
                    {user?.fullName || "Tutor"}
                  </h2>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-blue-100/90">
                    <Icon name="shield" className="h-3.5 w-3.5" />
                    Public teaching profile
                  </p>
                </div>
              </div>

              {hourlyRate && (
                <span className="rounded-xl bg-white/15 px-3.5 py-1.5 text-sm font-extrabold text-white ring-1 ring-white/25 backdrop-blur-xs">
                  LKR {Number(hourlyRate).toLocaleString()} / hr
                </span>
              )}
            </div>
          </div>

          <div className="space-y-6 p-6 sm:p-8">
            <div>
              <label htmlFor="headline" className={labelClass}>
                Profile headline
              </label>
              <input
                id="headline"
                type="text"
                disabled={isPending}
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g. B.Sc. Engineering Graduate · A/L Combined Maths Tutor (6+ yrs)"
                className={`${inputClass} disabled:bg-slate-100`}
              />
            </div>

            <div>
              <label htmlFor="bio" className={labelClass}>
                About your teaching style
              </label>
              <textarea
                id="bio"
                rows={4}
                disabled={isPending}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Describe your teaching experience, past-paper focus, and medium of instruction..."
                className={`${textareaClass} disabled:bg-slate-100`}
              />
            </div>

            <div className="max-w-xs">
              <label htmlFor="hourlyRate" className={labelClass}>
                Hourly rate (LKR)
              </label>
              <input
                id="hourlyRate"
                type="number"
                min="500"
                step="100"
                disabled={isPending}
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
                placeholder="2500"
                className={`${inputClass} disabled:bg-slate-100`}
              />
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-blue-50 text-blue-600 ring-1 ring-blue-200/60">
                  <Icon name="book" className="h-3.5 w-3.5" />
                </span>
                <span className="text-sm font-semibold text-slate-800">
                  Subjects &amp; exam levels you teach
                </span>
              </div>

              {!isPending && (
                <div className="mt-3 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      aria-label="Subject"
                      disabled={catalogueLoading || catalogue.subjects.length === 0}
                      value={selectedSubject}
                      onChange={(e) => setSelectedSubject(e.target.value)}
                      className={`${inputClass} w-auto min-w-44 disabled:bg-slate-100`}
                    >
                      {catalogueLoading ? (
                        <option value="">Loading subjects...</option>
                      ) : catalogue.subjects.length === 0 ? (
                        <option value="">No subjects available</option>
                      ) : (
                        catalogue.subjects.map((s) => (
                          <option key={s.id} value={s.name}>
                            {s.name}
                          </option>
                        ))
                      )}
                    </select>

                    <select
                      aria-label="Academic level"
                      disabled={catalogueLoading || catalogue.levels.length === 0}
                      value={selectedLevel}
                      onChange={(e) => setSelectedLevel(e.target.value)}
                      className={`${inputClass} w-auto min-w-36 disabled:bg-slate-100`}
                    >
                      {catalogueLoading ? (
                        <option value="">Loading levels...</option>
                      ) : catalogue.levels.length === 0 ? (
                        <option value="">No levels available</option>
                      ) : (
                        catalogue.levels.map((l) => (
                          <option key={l.id} value={l.name}>
                            {l.name}
                          </option>
                        ))
                      )}
                    </select>

                    <button
                      type="button"
                      disabled={catalogueLoading || !selectedSubject || !selectedLevel}
                      onClick={addOffering}
                      className={secondaryBtn}
                    >
                      <Icon name="plus" className="h-4 w-4" />
                      Add subject
                    </button>
                  </div>

                  {catalogueError && (
                    <p role="alert" className={errorBox}>
                      Could not load subjects and levels: {catalogueError}
                    </p>
                  )}
                </div>
              )}

              {offerings.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">
                  No subject offerings added yet.
                </p>
              ) : (
                <div className="mt-3.5 flex flex-wrap gap-2">
                  {offerings.map((o, idx) => (
                    <span
                      key={`${o.subject}-${o.academicLevel}`}
                      className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-800 ring-1 ring-blue-200 transition hover:bg-blue-100 motion-reduce:transition-none"
                    >
                      <span>
                        {o.subject} · {o.academicLevel}
                      </span>
                      {!isPending && (
                        <button
                          type="button"
                          onClick={() => removeOffering(idx)}
                          aria-label={`Remove ${o.subject} ${o.academicLevel}`}
                          className={`grid h-4 w-4 place-items-center rounded-full text-blue-600 transition hover:bg-red-100 hover:text-red-700 ${focusRing}`}
                        >
                          <Icon name="x" className="h-3 w-3" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center gap-2">
                <Icon name="award" className="h-4 w-4 text-blue-600" />
                <label
                  htmlFor="qualifications"
                  className="text-sm font-semibold text-slate-800"
                >
                  Qualifications (one per line)
                </label>
              </div>
              <textarea
                id="qualifications"
                rows={3}
                disabled={isPending}
                value={qualificationsText}
                onChange={(e) => setQualificationsText(e.target.value)}
                placeholder={
                  "B.Sc. (Hons) in Engineering, University of Moratuwa\nGCE A/L Physical Science — 3 A passes"
                }
                className={`${textareaClass} disabled:bg-slate-100`}
              />
            </div>

            {!isPending && (
              <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
                <button type="submit" disabled={saving} className={secondaryBtn}>
                  {saving && <Spinner />}
                  {saving ? "Saving..." : "Save draft"}
                </button>

                <button
                  type="button"
                  disabled={saving || submitting}
                  onClick={() => setConfirmSubmitOpen(true)}
                  className={primaryBtn}
                >
                  {submitting && <Spinner />}
                  Submit for verification
                </button>
              </div>
            )}
          </div>
        </form>

        <div className={cardClass}>
          <TutorDocuments disabled={isPending} />
        </div>
      </div>
    </DashboardLayout>
  );
}