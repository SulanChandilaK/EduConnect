import { useState } from "react";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import { apiFetch } from "../../services/api";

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

function ProfileField({ label, value, capitalize = false }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm font-medium text-slate-500">{label}</dt>
      <dd
        className={`mt-1 break-words font-semibold text-slate-900 ${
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

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [draft, setDraft] = useState({
    fullName: "",
    mobile: "",
    academicLevel: "",
  });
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

  function startEditing() {
    setDraft({
      fullName: user.fullName || "",
      mobile: user.mobile || "",
      academicLevel: user.academicLevel || "",
    });
    setError("");
    setNotice("");
    setIsEditing(true);
  }

  function cancelEditing() {
    setError("");
    setNotice("");
    setIsEditing(false);
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setDraft((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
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
          "The update response was incomplete. Refresh to check your saved details.",
        );
      }

      updateUser(data.user);
      setIsEditing(false);
      setNotice("Your profile has been updated successfully.");
    } catch (err) {
      setError(
        err.message ||
          "Unable to confirm the update. Check your connection and try again.",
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
        className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div className="flex min-w-0 items-center gap-4">
            <div
              aria-hidden="true"
              className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-blue-100 text-xl font-bold text-blue-700"
            >
              {initials}
            </div>

            <div className="min-w-0">
              <h2
                id="student-profile-heading"
                className="break-words text-xl font-bold"
              >
                {user.fullName || "Student"}
              </h2>
              <p className="mt-1 text-sm text-slate-500">Student account</p>
            </div>
          </div>

          {!isEditing && (
            <button
              type="button"
              onClick={startEditing}
              className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Edit profile
            </button>
          )}
        </div>

        {notice && (
          <p
            role="status"
            className="mt-5 rounded-xl bg-green-50 p-4 text-sm text-green-800"
          >
            {notice}
          </p>
        )}

        {error && (
          <p
            id="profile-error"
            role="alert"
            className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-800"
          >
            {error}
          </p>
        )}

        {isEditing ? (
          <form
            onSubmit={handleSave}
            aria-busy={isSaving}
            aria-describedby={error ? "profile-error" : undefined}
            className="mt-6"
          >
            <fieldset disabled={isSaving} className="space-y-5">
              <legend className="sr-only">Edit student details</legend>

              {editableFields.map((field, index) => (
                <div key={field.name}>
                  <label
                    htmlFor={`profile-${field.name}`}
                    className="mb-2 block text-sm font-semibold"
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
                    className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:bg-slate-100"
                  />
                </div>
              ))}

              <p className="text-sm text-slate-500">
                Email, account role, and account status cannot be changed here.
                Existing profile values cannot be cleared to an empty value.
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="submit"
                  className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSaving ? "Saving..." : "Save changes"}
                </button>

                <button
                  type="button"
                  onClick={cancelEditing}
                  className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  Cancel
                </button>
              </div>
            </fieldset>
          </form>
        ) : (
          <dl className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2">
            <ProfileField label="Full name" value={user.fullName} />
            <ProfileField label="Email address" value={user.email} />
            <ProfileField label="Mobile number" value={user.mobile} />
            <ProfileField label="Academic level" value={user.academicLevel} />
            <ProfileField label="Account role" value={user.role} capitalize />
            <ProfileField label="Account status" value={user.status} capitalize />
          </dl>
        )}
      </section>
    </DashboardLayout>
  );
}