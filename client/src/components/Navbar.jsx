import { Link, NavLink } from "react-router";

const navigation = [
    { href: "/#find-tutors", label: "Find Tutors" },
    { href: "/#how-it-works", label: "How It Works" },
    { href: "/#subjects", label: "Subjects" },
    { href: "/#become-tutor", label: "Become a Tutor" },
];

export default function Navbar() {
    return (
        <header className="sticky top-0 z-50 shrink-0 border-b border-slate-200 bg-white font-sans text-slate-900">
            <div className="flex min-h-20 items-center justify-between gap-5 px-5 py-4 sm:px-10">
                <Link
                    to="/"
                    aria-label="EduConnect home"
                    className="flex shrink-0 items-center rounded-lg"
                >
                    <img
                        src="/educonnect-horizontal-color.svg"
                        alt="EduConnect"
                        className="h-10 w-auto sm:h-12"
                    />
                </Link>

                <nav
                    aria-label="Main navigation"
                    className="hidden items-center gap-7 text-sm text-slate-600 xl:flex"
                >
                    {navigation.map((item) => (
                        <a
                            key={item.href}
                            href={item.href}
                            className="rounded-md py-2 font-medium transition-colors hover:text-blue-700"
                        >
                            {item.label}
                        </a>
                    ))}
                </nav>

                <div className="flex shrink-0 items-center gap-3 text-sm sm:gap-4">
                    <NavLink
                        to="/login"
                        className={({ isActive }) =>
                            `rounded-lg px-2 py-2 transition-colors ${isActive
                                ? "font-bold text-slate-900"
                                : "font-semibold text-slate-600 hover:text-blue-700"
                            }`
                        }
                    >
                        Log in
                    </NavLink>

                    <NavLink
                        to="/register"
                        className={({ isActive }) =>
                            `rounded-xl px-4 py-3 font-semibold text-white transition-colors sm:px-5 ${isActive
                                ? "bg-blue-700"
                                : "bg-blue-600 hover:bg-blue-700"
                            }`
                        }
                    >
                        Register
                    </NavLink>
                </div>
            </div>
        </header>
    );
}