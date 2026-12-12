import { Link, NavLink, useLocation, useNavigate } from "react-router";
import { useEffect, useState } from "react";
import { useAuth, homePathForRole } from "../context/AuthContext";
import ProfileMenu from "./ui/ProfileMenu";

const navigation = [
  { href: "/#subjects", id: "subjects", label: "Subjects" },
  { href: "/#how-it-works", id: "how-it-works", label: "How It Works" },
  { href: "/#why-educonnect", id: "why-educonnect", label: "Why EduConnect" },
  { href: "/#find-tutors", id: "find-tutors", label: "Top Tutors" },
  { href: "/#faq", id: "faq", label: "FAQ" },
];

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeHash, setActiveHash] = useState("");

  useEffect(() => {
    setActiveHash(location.hash.replace("#", ""));
  }, [location.hash]);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === "Escape") setMobileOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Prevent background page scroll while slide-over drawer is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  function handleSectionClick(e, sectionId) {
    e.preventDefault();
    setActiveHash(sectionId);
    setMobileOpen(false);

    if (location.pathname === "/") {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
        window.history.replaceState(null, "", `/#${sectionId}`);
        return;
      }
    }

    navigate(`/#${sectionId}`);
    setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
    }, 120);
  }

  async function handleLogout() {
    setMobileOpen(false);
    await logout();
    navigate("/login");
  }

  return (
    <>
      <header className="sticky top-0 z-40 h-22 shrink-0 border-b border-slate-200/90 bg-white/95 font-sans text-slate-900 shadow-xs backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-6 px-6 sm:px-10">
          {/* Brand Logo */}
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            aria-label="EduConnect home"
            className="flex shrink-0 items-center rounded-xl transition-transform duration-150 hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <img
              src="/educonnect-horizontal-color.svg"
              alt="EduConnect"
              className="h-12 w-auto object-contain sm:h-13"
            />
          </Link>

          {/* Desktop Navigation Pill Track */}
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-1 rounded-2xl border border-slate-200/80 bg-slate-50/90 p-1.5 text-[15px] lg:flex"
          >
            {navigation.map((item) => {
              const isActive = activeHash === item.id;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => handleSectionClick(e, item.id)}
                  className={`rounded-xl px-4 py-2 font-bold tracking-tight transition-all duration-150 ${
                    isActive
                      ? "bg-blue-600 text-white shadow-xs shadow-blue-600/25"
                      : "text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Right Actions (Solid Flat Buttons) */}
          <div className="flex shrink-0 items-center gap-3 text-[15px]">
            {user ? (
              <div onClick={() => setMobileOpen(false)}>
                <ProfileMenu />
              </div>
            ) : (
              <div className="hidden items-center gap-3 sm:flex">
                <NavLink
                  to="/login"
                  className={({ isActive }) =>
                    `rounded-xl border px-5 py-2.5 font-bold transition-all duration-150 ${
                      isActive
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-slate-300 bg-white text-slate-800 hover:border-blue-600 hover:bg-blue-50/70 hover:text-blue-700"
                    }`
                  }
                >
                  Log in
                </NavLink>

                <NavLink
                  to="/register"
                  className={({ isActive }) =>
                    `rounded-xl px-5 py-2.5 font-bold text-white shadow-sm shadow-blue-600/25 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md ${
                      isActive ? "bg-blue-700" : "bg-blue-600 hover:bg-blue-700"
                    }`
                  }
                >
                  Register
                </NavLink>
              </div>
            )}

            {/* Mobile Drawer Trigger */}
            <button
              type="button"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 shadow-2xs transition-all hover:border-blue-600 hover:bg-blue-50 hover:text-blue-700 active:scale-95 lg:hidden"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="4" y1="7" x2="20" y2="7" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="17" x2="14" y2="17" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Right-Hand Slide-Over Drawer & Dimmed Backdrop */}
      <div
        aria-hidden={!mobileOpen}
        className={`fixed inset-0 z-50 lg:hidden ${
          mobileOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
      >
        {/* Backdrop */}
        <div
          onClick={() => setMobileOpen(false)}
          className={`fixed inset-0 bg-slate-950/40 backdrop-blur-xs transition-opacity duration-200 ${
            mobileOpen ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* Slide-Over Panel */}
        <aside
          aria-label="Mobile navigation drawer"
          className={`fixed right-0 top-0 flex h-full w-full max-w-xs flex-col justify-between bg-white p-6 shadow-2xl transition-transform duration-250 ease-out ${
            mobileOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div>
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="flex items-center"
              >
                <img
                  src="/educonnect-horizontal-color.svg"
                  alt="EduConnect"
                  className="h-10 w-auto object-contain"
                />
              </Link>

              <button
                type="button"
                aria-label="Close navigation drawer"
                onClick={() => setMobileOpen(false)}
                className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Navigation Links */}
            <nav className="mt-6 space-y-1.5">
              {navigation.map((item) => {
                const isActive = activeHash === item.id;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={(e) => handleSectionClick(e, item.id)}
                    className={`group flex items-center justify-between rounded-xl px-4 py-3.5 text-[15px] transition-all ${
                      isActive
                        ? "bg-blue-600 font-bold text-white shadow-xs"
                        : "font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                    }`}
                  >
                    <span>{item.label}</span>
                    <svg
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden="true"
                      className={`h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 ${
                        isActive ? "text-blue-100" : "text-slate-400 group-hover:text-blue-600"
                      }`}
                    >
                      <path
                        fillRule="evenodd"
                        d="M7.21 14.77a.75.75 0 0 1 .02-1.06L11.168 10 7.23 6.29a.75.75 0 1 1 1.04-1.08l4.5 4.25a.75.75 0 0 1 0 1.08l-4.5 4.25a.75.75 0 0 1-1.06-.02Z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </a>
                );
              })}
            </nav>
          </div>

          {/* Drawer Footer Actions (Solid Flat Buttons) */}
          <div className="border-t border-slate-200 pt-5">
            {user ? (
              <div className="space-y-2.5">
                <Link
                  to={homePathForRole(user.role)}
                  onClick={() => setMobileOpen(false)}
                  className="flex h-12 w-full items-center justify-center rounded-xl bg-blue-600 px-4 text-[15px] font-bold text-white shadow-sm transition hover:bg-blue-700"
                >
                  Go to Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="h-11 w-full rounded-xl bg-rose-50 px-4 text-sm font-bold text-rose-600 transition hover:bg-rose-100"
                >
                  Log out
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-12 w-full items-center justify-center rounded-xl bg-blue-600 px-4 text-[15px] font-bold text-white shadow-sm transition hover:bg-blue-700"
                >
                  Create free account
                </Link>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-[15px] font-bold text-slate-800 transition hover:bg-slate-50"
                >
                  Log in
                </Link>
              </div>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}