import { Link, useLocation, useNavigate } from "react-router";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";

function getInitials(name = "") {
  return (
    name
      .replace(/^(Eng\.|Dr\.|Mr\.|Ms\.)\s*/i, "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "U"
  );
}

const ICONS = {
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M20 21a8 8 0 0 0-16 0" />
    </>
  ),
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </>
  ),
  book: (
    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
  ),
  home: (
    <>
      <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
      <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="4" />
      <path d="m4.93 4.93 4.24 4.24M14.83 14.83l4.24 4.24M14.83 9.17l4.24-4.24M9.17 14.83l-4.24 4.24" />
    </>
  ),
  logout: (
    <>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </>
  ),
  shield: (
    <>
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
};

function MenuIcon({ name, className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {ICONS[name]}
    </svg>
  );
}

function getPrimaryLinks(role) {
  if (role === "student") {
    return [
      { to: "/student", label: "My Bookings & Overview", icon: "dashboard" },
      { to: "/student/tutors", label: "Find & Book Tutors", icon: "search" },
      { to: "/student/profile", label: "Student Profile", icon: "user" },
    ];
  }
  if (role === "tutor") {
    return [
      { to: "/tutor", label: "Dashboard & Requests", icon: "dashboard" },
      { to: "/tutor/profile", label: "Teaching Profile & Docs", icon: "user" },
      { to: "/tutor/availability", label: "Weekly Availability", icon: "calendar" },
    ];
  }
  if (role === "admin") {
    return [
      { to: "/admin", label: "Tutor Verification Queue", icon: "shield" },
      { to: "/admin/accounts", label: "Manage Accounts", icon: "user" },
      { to: "/admin/settings", label: "Platform Settings", icon: "shield" },
      { to: "/admin/disputes", label: "Disputes", icon: "help" },
      { to: "/admin/refunds", label: "Refund Requests", icon: "shield" },
      { to: "/admin/reports", label: "Reports", icon: "dashboard" },
    ];
  }
  return [];
}

function getBannerConfig(role) {
  if (role === "tutor") {
    return {
      title: "Manage Teaching Profile",
      badge: "TUTOR",
      to: "/tutor/profile",
    };
  }
  if (role === "admin") {
    return {
      title: "Review Pending Tutors",
      badge: "ADMIN",
      to: "/admin",
    };
  }
  return {
    title: "Browse Verified Tutors",
    badge: "STUDENT",
    to: "/student/tutors",
  };
}

