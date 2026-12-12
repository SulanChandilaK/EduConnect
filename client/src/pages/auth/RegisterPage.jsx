import { useState } from "react";
import { Link, useNavigate } from "react-router";
import AuthLayout from "../../components/auth/AuthLayout";
import { Spinner } from "../../components/ui/Skeleton";
import { API_BASE_URL } from "../../config/api";
import { todayISO } from "../../utils/format";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

const inputClass =
  "h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base transition placeholder:text-slate-400 hover:border-slate-400 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/15 aria-[invalid=true]:border-red-500 aria-[invalid=true]:focus:ring-red-500/15";

const labelClass = "mb-2 block text-sm font-semibold";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^\+?[0-9\s\-()]{9,20}$/;

function isValidMobile(value) {
  const digits = value.replace(/\D/g, "");
  return phoneRegex.test(value) && digits.length >= 9 && digits.length <= 15;
}

// Age in whole years from a YYYY-MM-DD date of birth (null if not a valid date)
function calculateAge(dobISO) {
  if (!dobISO) return null;
  const dob = new Date(`${dobISO}T00:00:00`);
  if (Number.isNaN(dob.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age;
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const [role, setRole] = useState("student");
  const [level, setLevel] = useState("GCE A/L");
  const [dob, setDob] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const age = role === "student" ? calculateAge(dob) : null;
  const isMinor = age !== null && age >= 0 && age < 18;

  function clearFeedback() {
    setError("");
    setNotice("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    clearFeedback();

    const form = event.currentTarget;
    const data = new FormData(form);

    const fullName = String(data.get("fullName") ?? "").trim();
    const mobile = String(data.get("mobile") ?? "").trim();
    const email = String(data.get("email") ?? "").trim().toLowerCase();
    const password = String(data.get("password") ?? "");
    const confirmPassword = String(data.get("confirmPassword") ?? "");

    if (!fullName || !mobile || !email) {
      setError("Please fill in all required fields.");
      return;
    }

    if (!emailRegex.test(email)) {
      setError("Please enter a valid email address.");
      form.elements.namedItem("email")?.focus();
      return;
    }

    if (!isValidMobile(mobile)) {
      setError("Please enter a valid mobile number (e.g., +94 77 123 4567 or 0771234567).");
      form.elements.namedItem("mobile")?.focus();
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      form.elements.namedItem("password")?.focus();
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      form.elements.namedItem("confirmPassword")?.focus();
      return;
    }

    // Student-only checks: date of birth and guardian details for under-18s
    let guardian;
    if (role === "student") {
      if (!dob) {
        setError("Please enter your date of birth.");
        form.elements.namedItem("dateOfBirth")?.focus();
        return;
      }

      if (age === null || age < 0 || age > 100) {
        setError("Please enter a valid date of birth.");
        form.elements.namedItem("dateOfBirth")?.focus();
        return;
      }

      if (isMinor) {
        const guardianName = String(data.get("guardianName") ?? "").trim();
        const guardianRelationship = String(data.get("guardianRelationship") ?? "Parent");
        const guardianMobile = String(data.get("guardianMobile") ?? "").trim();
        const guardianEmail = String(data.get("guardianEmail") ?? "").trim().toLowerCase();
        const consentGiven = data.get("guardianConsent") === "on";

        if (!guardianName || !guardianMobile) {
          setError("Students under 18 must provide a parent or guardian's name and mobile number.");
          form.elements.namedItem("guardianName")?.focus();
          return;
        }

        if (!isValidMobile(guardianMobile)) {
          setError("Please enter a valid mobile number for your parent or guardian.");
          form.elements.namedItem("guardianMobile")?.focus();
          return;
        }

        if (guardianEmail && !emailRegex.test(guardianEmail)) {
          setError("Please enter a valid email address for your parent or guardian.");
          form.elements.namedItem("guardianEmail")?.focus();
          return;
        }

        if (!consentGiven) {
          setError("A parent or guardian must consent before a student under 18 can register.");
          form.elements.namedItem("guardianConsent")?.focus();
          return;
        }

        guardian = {
          fullName: guardianName,
          relationship: guardianRelationship,
          mobile: guardianMobile,
          email: guardianEmail || undefined,
          consentGiven,
        };
      }
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName,
          mobile,
          email,
          password,
          role,
          academicLevel: role === "student" ? level : undefined,
          dateOfBirth: role === "student" ? dob : undefined,
          guardian,
        }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        setError(
          result?.message || "Registration failed. Please check your details and try again.",
        );
        return;
      }

      setNotice("Account created successfully. Redirecting to login...");
      form.reset();
      setDob("");
      setShowPasswords(false);

      setTimeout(() => {
        navigate("/login");
      }, 1800);
    } catch {
      setError(
        "Unable to connect to the backend server. Please verify the server is running on port 5000.",
      );
    } finally {
      setIsSubmitting(false);
    }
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
      imageSrc="/images/auth-register.jpg"
      imageAlt="Sri Lankan GCE Advanced Level students studying together in a bright library"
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

                <span className="block rounded-lg px-3 py-2.5 text-center text-sm font-semibold text-slate-600 transition-colors hover:text-slate-900 peer-checked:bg-blue-600 peer-checked:text-white peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600">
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
              className={`rounded px-1 py-1 text-xs font-semibold text-blue-600 transition-colors hover:text-blue-700 ${focusRing}`}
            >
              {showPasswords ? "Hide passwords" : "Show passwords"}
            </button>
          </div>
        </div>

        {role === "student" ? (
          <>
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

            <div>
              <label htmlFor="dateOfBirth" className={labelClass}>
                Date of birth
              </label>

              <input
                id="dateOfBirth"
                name="dateOfBirth"
                type="date"
                max={todayISO()}
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                required
                aria-describedby="dobHint"
                className={inputClass}
              />

              <p id="dobHint" className="mt-2 text-xs text-slate-500">
                Students under 18 need a parent or guardian's consent.
              </p>
            </div>

            {isMinor && (
              <fieldset className="space-y-4 rounded-2xl border border-blue-200 bg-blue-50/50 p-4">
                <legend className="px-2 text-sm font-semibold text-blue-900">
                  Parent or guardian details
                </legend>

                <p className="text-sm leading-6 text-slate-700">
                  You are under 18, so we need a parent or guardian's details
                  before creating your account. We only use these to ask for
                  consent and to contact them about your sessions.
                </p>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="guardianName" className={labelClass}>
                      Guardian's full name
                    </label>

                    <input
                      id="guardianName"
                      name="guardianName"
                      type="text"
                      autoComplete="off"
                      placeholder="Nimal Perera"
                      required
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="guardianRelationship" className={labelClass}>
                      Relationship
                    </label>

                    <select
                      id="guardianRelationship"
                      name="guardianRelationship"
                      defaultValue="Parent"
                      className={inputClass}
                    >
                      <option value="Parent">Parent</option>
                      <option value="Legal guardian">Legal guardian</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="guardianMobile" className={labelClass}>
                      Guardian's mobile number
                    </label>

                    <input
                      id="guardianMobile"
                      name="guardianMobile"
                      type="tel"
                      autoComplete="off"
                      placeholder="+94 77 123 4567"
                      required
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="guardianEmail" className={labelClass}>
                      Guardian's email (optional)
                    </label>

                    <input
                      id="guardianEmail"
                      name="guardianEmail"
                      type="email"
                      autoComplete="off"
                      placeholder="name@example.com"
                      className={inputClass}
                    />
                  </div>
                </div>

                <label className="flex items-start gap-2 text-sm leading-6">
                  <input
                    name="guardianConsent"
                    type="checkbox"
                    required
                    className="mt-1 h-4 w-4 shrink-0 accent-blue-600"
                  />

                  <span>
                    My parent or guardian has agreed to me creating an
                    EduConnect account and booking tutoring sessions.
                  </span>
                </label>
              </fieldset>
            )}
          </>
        ) : (
          <p className="rounded-xl bg-slate-50 p-3 text-sm leading-6 text-slate-600">
            Tutors must complete their teaching profile and submit
            qualifications for administrator review before their profiles
            become public.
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

        {notice && (
          <p
            role="status"
            className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm leading-6 text-green-900"
          >
            {notice}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className={`flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 font-semibold text-white shadow-sm shadow-blue-600/25 transition hover:bg-blue-700 hover:shadow-md active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transform-none ${focusRing}`}
        >
          {isSubmitting && <Spinner />}
          {isSubmitting ? "Creating account..." : "Create account"}
        </button>

        <p className="text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link
            to="/login"
            className={`rounded font-semibold text-blue-600 hover:text-blue-700 hover:underline ${focusRing}`}
          >
            Log in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}