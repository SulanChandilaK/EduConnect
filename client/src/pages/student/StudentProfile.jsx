import { useRef, useState } from "react";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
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
} from "../../components/ui/styles";
import { useAuth } from "../../context/AuthContext";
import { apiFetch } from "../../services/api";

const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const editableFields = [
  {
    name: "fullName",
    label: "Full name",
    type: "text",
    maxLength: 150,
    autoComplete: "name",
  },
  {
    name: "mobile",
    label: "Mobile number",
    type: "tel",
    maxLength: 20,
    autoComplete: "tel",
  },
  {
    name: "academicLevel",
    label: "Academic level",
    type: "text",
    maxLength: 50,
    autoComplete: "off",
  },
];

const ICONS = {
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6" />
    </>
  ),
  mail: (
    <>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-10 6L2 7" />
    </>
  ),
  phone: (
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
  ),
  book: (
    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
  ),
  shield: (
    <>
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  camera: (
    <>
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
      <circle cx="12" cy="13" r="3" />
    </>
  ),
  edit: (
    <>
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </>
  ),
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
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

function ProfileField({ icon, label, value, capitalize = false }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 transition hover:border-blue-200/80 hover:bg-blue-50/20 motion-reduce:transition-none">
      <dt className="flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
        <span className="text-blue-600">
          <Icon name={icon} className="h-3.5 w-3.5" />
        </span>
        {label}
      </dt>
      <dd
        className={`mt-1.5 break-words text-sm font-bold text-slate-900 sm:text-base ${
          capitalize ? "capitalize" : ""
        }`}
      >
        {value === null || value === undefined || value === ""
          ? "Not provided"
          : value}
      </dd>
    </div>
  );
}

