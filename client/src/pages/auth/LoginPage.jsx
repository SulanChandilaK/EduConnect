
import { Link, useNavigate } from "react-router";
import { useState } from "react";
import AuthLayout from "../../components/auth/AuthLayout";

const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

const roles = [
    { value: "student", label: "Student" },
    { value: "tutor", label: "Tutor" },
    { value: "admin", label: "Admin" },
];

export default function LoginPage() {
    const navigate = useNavigate();
    const [role, setRole] = useState("student");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();

        setError("");
        setNotice("");

        const form = event.currentTarget;
        const data = new FormData(form);

        const email = String(data.get("email") ?? "").trim();
        const password = String(data.get("password") ?? "");

        if (!email || !password) {
            setError("Please enter your email address and password.");
            return;
        }

        try {
            setIsSubmitting(true);

            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    email,
                    password,
                    role,
                }),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message ||
                    result.error ||
                    "Login failed. Please check your credentials."
                );
            }

            const token = result.data?.token;

if (!token) {
    throw new Error("The server did not return an authentication token.");
}

// Store the JWT token for authenticated API requests.
localStorage.setItem("educonnect_token", token);

if (role === "student") {
    navigate("/student/dashboard");
} else {
    setNotice(
        `Login successful! You are authenticated as a ${role}.`
    );
}

        } catch (err) {
            setError(
                err.message || "Unable to connect to the server. Please try again."
            );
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
            <h2 className="text-3xl font-bold tracking-tight">
                Welcome back
            </h2>

            <p className="mt-3 leading-6 text-slate-600">
                Log in to continue to your EduConnect account.
            </p>

            <form
                onSubmit={handleSubmit}
                onChange={() => {
                    setError("");
                    setNotice("");
                }}
                className="mt-7 space-y-6"
            >
                <fieldset>
                    <legend className="mb-2 text-sm font-semibold">
                        Log in as
                    </legend>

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

                                <span className="block rounded-lg px-3 py-2.5 text-center text-sm font-semibold text-slate-600 peer-checked:bg-white peer-checked:text-slate-900 peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600">
                                    {item.label}
                                </span>
                            </label>
                        ))}
                    </div>
                </fieldset>

                <div>
                    <label
                        htmlFor="email"
                        className="mb-2 block text-sm font-semibold"
                    >
                        Email address
                    </label>

                    <input
                        id="email"
                        name="email"
                        type="email"
                        autoComplete="username"
                        placeholder="name@example.com"
                        required
                        className="h-12 w-full rounded-xl border border-slate-300 px-4 text-base placeholder:text-slate-400"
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
                            required
                            className="h-12 w-full rounded-xl border border-slate-300 pr-20 pl-4 text-base placeholder:text-slate-400"
                        />

                        <button
                            type="button"
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            aria-pressed={showPassword}
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute inset-y-0 right-0 rounded-r-xl px-4 text-sm font-semibold text-blue-700"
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
                        className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
                    >
                        {error}
                    </p>
                )}

                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="h-12 w-full rounded-xl bg-blue-600 px-4 font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {isSubmitting ? "Logging in..." : "Log in"}
                </button>

                {notice && (
                    <p
                        role="status"
                        className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm leading-6 text-green-900"
                    >
                        {notice}
                    </p>
                )}

                <div className="flex items-center gap-3" aria-hidden="true">
                    <span className="h-px flex-1 bg-slate-200" />
                    <span className="text-sm text-slate-500">or</span>
                    <span className="h-px flex-1 bg-slate-200" />
                </div>

                <button
                    type="button"
                    disabled
                    title="Google sign-in is not implemented"
                    className="h-12 w-full rounded-xl border border-slate-300 font-semibold disabled:opacity-50"
                >
                    Continue with Google
                </button>

                <p className="text-center text-sm text-slate-600">
                    New to EduConnect?{" "}
                    <Link
                        to="/register"
                        className="font-semibold text-blue-700 hover:underline"
                    >
                        Create an account
                    </Link>
                </p>

                <p className="text-center text-xs leading-5 text-slate-500">
                    Authentication is connected to the EduConnect backend.
                    Password recovery and Google sign-in are not implemented yet.
                </p>
            </form>
        </AuthLayout>
    );
}
