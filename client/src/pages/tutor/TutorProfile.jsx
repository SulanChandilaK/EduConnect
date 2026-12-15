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

  getTutorProfile,

  saveTutorProfile,

  submitTutorApplication,

} from "../../services/tutorProfileService";



export default function TutorProfile() {

  const { user } = useAuth();

  const [profile, setProfile] = useState(null);

  const [headline, setHeadline] = useState("");

  const [bio, setBio] = useState("");

  const [hourlyRate, setHourlyRate] = useState("");

  const [offerings, setOfferings] = useState([]);

  const [selectedSubject, setSelectedSubject] = useState(SUBJECTS[0]);

  const [selectedLevel, setSelectedLevel] = useState(LEVELS[0]);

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



  function addOffering() {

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

        <p role="alert" className={`${errorBox} mb-6`}>

          {error}

        </p>

      )}

      {notice && (

        <p role="status" className={`${successBox} mb-6`}>

          {notice}

        </p>

      )}



      {showRejectionNotice && (

        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">

          <p className="font-bold">Administrator feedback:</p>

          <p className="mt-1 whitespace-pre-wrap">{rejectionReason}</p>

        </div>

      )}



      <div className="space-y-6">

        <form onSubmit={handleSave} className={`${cardClass} space-y-5`}>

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

              className={inputClass}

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

              className={textareaClass}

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

              className={inputClass}

            />

          </div>



          {/* Subject & Academic Level Offerings */}

          <div>

            <span className={labelClass}>Subjects &amp; exam levels you teach</span>

            {!isPending && (

              <div className="mt-2 flex flex-wrap items-center gap-2.5">

                <select

                  aria-label="Subject"

                  value={selectedSubject}

                  onChange={(e) => setSelectedSubject(e.target.value)}

                  className={`${inputClass} w-auto min-w-44`}

                >

                  {SUBJECTS.map((s) => (

                    <option key={s} value={s}>

                      {s}

                    </option>

                  ))}

                </select>



                <select

                  aria-label="Academic level"

                  value={selectedLevel}

                  onChange={(e) => setSelectedLevel(e.target.value)}

                  className={`${inputClass} w-auto min-w-36`}

                >

                  {LEVELS.map((l) => (

                    <option key={l} value={l}>

                      {l}

                    </option>

                  ))}

                </select>



                <button

                  type="button"

                  onClick={addOffering}

                  className={secondaryBtn}

                >

                  + Add subject

                </button>

              </div>

            )}



            {offerings.length === 0 ? (

              <p className="mt-2.5 text-xs text-slate-500">

                No subject offerings added yet.

              </p>

            ) : (

              <div className="mt-3 flex flex-wrap gap-2">

                {offerings.map((o, idx) => (

                  <span

                    key={`${o.subject}-${o.academicLevel}`}

                    className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-800 ring-1 ring-blue-200"

                  >

                    <span>

                      {o.subject} · {o.academicLevel}

                    </span>

                    {!isPending && (

                      <button

                        type="button"

                        onClick={() => removeOffering(idx)}

                        aria-label={`Remove ${o.subject} ${o.academicLevel}`}

                        className="text-blue-600 hover:text-red-600"

                      >

                        ×

                      </button>

                    )}

                  </span>

                ))}

              </div>

            )}

          </div>



          <div>

            <label htmlFor="qualifications" className={labelClass}>

              Qualifications (one per line)

            </label>

            <textarea

              id="qualifications"

              rows={3}

              disabled={isPending}

              value={qualificationsText}

              onChange={(e) => setQualificationsText(e.target.value)}

              placeholder={

                "B.Sc. (Hons) in Engineering, University of Moratuwa\nGCE A/L Physical Science — 3 A passes"

              }

              className={textareaClass}

            />

          </div>



          {!isPending && (

            <div className="flex flex-wrap items-center gap-3 pt-2">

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

        </form>



        <TutorDocuments disabled={isPending} />

      </div>

    </DashboardLayout>

  );

}