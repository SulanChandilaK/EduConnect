import { useEffect, useState } from "react";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import StatusBadge from "../../components/ui/StatusBadge";
import {
  cardClass,
  errorBox,
  inputClass,
  labelClass,
  primaryBtn,
  secondaryBtn,
  successBox,
  textareaClass,
} from "../../components/ui/styles";
import { useAuth } from "../../context/AuthContext";
import { LEVELS, SUBJECTS } from "../../mocks/tutors";
import {
  USE_MOCK,
  getMyTutorProfile,
  saveMyTutorProfile,
  simulateApproval,
} from "../../services/tutorService";

function ChipGroup({ legend, options, selected, onToggle }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option} className="cursor-pointer">
            <input
              type="checkbox"
              checked={selected.includes(option)}
              onChange={() => onToggle(option)}
              className="peer sr-only"
            />
            <span className="block rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition-colors peer-checked:border-blue-600 peer-checked:bg-blue-600 peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600">
              {option}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function TutorProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [qualInput, setQualInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    getMyTutorProfile(user)
      .then(setProfile)
      .catch((err) => setError(err.message));
  }, [user]);

  if (!profile) {
    return (
      <DashboardLayout title="My profile">
        {error ? <p className={errorBox}>{error}</p> : <p className="text-slate-500">Loading...</p>}
      </DashboardLayout>
    );
  }

  function set(field, value) {
    setProfile({ ...profile, [field]: value });
    setNotice("");
  }

  function toggle(field, value) {
    const list = profile[field];
    set(field, list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  }

  function addQualification() {
    const value = qualInput.trim();
    if (!value) return;
    set("qualifications", [...profile.qualifications, value]);
    setQualInput("");
  }

  function handleFiles(event) {
    // Mock mode stores file names only. Real uploads need a multipart endpoint.
    const names = Array.from(event.target.files).map((f) => f.name);
    set("documents", [...profile.documents, ...names]);
    event.target.value = "";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!profile.headline.trim()) return setError("Please add a short headline.");
    if (profile.subjects.length === 0) return setError("Select at least one subject.");
    if (profile.levels.length === 0) return setError("Select at least one level.");
    if (!(Number(profile.hourlyRate) > 0)) return setError("Enter your hourly rate.");
    if (profile.qualifications.length === 0) return setError("Add at least one qualification.");

    setSaving(true);
    try {
      const saved = await saveMyTutorProfile(user, {
        ...profile,
        hourlyRate: Number(profile.hourlyRate),
      });
      setProfile(saved);
      setNotice("Profile saved. An administrator will review your qualifications before it goes live.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleApproval() {
    try {
      setProfile(await simulateApproval(user));
      setNotice("Demo: profile marked as verified.");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <DashboardLayout
      title="My tutor profile"
      subtitle="This is what students see when they find you."
      actions={<StatusBadge status={profile.status} />}
    >
      <form onSubmit={handleSubmit} className="mx-auto max-w-3xl space-y-6">
        <section className={`${cardClass} space-y-5`}>
          <h2 className="text-lg font-bold">About you</h2>

          <div>
            <label htmlFor="headline" className={labelClass}>Headline</label>
            <input
              id="headline"
              value={profile.headline}
              onChange={(e) => set("headline", e.target.value)}
              placeholder="e.g. Combined Maths specialist, 5 years of A/L teaching"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="bio" className={labelClass}>Description</label>
            <textarea
              id="bio"
              rows={4}
              value={profile.bio}
              onChange={(e) => set("bio", e.target.value)}
              placeholder="Your teaching style, experience and what students can expect"
              className={textareaClass}
            />
          </div>
        </section>

        <section className={`${cardClass} space-y-5`}>
          <h2 className="text-lg font-bold">Teaching details</h2>

          <ChipGroup
            legend="Subjects"
            options={SUBJECTS}
            selected={profile.subjects}
            onToggle={(v) => toggle("subjects", v)}
          />

          <ChipGroup
            legend="Levels"
            options={LEVELS}
            selected={profile.levels}
            onToggle={(v) => toggle("levels", v)}
          />

          <div className="max-w-xs">
            <label htmlFor="rate" className={labelClass}>Hourly rate (LKR)</label>
            <input
              id="rate"
              type="number"
              min="0"
              step="100"
              value={profile.hourlyRate}
              onChange={(e) => set("hourlyRate", e.target.value)}
              placeholder="2000"
              className={inputClass}
            />
          </div>
        </section>

        <section className={`${cardClass} space-y-5`}>
          <h2 className="text-lg font-bold">Qualifications</h2>

          <div className="flex gap-2">
            <input
              value={qualInput}
              onChange={(e) => setQualInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addQualification();
                }
              }}
              aria-label="Add a qualification"
              placeholder="e.g. BSc Mathematics (Hons), University of Colombo"
              className={inputClass}
            />
            <button type="button" onClick={addQualification} className={secondaryBtn}>
              Add
            </button>
          </div>

          {profile.qualifications.length > 0 && (
            <ul className="space-y-2">
              {profile.qualifications.map((q, i) => (
                <li key={`${q}-${i}`} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-2.5 text-sm">
                  <span>{q}</span>
                  <button
                    type="button"
                    onClick={() => set("qualifications", profile.qualifications.filter((_, idx) => idx !== i))}
                    className="font-semibold text-red-700 hover:underline"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div>
            <label htmlFor="docs" className={labelClass}>Qualification documents</label>
            <input
              id="docs"
              type="file"
              multiple
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={handleFiles}
              className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
            />
            <p className="mt-2 text-xs text-slate-500">
              Certificates or transcripts (PDF, PNG or JPG). Only administrators can view them.
            </p>

            {profile.documents.length > 0 && (
              <ul className="mt-3 space-y-1 text-sm text-slate-700">
                {profile.documents.map((d, i) => (
                  <li key={`${d}-${i}`} className="flex items-center justify-between gap-3">
                    <span>📄 {d}</span>
                    <button
                      type="button"
                      onClick={() => set("documents", profile.documents.filter((_, idx) => idx !== i))}
                      className="font-semibold text-red-700 hover:underline"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {error && <p role="alert" className={errorBox}>{error}</p>}
        {notice && <p role="status" className={successBox}>{notice}</p>}

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={saving} className={primaryBtn}>
            {saving ? "Saving..." : "Save profile"}
          </button>

          {USE_MOCK && profile.status !== "verified" && (
            <button type="button" onClick={handleApproval} className={secondaryBtn}>
              Demo: simulate admin approval
            </button>
          )}
        </div>
      </form>
    </DashboardLayout>
  );
}
