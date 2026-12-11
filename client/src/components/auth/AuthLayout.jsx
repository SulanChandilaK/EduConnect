import Navbar from "../Navbar";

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
            <Navbar />

            <main className="grid flex-1 lg:grid-cols-2">
                <section className="relative isolate flex flex-col justify-between gap-10 overflow-hidden bg-linear-to-br from-blue-600 via-blue-800 to-blue-950 px-6 py-10 text-white sm:px-12 lg:sticky lg:top-20 lg:h-[calc(100vh-5rem)] lg:min-h-[34rem] lg:self-start lg:px-16 lg:py-14 lg:[@media(max-height:800px)]:py-8">
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-32 -top-36 -z-10 h-96 w-96 rounded-full bg-white/8"
                    />

                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-20 -left-28 -z-10 h-72 w-72 rounded-full bg-amber-400/10"
                    />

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
                        <p className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-bold tracking-widest text-blue-100">
                            {eyebrow}
                        </p>

                        <h1 className="mt-5 text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl">
                            {title}
                        </h1>

                        <p className="mt-4 text-base leading-7 text-blue-100/90">
                            {description}
                        </p>
                    </div>

                    <div className="space-y-6">
                        <ul className="space-y-3.5 text-sm font-medium">
                            {benefits.map((benefit) => (
                                <li
                                    key={benefit}
                                    className="flex items-start gap-3"
                                >
                                    <span
                                        aria-hidden="true"
                                        className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-blue-500/50 ring-1 ring-inset ring-white/25"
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

                        {/* Student & Tutor Community Social Proof Pill */}
                        <div className="flex items-center gap-3.5 rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-xs">
                            <div className="flex -space-x-2" aria-hidden="true">
                                {["KP", "DJ", "NA", "CS"].map((initials, idx) => (
                                    <span
                                        key={initials}
                                        className={`grid h-8 w-8 place-items-center rounded-full text-xs font-bold ring-2 ring-blue-900 ${
                                            idx % 2 === 0
                                                ? "bg-white text-blue-700"
                                                : "bg-amber-300 text-slate-900"
                                        }`}
                                    >
                                        {initials}
                                    </span>
                                ))}
                            </div>
                            <div className="text-xs">
                                <p className="font-bold text-white">
                                    10,000+ O/L &amp; A/L learners
                                </p>
                                <p className="text-blue-200">
                                    Verified mentors across Sri Lanka
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                <section
                    aria-label="Account access"
                    className="flex justify-center bg-slate-50/40 px-6 py-12 sm:px-12 lg:px-16 lg:py-16 lg:[@media(max-height:800px)]:py-8"
                >
                    <div className="w-full max-w-md">{children}</div>
                </section>
            </main>

            <footer className="flex flex-col items-center justify-between gap-4 border-t border-slate-200 bg-white px-6 py-6 text-xs text-slate-500 sm:flex-row sm:px-10">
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