export default function ProfileMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === "Escape") setOpen(false);
    }
    function onClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  if (!user) return null;

  const primaryLinks = getPrimaryLinks(user.role);
  const banner = getBannerConfig(user.role);

  // Navigates to home page and smoothly scrolls to the requested section
  function goToLandingSection(sectionId) {
    setOpen(false);
    if (location.pathname === "/") {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    navigate(`/#${sectionId}`);
    setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
    }, 120);
  }

  async function handleLogout() {
    setOpen(false);
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="relative text-sm" ref={containerRef}>
      {/* Trigger Pill */}
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((prev) => !prev)}
        className={`flex items-center gap-2.5 rounded-full border bg-white py-1.5 pl-2 pr-3.5 transition-all ${
          open
            ? "border-blue-300 shadow-md ring-4 ring-blue-600/10"
            : "border-slate-200/90 shadow-2xs hover:border-blue-300 hover:shadow-sm"
        }`}
      >
        <span className="grid h-8 w-8 place-items-center rounded-full bg-linear-to-br from-blue-600 to-blue-800 text-xs font-extrabold text-white ring-2 ring-blue-100">
          {getInitials(user.fullName)}
        </span>
        <span className="hidden max-w-32 truncate font-semibold text-slate-800 sm:inline">
          {user.fullName}
        </span>
        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-bold capitalize text-blue-700">
          {user.role}
        </span>
        <svg
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
          className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
            open ? "rotate-180 text-blue-600" : ""
          }`}
        >
          <path
            fillRule="evenodd"
            d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {/* Elevated Card-Style Dropdown Menu */}
      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-3 w-76 origin-top-right space-y-2.5 rounded-3xl border border-slate-200/80 bg-white p-3 shadow-2xl shadow-slate-900/15"
        >
          {/* Top User Identity Header */}
          <div className="flex items-center gap-3 px-1.5 py-1">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-linear-to-br from-blue-600 to-blue-800 text-sm font-extrabold text-white ring-2 ring-blue-100">
              {getInitials(user.fullName)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-extrabold text-slate-900">
                {user.fullName}
              </p>
              <p className="truncate text-xs text-slate-500">
                {user.email || `${user.role}@educonnect.lk`}
              </p>
            </div>
          </div>

          {/* Gradient Feature Pill Banner */}
          <Link
            to={banner.to}
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center justify-between rounded-2xl bg-linear-to-r from-blue-600 via-blue-700 to-blue-950 px-3.5 py-2.5 text-white shadow-sm shadow-blue-950/20 transition-all hover:brightness-110"
          >
            <span className="flex items-center gap-2 text-xs font-bold tracking-tight">
              <MenuIcon name="shield" className="h-4 w-4 text-amber-300" />
              {banner.title}
            </span>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-blue-950 shadow-2xs">
              {banner.badge}
            </span>
          </Link>

          {/* Group 1: Role Workspace Pages */}
          <div className="space-y-1 rounded-2xl bg-slate-50/90 p-1.5">
            {primaryLinks.map((item) => {
              const isCurrent = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all ${
                    isCurrent
                      ? "bg-white font-bold text-blue-700 shadow-xs"
                      : "font-medium text-slate-700 hover:bg-white hover:font-semibold hover:text-slate-900 hover:shadow-xs"
                  }`}
                >
                  <MenuIcon
                    name={item.icon}
                    className={`h-4 w-4 transition-colors ${
                      isCurrent
                        ? "text-blue-600"
                        : "text-slate-400 group-hover:text-blue-600"
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Group 2: Relevant Landing Sections & Help */}
          <div className="space-y-1 rounded-2xl bg-slate-50/90 p-1.5">
            <Link
              to="/"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition-all hover:bg-white hover:font-semibold hover:text-slate-900 hover:shadow-xs"
            >
              <MenuIcon
                name="home"
                className="h-4 w-4 text-slate-400 transition-colors group-hover:text-blue-600"
              />
              <span>Home Page</span>
            </Link>

            <button
              type="button"
              role="menuitem"
              onClick={() => goToLandingSection("subjects")}
              className="group flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-700 transition-all hover:bg-white hover:font-semibold hover:text-slate-900 hover:shadow-xs"
            >
              <MenuIcon
                name="book"
                className="h-4 w-4 text-slate-400 transition-colors group-hover:text-blue-600"
              />
              <span>O/L &amp; A/L Subjects</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => goToLandingSection("how-it-works")}
              className="group flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-700 transition-all hover:bg-white hover:font-semibold hover:text-slate-900 hover:shadow-xs"
            >
              <MenuIcon
                name="calendar"
                className="h-4 w-4 text-slate-400 transition-colors group-hover:text-blue-600"
              />
              <span>How EduConnect Works</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => goToLandingSection("faq")}
              className="group flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-700 transition-all hover:bg-white hover:font-semibold hover:text-slate-900 hover:shadow-xs"
            >
              <MenuIcon
                name="help"
                className="h-4 w-4 text-slate-400 transition-colors group-hover:text-blue-600"
              />
              <span>Help &amp; FAQ</span>
            </button>
          </div>

          {/* Group 3: Soft Rose Log out Button */}
          <button
            type="button"
            role="menuitem"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-2xl bg-rose-50/90 px-4 py-3 text-left text-sm font-semibold text-rose-600 transition-all hover:bg-rose-100"
          >
            <MenuIcon name="logout" className="h-4 w-4 text-rose-500" />
            <span>Log out</span>
          </button>
        </div>
      )}
    </div>
  );
}