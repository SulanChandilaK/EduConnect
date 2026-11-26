import { useEffect, useState } from "react";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import StatusBadge from "../../components/ui/StatusBadge";
import TutorDocuments from "../../components/tutor/TutorDocuments";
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
import {
  getTutorProfile,
  saveTutorProfile,
  submitTutorApplication,
  toTutorDraft,
} from "../../services/tutorProfileService";

export default function TutorProfile() {
  const { user } = useAuth();
  const userId = user?.id;

  const [profile, setProfile] = useState(null);
  const [baseline, setBaseline] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [subject, setSubject] = useState("");
  const [academicLevel, setAcademicLevel] = useState("");
  const [qualification, setQualification] = useState("");

  useEffect(() => {
    let ignore = false;

    setLoading(true);
    setProfile(null);
    setError("");
    setNotice("");
    setSubject("");
    setAcademicLevel("");
    setQualification("");

    if (!userId) {
      setLoading(false);
      return;
    }

    getTutorProfile()
      .then((saved) => {
        if (ignore) return;

        setProfile(saved);
        setBaseline(JSON.stringify(toTutorDraft(saved)));
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [userId]);

  function update(field, value) {
    setProfile((current) => ({
      ...current,
      [field]: value,
    }));
    setError("");
    setNotice("");
  }

  function addOffering() {
    const nextSubject = subject.trim();
    const nextLevel = academicLevel.trim();

    if (!nextSubject || !nextLevel) {
      setError("Enter both a subject and its academic level.");
      return;
    }

    if (profile.offerings.length >= 30) {
      setError("You can add up to 30 subject-level offerings.");
      return;
    }

    const duplicate = profile.offerings.some(
      (item) =>
        item.subject.toLowerCase() === nextSubject.toLowerCase() &&
        item.academicLevel.toLowerCase() === nextLevel.toLowerCase()
    );

    if (duplicate) {
      setError("That subject-level pair has already been added.");
      return;
    }

    update("offerings", [
      ...profile.offerings,
      {
        subject: nextSubject,
        academicLevel: nextLevel,
      },
    ]);

    setSubject("");
    setAcademicLevel("");
  }

  function addQualification() {
    const value = qualification.trim();

    if (!value) {
      setError("Enter a qualification before adding it.");
      return;
    }

    if (profile.qualifications.length >= 20) {
      setError("You can add up to 20 qualifications.");
      return;
    }

    if (profile.qualifications.includes(value)) {
      setError("That qualification has already been added.");
      return;
    }

    update("qualifications", [...profile.qualifications, value]);
    setQualification("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (subject.trim() || academicLevel.trim() || qualification.trim()) {
      setError(
        "Add the offering or qualification you are typing, or clear it before saving."
      );
      return;
    }

    if (profile.status === "pending") {
      setError("Your profile cannot be edited while it is under review.");
      return;
    }

    if (profile.status === "verified") {
      const confirmed = window.confirm(
        "Saving these changes will return your profile to draft and remove its verified status. Continue?"
      );

      if (!confirmed) return;
    }

    setSaving(true);

    try {
      const saved = await saveTutorProfile(profile);

      setProfile({
        ...saved,
        latestApplication: profile.latestApplication ?? null,
      });
      setBaseline(JSON.stringify(toTutorDraft(saved)));
      setNotice(
        "Draft saved to the database. It has not been submitted for verification."
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmitApplication() {
    setError("");
    setNotice("");

    if (
      !window.confirm(
        "Submit your profile and documents for administrator review? You cannot edit them while the review is pending."
      )
    ) {
      return;
    }

    setSubmitting(true);

    try {
      await submitTutorApplication();
      setProfile((current) => ({ ...current, status: "pending" }));
      setNotice("Application submitted. An administrator will review it.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading || !profile) {
    return (
      <DashboardLayout title="My tutor profile">
        {loading ? (
          <p className="text-slate-500">Loading your profile...</p>
        ) : (
          <div className="space-y-4">
            <p role="alert" className={errorBox}>
              {error || "Your profile could not be loaded."}
            </p>
            <button
              type="button"
              className={secondaryBtn}
              onClick={() => window.location.reload()}
            >
              Retry
            </button>
          </div>
        )}
      </DashboardLayout>
    );
  }

  const locked = profile.status === "pending";
  const changed =
    JSON.stringify(toTutorDraft(profile)) !== baseline;

  return (
    <DashboardLayout
      title="My tutor profile"
      subtitle="Save your teaching details as a draft."
      actions={<StatusBadge status={profile.status} />}
    >
      <form
        onSubmit={handleSubmit}
        className="mx-auto max-w-3xl space-y-6"
      >
        {profile.latestApplication?.status === "rejected" &&
          ["draft", "rejected"].includes(profile.status) && (
            <div role="alert" className={errorBox}>
              <p className="font-semibold">Your last application was rejected.</p>
              <p className="mt-1 whitespace-pre-wrap">
                Reason: {profile.latestApplication.decisionReason}
              </p>
              <p className="mt-1">
                Correct the issues, save your draft, and submit again.
              </p>
            </div>
          )}
        <div className="rounded-xl bg-blue-50 p-4 text-sm text-blue-900">
          {locked
            ? "Your profile is under review. Editing is temporarily disabled."
            : profile.status === "verified"
              ? "Saving changes will return this profile to draft and require verification again."
              : "Drafts may be incomplete. Saving does not submit your profile for administrator review."}
        </div>

        <fieldset
          disabled={saving || submitting || locked}
          className="min-w-0 space-y-6 disabled:opacity-70"
        >
          <section className={`${cardClass} space-y-5`}>
            <h2 className="text-lg font-bold">About you</h2>

            <div>
              <label htmlFor="headline" className={labelClass}>
                Headline
              </label>
              <input
                id="headline"
                className={inputClass}
                maxLength={200}
                value={profile.headline}
                onChange={(event) =>
                  update("headline", event.target.value)
                }
                placeholder="e.g. Mathematics tutor"
              />
            </div>

            <div>
              <label htmlFor="bio" className={labelClass}>
                Description
              </label>
              <textarea
                id="bio"
                className={textareaClass}
                rows={5}
                maxLength={5000}
                value={profile.bio}
                onChange={(event) =>
                  update("bio", event.target.value)
                }
                placeholder="Your teaching style and experience"
              />
            </div>

            <div className="max-w-xs">
              <label htmlFor="rate" className={labelClass}>
                Hourly rate (LKR)
              </label>
              <input
                id="rate"
                className={inputClass}
                type="number"
                min="0"
                max="99999999.99"
                step="0.01"
                value={profile.hourlyRate}
                onChange={(event) =>
                  update("hourlyRate", event.target.value)
                }
              />
              <p className="mt-2 text-xs text-slate-500">
                A draft can have a zero rate.
              </p>
            </div>
          </section>

          <section className={`${cardClass} space-y-5`}>
            <h2 className="text-lg font-bold">
              Subjects and academic levels
            </h2>

            <p className="text-sm text-slate-600">
              Add each subject together with the level you teach.
              For example: Mathematics — GCE O/L.
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="subject" className={labelClass}>
                  Subject
                </label>
                <input
                  id="subject"
                  className={inputClass}
                  maxLength={100}
                  value={subject}
                  onChange={(event) => setSubject(event.target.value)}
                  placeholder="Mathematics"
                />
              </div>

              <div>
                <label htmlFor="academicLevel" className={labelClass}>
                  Academic level
                </label>
                <input
                  id="academicLevel"
                  className={inputClass}
                  maxLength={50}
                  value={academicLevel}
                  onChange={(event) =>
                    setAcademicLevel(event.target.value)
                  }
                  placeholder="GCE O/L"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={addOffering}
              className={secondaryBtn}
            >
              Add subject-level pair
            </button>

            {profile.offerings.length === 0 ? (
              <p className="text-sm text-slate-500">
                No offerings added yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {profile.offerings.map((item, index) => (
                  <li
                    key={`${item.subject}-${item.academicLevel}`}
                    className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 text-sm"
                  >
                    <span>
                      {item.subject} — {item.academicLevel}
                    </span>
                    <button
                      type="button"
                      className="font-semibold text-red-700 hover:underline"
                      onClick={() =>
                        update(
                          "offerings",
                          profile.offerings.filter(
                            (_, itemIndex) => itemIndex !== index
                          )
                        )
                      }
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={`${cardClass} space-y-5`}>
            <h2 className="text-lg font-bold">Qualifications</h2>

            <div>
              <label htmlFor="qualification" className={labelClass}>
                Qualification
              </label>
              <input
                id="qualification"
                className={inputClass}
                maxLength={300}
                value={qualification}
                onChange={(event) =>
                  setQualification(event.target.value)
                }
                placeholder="Your degree or professional qualification"
              />
            </div>

            <button
              type="button"
              onClick={addQualification}
              className={secondaryBtn}
            >
              Add qualification
            </button>

            <ul className="space-y-2">
              {profile.qualifications.map((item, index) => (
                <li
                  key={`${item}-${index}`}
                  className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 text-sm"
                >
                  <span>{item}</span>
                  <button
                    type="button"
                    className="font-semibold text-red-700 hover:underline"
                    onClick={() =>
                      update(
                        "qualifications",
                        profile.qualifications.filter(
                          (_, itemIndex) => itemIndex !== index
                        )
                      )
                    }
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>


          </section>

          <button
            type="submit"
            className={primaryBtn}
            disabled={saving || locked || !changed}
          >
            {saving ? "Saving..." : "Save draft"}
          </button>
        </fieldset>
        <TutorDocuments
          key={userId}
          status={profile.status}
          profileBusy={
            saving ||
            submitting ||
            changed ||
            Boolean(
              subject.trim() ||
              academicLevel.trim() ||
              qualification.trim()
            )
          }
          onDocumentsChanged={() => {
            setProfile((current) => ({
              ...current,
              status: "draft",
            }));
            setNotice("");
          }}
        />

        {["draft", "rejected"].includes(profile.status) && (
          <section className={`${cardClass} space-y-3`}>
            <h2 className="text-lg font-bold">Submit for review</h2>
            <p className="text-sm text-slate-600">
              Requires a headline, a rate above zero, a qualification, a subject and
              level, and at least one document. Save any edits first.
            </p>
            <button
              type="button"
              className={primaryBtn}
              disabled={
                submitting ||
                saving ||
                changed ||
                Boolean(subject.trim() || academicLevel.trim() || qualification.trim())
              }
              onClick={handleSubmitApplication}
            >
              {submitting ? "Submitting..." : "Submit application"}
            </button>
          </section>
        )}

        {error && (
          <p role="alert" className={errorBox}>
            {error}
          </p>
        )}

        {notice && (
          <p role="status" className={successBox}>
            {notice}
          </p>
        )}
      </form>
    </DashboardLayout>
  );
}