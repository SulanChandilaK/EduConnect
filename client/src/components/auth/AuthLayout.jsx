import { Link, NavLink, useLocation, useNavigate } from "react-router";

const COPYRIGHT_YEAR = new Date().getFullYear();

const focusRing =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

export default function AuthLayout({
    eyebrow,
    title,
    description,
    benefits,
    children,
}) {
    const location = useLocation();
    const navigate = useNavigate();

    // Smoothly scroll to landing page anchor sections, or redirect to home if on auth pages
    function handleNavClick(hash) {
        if (location.pathname !== "/") {
            navigate("/" + hash);
        } else {
            const element = document.querySelector(hash);
            if (element) {
                element.scrollIntoView({ behavior: "smooth" });
            }
        }
    }

    return (
        <div className="flex min-h-screen flex-col bg-white font-sans text-slate-900">
            <header className="sticky top-0 z-30 flex min-h-20 items-center justify-between gap-5 border-b border-slate-200 bg-white/95 px-5 py-4 backdrop-blur sm:px-10">
                <Link
                    to="/"
                    aria-label="EduConnect home"
                    className={`rounded-lg ${focusRing}`}
                >
                    <img
                        src="/educonnect-horizontal-color.svg"
                        alt="EduConnect"
                        className="h-12 w-auto"
                    />
                </Link>

                <nav
                    aria-label="Main navigation"
                    className="hidden items-center gap-7 text-sm font-semibold text-slate-600 xl:flex"
                >
                    {[
                        ['#find-tutors', 'Find Tutors'],
                        ['#how-it-works', 'How It Works'],
                        ['#subjects', 'Subjects'],
                        ['#become-tutor', 'Become a Tutor'],
                    ].map(([hash, label]) => (
                        <button
                            key={label}
                            type="button"
                            onClick={() => handleNavClick(hash)}
                            className={`rounded-lg px-2 py-1 transition-colors hover:text-blue-700 ${focusRing}`}
                        >
                            {label}
                        </button>
                    ))}
                </nav>

                <div className="flex items-center gap-4 text-sm">
                    <NavLink
                        to="/login"
                        className={({ isActive }) =>
                            `rounded-lg px-2 py-2 transition-colors ${focusRing} ${isActive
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
                            `rounded-xl px-5 py-3 font-semibold text-white shadow-sm shadow-blue-600/25 transition-colors ${focusRing} ${isActive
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
                <section className="relative isolate flex flex-col justify-between gap-12 overflow-hidden bg-linear-to-br from-blue-600 to-blue-950 px-6 py-10 text-white sm:px-12 lg:sticky lg:top-20 lg:h-[calc(100vh-5rem)] lg:min-h-[34rem] lg:self-start lg:px-16 lg:py-16 lg:[@media(max-height:800px)]:py-10">
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-32 -top-36 -z-10 h-96 w-96 rounded-full bg-white/8"
                    />

                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-20 -left-28 -z-10 h-72 w-72 rounded-full bg-white/8"
                    />

                    {/* Faint dot grid that fills the empty middle of the panel */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 -z-10 text-white opacity-[0.09]"
                        style={{
                            backgroundImage:
                                "radial-gradient(currentColor 1px, transparent 1px)",
                            backgroundSize: "22px 22px",
                            WebkitMaskImage:
                                "linear-gradient(to bottom, transparent 15%, #000 50%, transparent 90%)",
                            maskImage:
                                "linear-gradient(to bottom, transparent 15%, #000 50%, transparent 90%)",
                        }}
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
                                    className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-blue-500/50 ring-1 ring-inset ring-white/20"
                                >
                                    <svg
                                        viewBox="0 0 24 24"
                                        className="h-3.5 w-3.5"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="3"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d="M20 6 9 17l-5-5" />
                                    </svg>
                                </span>
                                <span className="pt-0.5">{benefit}</span>
                            </li>
                        ))}
                    </ul>
                </section>

                <section
                    aria-label="Account access"
                    className="flex justify-center px-6 py-12 sm:px-12 lg:px-16 lg:py-16 lg:[@media(max-height:800px)]:py-8"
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