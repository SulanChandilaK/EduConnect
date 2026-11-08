import { useState } from "react";
import { Link } from "react-router";
import AuthLayout from "../../components/auth/AuthLayout";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

const inputClass =
  "h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base transition placeholder:text-slate-400 hover:border-slate-400 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/15 aria-[invalid=true]:border-red-500 aria-[invalid=true]:focus:ring-red-500/15";

const labelClass = "mb-2 block text-sm font-semibold";

export default function RegisterPage() {
  const [role, setRole] = useState("student");
  const [level, setLevel] = useState("GCE A/L");
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function clearFeedback() {
    setError("");
    setNotice("");
  }

  function handleSubmit(event) {
    event.preventDefault();
    clearFeedback();

    const form = event.currentTarget;
    const data = new FormData(form);

    const fullName = String(data.get("fullName") ?? "").trim();
    const mobile = String(data.get("mobile") ?? "").trim();
    const password = String(data.get("password") ?? "");
    const confirmPassword = String(data.get("confirmPassword") ?? "");

    if (!fullName || !mobile) {
      setError("Enter your full name and mobile number.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      form.elements.namedItem("confirmPassword")?.focus();
      return;
    }

    setNotice(
      `Your ${role} registration form passed the current frontend checks. ` +
        "The backend is not connected, so no account has been created.",
    );

    form.elements.namedItem("password").value = "";
    form.elements.namedItem("confirmPassword").value = "";
    setShowPasswords(false);
  }

  return (
    <AuthLayout
      eyebrow="JOIN EDUCONNECT"
      title="Learn smarter. Teach better."
      description="Sign up as a student to find and book tutors, or as a tutor to reach new students and manage your teaching."
      benefits={[
        "Free to sign up",
        "Tutor profiles are reviewed before publication",
        "Guardian consent supported where required",
      ]}
    >
      <h2 className="text-3xl font-bold tracking-tight">
        Create your account
      </h2>

      <p className="mt-3 leading-6 text-slate-600">
        No payment needed to sign up.
      </p>

      <form
        onSubmit={handleSubmit}
        onChange={clearFeedback}
        className="mt-7 space-y-5 [@media(max-height:800px)]:mt-5 [@media(max-height:800px)]:space-y-4"
      >
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">
            I want to join as
          </legend>

          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            {[
              { value: "student", label: "I'm a student" },
              { value: "tutor", label: "I'm a tutor" },
            ].map((item) => (
              <label key={item.value} className="cursor-pointer">
                <input
                  type="radio"
                  name="role"
                  value={item.value}
                  checked={role === item.value}
                  onChange={() => setRole(item.value)}
                  className="peer sr-only"
                />

                <span className="block rounded-lg px-3 py-2.5 text-center text-sm font-semibold text-slate-600 transition-colors hover:text-slate-900 peer-checked:bg-white peer-checked:text-slate-900 peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600">
                  {item.label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="fullName" className={labelClass}>
              Full name
            </label>

            <input
              id="fullName"
              name="fullName"
              type="text"
              autoComplete="name"
              placeholder="Kasun Perera"
              required
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="mobile" className={labelClass}>
              Mobile number
            </label>

            <input
              id="mobile"
              name="mobile"
              type="tel"
              autoComplete="tel"
              placeholder="+94 77 123 4567"
              required
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="registerEmail" className={labelClass}>
            Email address
          </label>

          <input
            id="registerEmail"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            required
            className={inputClass}
          />
        </div>

        <div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="registerPassword" className={labelClass}>
                Password
              </label>

              <input
                id="registerPassword"
                name="password"
                type={showPasswords ? "text" : "password"}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                minLength={8}
                required
                aria-describedby="passwordHint"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="confirmPassword" className={labelClass}>
                Confirm password
              </label>

              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showPasswords ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Re-enter password"
                required
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "registerError" : undefined}
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p id="passwordHint" className="text-xs text-slate-500">
              Use at least 8 characters.
            </p>

            <button
              type="button"
              aria-pressed={showPasswords}
              onClick={() => setShowPasswords(!showPasswords)}
              className={`rounded px-1 py-1 text-xs font-semibold text-blue-700 transition-colors hover:text-blue-900 ${focusRing}`}
            >
              {showPasswords ? "Hide passwords" : "Show passwords"}
            </button>
          </div>
        </div>

        {role === "student" ? (
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">
              I'm studying for
            </legend>

            <div className="flex flex-wrap gap-2">
              {["GCE O/L", "GCE A/L", "Other"].map((item) => (
                <label key={item} className="cursor-pointer">
                  <input
                    type="radio"
                    name="academicLevel"
                    value={item}
                    checked={level === item}
                    onChange={() => setLevel(item)}
                    className="peer sr-only"
                  />

                  <span className="block rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition-colors peer-checked:border-blue-600 peer-checked:bg-blue-600 peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600">
                    {item}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : (
          <p className="rounded-xl bg-slate-50 p-3 text-sm leading-6 text-slate-600">
            Tutors must complete their teaching profile and submit
            qualifications for administrator review before their profiles
            become public. That onboarding step is not implemented yet.
          </p>
        )}

        <div>
          <label className="flex items-start gap-2 text-sm leading-6">
            <input
              name="termsAccepted"
              type="checkbox"
              required
              className="mt-1 h-4 w-4 shrink-0 accent-blue-600"
            />

            <span>
              I agree to the Terms of Service and Privacy Policy.
            </span>
          </label>

          <p className="mt-2 text-xs leading-5 text-slate-500">
            Guardian consent may be required for minors. The consent
            process and policy links are not connected in this preview.
          </p>
        </div>

        {error && (
          <p
            id="registerError"
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          className={`h-12 w-full rounded-xl bg-blue-600 px-4 font-semibold text-white shadow-sm shadow-blue-600/25 transition hover:bg-blue-700 hover:shadow-md active:translate-y-px motion-reduce:transform-none ${focusRing}`}
        >
          Create account
        </button>

        {notice && (
          <p
            role="status"
            className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm leading-6 text-blue-900"
          >
            {notice}
          </p>
        )}

        <p className="text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link
            to="/login"
            className={`rounded font-semibold text-blue-700 hover:underline ${focusRing}`}
          >
            Log in
          </Link>
        </p>

        <p className="text-center text-xs leading-5 text-slate-500">
          Development preview only. No registration data is sent to a
          server or saved by this application.
        </p>
      </form>
    </AuthLayout>
  );
}