export default function StudentProfile() {
  const { user, updateUser } = useAuth();
  const fileInputRef = useRef(null);

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [draft, setDraft] = useState({
    fullName: "",
    mobile: "",
    academicLevel: "",
    photo: "",
  });
  const [imgError, setImgError] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  if (!user) return null;

  const initials =
    user.fullName
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "S";

  const activePhoto = isEditing ? draft.photo : user.photo || "";

  function startEditing() {
    setDraft({
      fullName: user.fullName || "",
      mobile: user.mobile || "",
      academicLevel: user.academicLevel || "",
      photo: user.photo || "",
    });
    setImgError(false);
    setError("");
    setNotice("");
    setIsEditing(true);
  }

  function cancelEditing() {
    setImgError(false);
    setError("");
    setNotice("");
    setIsEditing(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setDraft((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  }

  function handleImageSelect(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Please select a JPG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setError("Profile image must be 2 MB or smaller.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setImgError(false);
      setError("");
      setDraft((previous) => ({
        ...previous,
        photo: typeof reader.result === "string" ? reader.result : "",
      }));
    };
    reader.onerror = () => {
      setError("Could not read the selected image file. Please try again.");
    };
    reader.readAsDataURL(file);
  }

  function handleRemoveImage() {
    setDraft((previous) => ({
      ...previous,
      photo: "",
    }));
    setImgError(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleSave(event) {
    event.preventDefault();

    if (isSaving) return;

    setError("");
    setNotice("");

    const changes = {};

    for (const { name } of editableFields) {
      const nextValue = draft[name].trim();
      const currentValue = user[name] || "";

      if (nextValue !== currentValue) {
        changes[name] = nextValue;
      }
    }

    if (draft.photo !== (user.photo || "")) {
      changes.photo = draft.photo;
    }

    if (Object.keys(changes).length === 0) {
      setIsEditing(false);
      setNotice("No changes to save.");
      return;
    }

    if (
      Object.hasOwn(changes, "fullName") &&
      (!changes.fullName || changes.fullName.length > 150)
    ) {
      setError("Full name must contain between 1 and 150 characters.");
      return;
    }

    if (Object.hasOwn(changes, "mobile")) {
      const digits = changes.mobile.replace(/\D/g, "");

      if (
        !/^\+?[0-9\s()\-]{9,20}$/.test(changes.mobile) ||
        digits.length < 9 ||
        digits.length > 15
      ) {
        setError("Please provide a valid mobile number.");
        return;
      }
    }

    if (
      Object.hasOwn(changes, "academicLevel") &&
      (!changes.academicLevel || changes.academicLevel.length > 50)
    ) {
      setError("Academic level must contain between 1 and 50 characters.");
      return;
    }

    setIsSaving(true);

    try {
      const data = await apiFetch("/users/me", {
        method: "PATCH",
        body: changes,
      });

      if (!data?.user) {
        throw new Error(
          "The update response was incomplete. Refresh to check your saved details."
        );
      }

      updateUser(data.user);
      setIsEditing(false);
      setNotice("Your profile has been updated successfully.");
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err) {
      setError(
        err.message ||
          "Unable to confirm the update. Check your connection and try again."
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <DashboardLayout
      title="My profile"
      subtitle="Your student account and academic details."
    >
      <section
        aria-labelledby="student-profile-heading"
        className="w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs"
      >
        {/* Royal-Blue Gradient Profile Header */}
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
              {/* Avatar with Upload Overlay when Editing */}
              <div className="relative shrink-0">
                <div className="grid h-20 w-20 place-items-center overflow-hidden rounded-2xl bg-white/15 text-2xl font-extrabold text-white ring-2 ring-white/30 backdrop-blur-xs">
                  {activePhoto && !imgError ? (
                    <img
                      src={activePhoto}
                      alt={user.fullName || "Student profile photo"}
                      onError={() => setImgError(true)}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <span aria-hidden="true">{initials}</span>
                  )}
                </div>

                {isEditing && (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Upload profile photo"
                    className={`absolute -bottom-1.5 -right-1.5 grid h-8 w-8 place-items-center rounded-xl bg-white text-blue-700 shadow-md ring-1 ring-blue-200 transition hover:bg-blue-50 disabled:opacity-60 ${focusRing}`}
                  >
                    <Icon name="camera" className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="min-w-0">
                <h2
                  id="student-profile-heading"
                  className="break-words text-xl font-extrabold tracking-tight sm:text-2xl"
                >
                  {user.fullName || "Student"}
                </h2>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-blue-100/90">
                  <Icon name="shield" className="h-3.5 w-3.5" />
                  Student account
                </p>
              </div>
            </div>

            {!isEditing && (
              <button
                type="button"
                onClick={startEditing}
                className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-blue-700 shadow-sm transition hover:bg-blue-50 hover:shadow-md motion-reduce:transition-none ${focusRing}`}
              >
                <Icon name="edit" className="h-4 w-4" />
                Edit profile
              </button>
            )}
          </div>
        </div>

        <div className="p-6 sm:p-8">
          {notice && (
            <div
              role="status"
              className={`${successBox} mb-5 flex items-start justify-between gap-3`}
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

          {error && (
            <div
              id="profile-error"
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

          {isEditing ? (
            <form
              onSubmit={handleSave}
              aria-busy={isSaving}
              aria-describedby={error ? "profile-error" : undefined}
            >
              <fieldset disabled={isSaving} className="space-y-5">
                <legend className="sr-only">Edit student details</legend>

                {/* Profile Photo Upload Control */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-dashed border-blue-200 bg-blue-50/40 p-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
                      Profile photo
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      JPG, PNG, or WebP. Maximum size 2 MB.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageSelect}
                      className="sr-only"
                      id="profile-photo-input"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className={`${secondaryBtn} h-9 px-3.5 text-xs`}
                    >
                      <Icon name="camera" className="h-3.5 w-3.5" />
                      {draft.photo ? "Change photo" : "Upload photo"}
                    </button>

                    {draft.photo && (
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        className={`inline-flex h-9 items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 transition hover:bg-red-50 ${focusRing}`}
                      >
                        <Icon name="trash" className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                {editableFields.map((field, index) => (
                  <div key={field.name}>
                    <label
                      htmlFor={`profile-${field.name}`}
                      className={labelClass}
                    >
                      {field.label}
                    </label>

                    <input
                      id={`profile-${field.name}`}
                      name={field.name}
                      type={field.type}
                      value={draft[field.name]}
                      onChange={handleChange}
                      maxLength={field.maxLength}
                      autoComplete={field.autoComplete}
                      autoFocus={index === 0}
                      className={`${inputClass} disabled:bg-slate-100`}
                    />
                  </div>
                ))}

                <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs leading-5 text-slate-600 ring-1 ring-slate-200/70">
                  Email, account role, and account status cannot be changed
                  here. Existing profile values cannot be cleared to an empty
                  value.
                </p>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button type="submit" className={primaryBtn}>
                    {isSaving && <Spinner />}
                    {isSaving ? "Saving..." : "Save changes"}
                  </button>

                  <button
                    type="button"
                    onClick={cancelEditing}
                    className={secondaryBtn}
                  >
                    Cancel
                  </button>
                </div>
              </fieldset>
            </form>
          ) : (
            <dl className="grid gap-4 sm:grid-cols-2">
              <ProfileField
                icon="user"
                label="Full name"
                value={user.fullName}
              />
              <ProfileField
                icon="mail"
                label="Email address"
                value={user.email}
              />
              <ProfileField
                icon="phone"
                label="Mobile number"
                value={user.mobile}
              />
              <ProfileField
                icon="book"
                label="Academic level"
                value={user.academicLevel}
              />
              <ProfileField
                icon="shield"
                label="Account role"
                value={user.role}
                capitalize
              />
              <ProfileField
                icon="checkCircle"
                label="Account status"
                value={user.status}
                capitalize
              />
            </dl>
          )}
        </div>
      </section>
    </DashboardLayout>
  );
}