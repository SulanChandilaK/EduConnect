import { Link, useNavigate, useLocation } from "react-router";
import { useState } from "react";
import AuthLayout from "../../components/auth/AuthLayout";
import { apiFetch } from "../../services/api";
import { useAuth, homePathForRole } from "../../context/AuthContext";

const roles = [
    { value: "student", label: "Student" },
    { value: "tutor", label: "Tutor" },
    { value: "admin", label: "Admin" },
];

const focusRing =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

const inputBase =
    "h-12 w-full rounded-xl border border-slate-300 bg-white text-base transition placeholder:text-slate-400 hover:border-slate-400 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/15";

function GoogleMark() {
    return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
            <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"
            />
            <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
            />
            <path
                fill="#FBBC05"
                d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z"
            />
            <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
            />
        </svg>
    );
}

export default function LoginPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const { login } = useAuth();

    const [role, setRole] = useState(location.state?.registeredRole || "student");
    const [email, setEmail] = useState(location.state?.registeredEmail || "");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState(location.state?.successMessage || "");
    const [isSubmitting, setIsSubmitting] = useState(false);

    function clearFeedback() {
        setError("");
        setNotice("");
    }

    async function handleSubmit(event) {
        event.preventDefault();
        clearFeedback();

        if (isSubmitting) return;

        const trimmedEmail = email.trim().toLowerCase();

        if (!trimmedEmail || !password) {
            setError("Please enter both your email address and password.");
            return;
        }

        setIsSubmitting(true);

        try {
            const data = await apiFetch("/auth/login", {
                method: "POST",
                auth: false,
                body: {
                    email: trimmedEmail,
                    password,
                    role,
                },
            });

            const token = data?.token;
            const user = data?.user;
            const validRoles = ["student", "tutor", "admin"];

            if (
                typeof token !== "string" ||
                !token.trim() ||
                !user?.id ||
                !validRoles.includes(user.role)
            ) {
                throw new Error(
                    "The server returned an incomplete login response. Please try again.",
                );
            }

            login(token, user);
            navigate(homePathForRole(user.role), { replace: true });
        } catch (err) {
            setError(err.message || "Login failed. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <AuthLayout
            eyebrow="STUDENT–TUTOR MARKETPLACE"
            title="Quality education starts with trusted mentors."
            description="Find verified GCE Ordinary and Advanced Level tutors, book sessions and pay securely, all in one place."
            benefits={[
                "Verified tutor credentials",
                "Secure payments with refund support",
                "Reviews from completed sessions only",
            ]}
        >
            <h2 className="text-3xl font-bold tracking-tight">Welcome back</h2>

            <p className="mt-3 leading-6 text-slate-600">
                Log in to continue to your EduConnect account.
            </p>

            <form
                onSubmit={handleSubmit}
                onChange={clearFeedback}
                className="mt-7 space-y-6 [@media(max-height:800px)]:mt-5 [@media(max-height:800px)]:space-y-4"
            >
                <fieldset>
                    <legend className="mb-2 text-sm font-semibold">Log in as</legend>

                    <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
                        {roles.map((item) => (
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

                <div>
                    <label htmlFor="email" className="mb-2 block text-sm font-semibold">
                        Email address
                    </label>

                    <input
                        id="email"
                        name="email"
                        type="email"
                        autoComplete="username"
                        placeholder="name@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className={`${inputBase} px-4`}
                    />
                </div>

                <div>
                    <label
                        htmlFor="password"
                        className="mb-2 block text-sm font-semibold"
                    >
                        Password
                    </label>

                    <div className="relative">
                        <input
                            id="password"
                            name="password"
                            type={showPassword ? "text" : "password"}
                            autoComplete="current-password"
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            className={`${inputBase} pr-20 pl-4`}
                        />

                        <button
                            type="button"
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            aria-pressed={showPassword}
                            onClick={() => setShowPassword(!showPassword)}
                            className={`absolute inset-y-0 right-0 rounded-r-xl px-4 text-sm font-semibold text-blue-700 transition-colors hover:text-blue-900 ${focusRing}`}
                        >
                            {showPassword ? "Hide" : "Show"}
                        </button>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                    <label
                        className="flex items-center gap-2 text-slate-400"
                        title="Persistent sessions are not implemented yet"
                    >
                        <input
                            type="checkbox"
                            disabled
                            className="h-4 w-4 rounded border-slate-300"
                        />
                        Remember me for 30 days
                    </label>

                    <button
                        type="button"
                        disabled
                        title="Password recovery is not implemented yet"
                        className="font-semibold text-blue-700 disabled:opacity-50"
                    >
                        Forgot password?
                    </button>
                </div>

                {error && (
                    <p
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-800"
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
                    className={`h-12 w-full rounded-xl bg-blue-600 px-4 font-semibold text-white shadow-sm shadow-blue-600/25 transition hover:bg-blue-700 hover:shadow-md active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transform-none ${focusRing}`}
                >
                    {isSubmitting ? "Logging in..." : "Log in"}
                </button>

                <div className="flex items-center gap-3" aria-hidden="true">
                    <span className="h-px flex-1 bg-slate-200" />
                    <span className="text-sm text-slate-500">or</span>
                    <span className="h-px flex-1 bg-slate-200" />
                </div>

                <button
                    type="button"
                    disabled
                    title="Google sign-in is not implemented yet"
                    className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-slate-300 font-semibold text-slate-400 disabled:cursor-not-allowed"
                >
                    <GoogleMark />
                    Continue with Google
                </button>

                <p className="text-center text-sm text-slate-600">
                    New to EduConnect?{" "}
                    <Link
                        to="/register"
                        className={`rounded font-semibold text-blue-700 hover:underline ${focusRing}`}
                    >
                        Create an account
                    </Link>
                </p>
            </form>
        </AuthLayout>
    );
}
