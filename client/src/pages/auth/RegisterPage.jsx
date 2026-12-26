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

const labelClass = "mb-2 block text-sm font-semibold text-slate-800";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^\+?[0-9\s\-()]{9,20}$/;

const ICONS = {
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6" />
    </>
  ),
  book: (
    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
  ),
  check: <path d="M20 6 9 17l-5-5" />,
  x: <path d="M18 6 6 18M6 6l12 12" />,
  shield: (
    <>
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  eyeOff: (
    <>
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
      <line x1="2" y1="2" x2="22" y2="22" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4M12 8h.01" />
    </>
  ),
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

function getPasswordStrength(password) {
  if (!password) return { score: 0, label: "", color: "bg-slate-200" };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { score: 1, label: "Weak", color: "bg-rose-500" };
  if (score === 2) return { score: 2, label: "Fair", color: "bg-amber-500" };
  if (score === 3) return { score: 3, label: "Good", color: "bg-blue-500" };
  return { score: 4, label: "Strong", color: "bg-emerald-500" };
}

function TermsModal({ open, onClose, onAccept }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="terms-modal-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-200/70">
              <Icon name="shield" className="h-5 w-5" />
            </span>
            <div>
              <h3
                id="terms-modal-title"
                className="text-lg font-bold text-slate-900"
              >
                Terms of Service &amp; Privacy Policy
              </h3>
              <p className="text-xs text-slate-500">
                EduConnect Sri Lanka Platform Policy
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close terms modal"
            className={`grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 ${focusRing}`}
          >
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1 text-sm leading-6 text-slate-600">
          <p>
            <strong className="text-slate-900">1. Account Responsibility:</strong>{" "}
            You agree to provide accurate personal and academic details when
            registering on EduConnect and to keep your login credentials secure.
          </p>
          <p>
            <strong className="text-slate-900">2. Booking &amp; Conduct:</strong>{" "}
            Both students and tutors must maintain respectful communication,
            honor confirmed tutoring slots, and submit honest reviews after
            completed sessions.
          </p>
          <p>
            <strong className="text-slate-900">3. Tutor Verification:</strong>{" "}
            Tutors agree to submit genuine qualification documents for
            administrator verification before their profile is listed publicly.
          </p>
          <p>
            <strong className="text-slate-900">4. Guardian Consent &amp; Privacy:</strong>{" "}
            For students under 18, parent or guardian details are collected
            solely to obtain consent and communicate about booked sessions.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className={`rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 ${focusRing}`}
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onAccept();
              onClose();
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-blue-600/25 transition hover:bg-blue-700 ${focusRing}`}
          >
            <Icon name="check" className="h-4 w-4" />
            I agree &amp; continue
          </button>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const [role, setRole] = useState("student");
  const [level, setLevel] = useState("GCE A/L");
  const [dob, setDob] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsModalOpen, setTermsModalOpen] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const age = role === "student" ? calculateAge(dob) : null;
  const isMinor = age !== null && age >= 0 && age < 18;

  const strength = getPasswordStrength(password);
  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch =
    confirmPassword.length > 0 && password !== confirmPassword;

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
      setError(
        "Please enter a valid mobile number (e.g., +94 77 123 4567 or 0771234567)."
      );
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
        const guardianRelationship = String(
          data.get("guardianRelationship") ?? "Parent"
        );
        const guardianMobile = String(data.get("guardianMobile") ?? "").trim();
        const guardianEmail = String(data.get("guardianEmail") ?? "")
          .trim()
          .toLowerCase();
        const consentGiven = data.get("guardianConsent") === "on";

        if (!guardianName || !guardianMobile) {
          setError(
            "Students under 18 must provide a parent or guardian's name and mobile number."
          );
          form.elements.namedItem("guardianName")?.focus();
          return;
        }

        if (!isValidMobile(guardianMobile)) {
          setError(
            "Please enter a valid mobile number for your parent or guardian."
          );
          form.elements.namedItem("guardianMobile")?.focus();
          return;
        }

        if (guardianEmail && !emailRegex.test(guardianEmail)) {
          setError(
            "Please enter a valid email address for your parent or guardian."
          );
          form.elements.namedItem("guardianEmail")?.focus();
          return;
        }

        if (!consentGiven) {
          setError(
            "A parent or guardian must consent before a student under 18 can register."
          );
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

    if (!termsAccepted) {
      setError("Please agree to the Terms of Service and Privacy Policy.");
      return;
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
          result?.message ||
            "Registration failed. Please check your details and try again."
        );
        return;
      }

      setNotice("Account created successfully. Redirecting to login...");
      form.reset();
      setDob("");
      setPassword("");
      setConfirmPassword("");
      setTermsAccepted(false);
      setShowPasswords(false);

      setTimeout(() => {
        navigate("/login");
      }, 1800);
    } catch {
      setError(
        "Unable to connect to the backend server. Please verify the server is running on port 5000."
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
      <TermsModal
        open={termsModalOpen}
        onClose={() => setTermsModalOpen(false)}
        onAccept={() => {
          setTermsAccepted(true);
          clearFeedback();
        }}
      />

      <h2 className="text-3xl font-bold tracking-tight text-slate-900">
        Create your account
      </h2>

      <p className="mt-2.5 leading-6 text-slate-600">
        No payment needed to sign up.
      </p>

      <form
        onSubmit={handleSubmit}
        onChange={clearFeedback}
        className="mt-6 space-y-5 [@media(max-height:800px)]:mt-5 [@media(max-height:800px)]:space-y-4"
        noValidate
      >
        {/* Role Segmented Toggle */}
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-slate-800">
            I want to join as
          </legend>

          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
            {[
              { value: "student", label: "I'm a student", icon: "user" },
              { value: "tutor", label: "I'm a tutor", icon: "book" },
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

                <span className="flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-center text-sm font-bold text-slate-600 transition-all hover:bg-white/60 hover:text-slate-900 peer-checked:bg-blue-600 peer-checked:text-white peer-checked:shadow-sm peer-checked:shadow-blue-600/25 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600">
                  <Icon name={item.icon} className="h-4 w-4" />
                  {item.label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {/* Name & Mobile */}
        <div className="grid gap-4 sm:grid-cols-2">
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

        {/* Email */}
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

        {/* Password & Live Strength */}
        <div>
          <div className="grid gap-4 sm:grid-cols-2">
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
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                aria-invalid={passwordsMismatch || Boolean(error) ? true : undefined}
                aria-describedby={error ? "registerError" : undefined}
                className={`${inputClass} ${
                  passwordsMismatch
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
                    : passwordsMatch
                      ? "border-emerald-400 focus:border-emerald-500 focus:ring-emerald-500/15"
                      : ""
                }`}
              />
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              {password.length > 0 ? (
                <>
                  <div
                    className="flex gap-1"
                    aria-label={`Password strength: ${strength.label}`}
                  >
                    {[1, 2, 3, 4].map((bar) => (
                      <span
                        key={bar}
                        className={`h-1.5 w-6 rounded-full transition-colors duration-200 ${
                          bar <= strength.score
                            ? strength.color
                            : "bg-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-semibold text-slate-600">
                    {strength.label}
                  </span>
                </>
              ) : (
                <p id="passwordHint" className="text-slate-500">
                  Use at least 8 characters.
                </p>
              )}

              {passwordsMatch && (
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                  <Icon name="check" className="h-3.5 w-3.5" />
                  Match
                </span>
              )}
              {passwordsMismatch && (
                <span className="font-semibold text-rose-600">
                  Doesn't match
                </span>
              )}
            </div>

            <button
              type="button"
              aria-pressed={showPasswords}
              onClick={() => setShowPasswords(!showPasswords)}
              className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-700 ${focusRing}`}
            >
              <Icon
                name={showPasswords ? "eyeOff" : "eye"}
                className="h-3.5 w-3.5"
              />
              {showPasswords ? "Hide passwords" : "Show passwords"}
            </button>
          </div>
        </div>

        {/* Role-Specific Fields */}
        {role === "student" ? (
          <>
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-slate-800">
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

                    <span className="block rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-all hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700 peer-checked:border-blue-600 peer-checked:bg-blue-600 peer-checked:text-white peer-checked:shadow-xs peer-checked:shadow-blue-600/25 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600">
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
              <fieldset className="space-y-4 rounded-2xl border border-blue-200 bg-blue-50/60 p-4 shadow-2xs">
                <legend className="flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-0.5 text-sm font-bold text-blue-900 ring-1 ring-blue-200/70">
                  <Icon name="shield" className="h-4 w-4 text-blue-600" />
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

                <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-6 text-slate-700">
                  <input
                    name="guardianConsent"
                    type="checkbox"
                    required
                    className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-blue-600"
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
          <div className="flex items-start gap-3 rounded-xl border border-blue-200/70 bg-blue-50/50 p-3.5 text-sm leading-6 text-slate-700">
            <Icon
              name="info"
              className="mt-0.5 h-4 w-4 shrink-0 text-blue-600"
            />
            <p>
              Tutors must complete their teaching profile and submit
              qualifications for administrator review before their profiles
              become public.
            </p>
          </div>
        )}

        {/* Terms Checkbox with Interactive Modal Trigger */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
          <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-6 text-slate-700">
            <input
              name="termsAccepted"
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => {
                setTermsAccepted(e.target.checked);
                if (e.target.checked && error.includes("Terms")) {
                  setError("");
                }
              }}
              required
              className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-blue-600"
            />

            <span>
              I agree to the{" "}
              <button
                type="button"
                onClick={() => setTermsModalOpen(true)}
                className={`font-semibold text-blue-600 underline decoration-blue-300 underline-offset-2 transition hover:text-blue-800 ${focusRing}`}
              >
                Terms of Service and Privacy Policy
              </button>
              .
            </span>
          </label>
        </div>

        {/* Dismissible Error Banner */}
        {error && (
          <div
            id="registerError"
            role="alert"
            className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800"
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

        {/* Dismissible Success Banner */}
        {notice && (
          <div
            role="status"
            className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-900"
          >
            <span className="inline-flex items-center gap-2 font-medium">
              <Icon name="check" className="h-4 w-4 shrink-0 text-emerald-600" />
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

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isSubmitting}
          className={`flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 font-semibold text-white shadow-sm shadow-blue-600/25 transition hover:bg-blue-700 hover:shadow-md active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transform-none ${focusRing}`}
        >
          {isSubmitting && <Spinner />}
          {isSubmitting
            ? "Creating account..."
            : role === "student"
              ? "Create student account"
              : "Create tutor account"}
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