import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { useAuth } from "../../context/AuthContext";

function ProfileField({ label, value, capitalize = false }) {
  const displayValue =
    value === null || value === undefined || value === ""
      ? "Not provided"
      : value;

  return (
    <div className="min-w-0">
      <dt className="text-sm font-medium text-slate-500">{label}</dt>
      <dd
        className={`mt-1 break-words text-base font-semibold text-slate-900 ${
          capitalize ? "capitalize" : ""
        }`}
      >
        {displayValue}
      </dd>
    </div>
  );
}

export default function StudentProfile() {
  const { user } = useAuth();

  if (!user) return null;

  const initials =
    user.fullName
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "S";

  return (
    <DashboardLayout
      title="My profile"
      subtitle="Your student account and academic details."
    >
      <section
        aria-labelledby="student-profile-heading"
        className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
      >
        <div className="flex items-center gap-4 border-b border-slate-200 pb-6">
          <div
            aria-hidden="true"
            className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-blue-100 text-xl font-bold text-blue-700"
          >
            {initials}
          </div>

          <div className="min-w-0">
            <h2
              id="student-profile-heading"
              className="break-words text-xl font-bold text-slate-900"
            >
              {user.fullName || "Student"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">Student account</p>
          </div>
        </div>

        <dl className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2">
          <ProfileField label="Full name" value={user.fullName} />
          <ProfileField label="Email address" value={user.email} />
          <ProfileField label="Mobile number" value={user.mobile} />
          <ProfileField label="Academic level" value={user.academicLevel} />
          <ProfileField label="Account role" value={user.role} capitalize />
          <ProfileField label="Account status" value={user.status} capitalize />
        </dl>

        <p className="mt-8 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">
          Profile viewing is available. Editing will be enabled after the
          profile-update API is integrated.
        </p>
      </section>
    </DashboardLayout>
  );
}