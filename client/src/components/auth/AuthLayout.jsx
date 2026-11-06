import { NavLink } from "react-router";

const COPYRIGHT_YEAR = new Date().getFullYear();

export default function AuthLayout({
    eyebrow,
    title,
    description,
    benefits,
    children,
}) {
    return (
        <div className="flex min-h-screen flex-col bg-white font-sans text-slate-900">
            <header className="flex min-h-20 items-center justify-between gap-5 border-b border-slate-200 px-5 py-4 sm:px-10">
                <div className="flex items-center gap-3" aria-label="EduConnect">
                    <span
                        aria-hidden="true"
                        className="grid h-9 w-9 place-items-center rounded-xl bg-blue-600 font-bold text-white"
                    >
                        E
                    </span>

                    <span className="text-xl font-bold">EduConnect</span>
                </div>

                <nav
                    aria-label="Main navigation"
                    className="hidden items-center gap-7 text-sm text-slate-600 xl:flex"
                >
                    {["Find Tutors", "How It Works", "Subjects", "Become a Tutor"].map(
                        (label) => (
                            <button
                                key={label}
                                type="button"
                                disabled
                                title="This page has not been implemented yet"
                                className="disabled:opacity-60"
                            >
                                {label}
                            </button>
                        ),
                    )}
                </nav>

                <div className="flex items-center gap-4 text-sm">
                    <NavLink
                        to="/login"
                        className={({ isActive }) =>
                            `rounded-lg px-2 py-2 ${isActive
                                ? "font-bold text-slate-900"
                                : "font-medium text-slate-600 hover:text-blue-700"
                            }`
                        }
                    >
                        Log in
                    </NavLink>

                    <NavLink
                        to="/register"
                        className={({ isActive }) =>
                            `rounded-xl px-5 py-3 font-semibold text-white ${isActive
                                ? "bg-blue-700"
                                : "bg-blue-600 hover:bg-blue-700"
                            }`
                        }
                    >
                        Register
                    </NavLink>
                </div>
            </header>

            <main className="grid flex-1 lg:grid-cols-2">
                <section className="relative isolate flex flex-col justify-between gap-12 overflow-hidden bg-linear-to-br from-blue-600 to-blue-950 px-6 py-10 text-white sm:px-12 lg:min-h-[740px] lg:px-16 lg:py-16">
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-32 -top-36 -z-10 h-96 w-96 rounded-full bg-white/8"
                    />

                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-20 -left-28 -z-10 h-72 w-72 rounded-full bg-white/8"
                    />

                    <div className="max-w-xl">
                        <p className="text-xs font-semibold tracking-widest text-blue-200">
                            {eyebrow}
                        </p>

                        <h1 className="mt-5 text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
                            {title}
                        </h1>

                        <p className="mt-5 text-base leading-7 text-blue-100/85">
                            {description}
                        </p>
                    </div>

                    <ul className="space-y-4 text-sm font-medium">
                        {benefits.map((benefit) => (
                            <li key={benefit} className="flex items-start gap-3">
                                <span
                                    aria-hidden="true"
                                    className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-blue-500/50"
                                >
                                    ✓
                                </span>
                                <span className="pt-0.5">{benefit}</span>
                            </li>
                        ))}
                    </ul>
                </section>

                <section
                    aria-label="Account access"
                    className="flex justify-center px-6 py-12 sm:px-12 lg:px-16 lg:py-16"
                >
                    <div className="w-full max-w-md">{children}</div>
                </section>
            </main>

            <footer className="flex flex-col items-center justify-between gap-4 border-t border-slate-200 px-6 py-6 text-xs text-slate-500 sm:flex-row sm:px-10">
                <p>© {COPYRIGHT_YEAR} EduConnect. All rights reserved.</p>

                <div className="flex flex-wrap justify-center gap-5">
                    <span>Terms of Service</span>
                    <span>Privacy Policy</span>
                    <span>Contact</span>
                </div>
            </footer>
        </div>
    );
}