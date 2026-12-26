import { Link, NavLink } from "react-router";
import { useAuth } from "../../context/AuthContext";
import ProfileMenu from "../ui/ProfileMenu";
import NotificationBell from "../ui/NotificationBell";
import { focusRing } from "../ui/styles";

const NAV_BY_ROLE = {
  student: [
    { to: "/student", label: "Overview", end: true, icon: "grid" },
    { to: "/student/tutors", label: "Find tutors", icon: "search" },
    { to: "/student/profile", label: "My profile", icon: "user" },
  ],
  tutor: [
    { to: "/tutor", label: "Overview", end: true, icon: "grid" },
    { to: "/tutor/profile", label: "Teaching profile", icon: "book" },
    { to: "/tutor/availability", label: "Availability", icon: "calendar" },
    { to: "/tutor/insights", label: "Schedule", icon: "chart" },
  ],
  admin: [
    { to: "/admin", label: "Tutor applications", end: true, icon: "shield" },
    { to: "/admin/accounts", label: "Accounts", icon: "users" },
    { to: "/admin/settings", label: "Settings", icon: "settings" },
    { to: "/admin/disputes", label: "Disputes", icon: "alert" },
    { to: "/admin/refunds", label: "Refunds", icon: "refund" },
    { to: "/admin/reports", label: "Reports", icon: "chart" },
  ],
};

const NAV_ICONS = {
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),

  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6" />
    </>
  ),
  book: (
    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
  ),
  calendar: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </>
  ),
  shield: (
    <>
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </>
  ),
  alert: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 8v4M12 16h.01" />
    </>
  ),
  refund: (
    <>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </>
  ),
  chart: (
    <>
      <path d="M3 3v18h18" />
      <path d="m19 9-5 5-4-4-3 3" />
    </>
  ),
};

function NavIcon({ name, className = "h-5 w-5" }) {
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
      {NAV_ICONS[name]}
    </svg>
  );
}

export default function DashboardLayout({ title, subtitle, actions, children }) {
  const { user } = useAuth();
  const links = NAV_BY_ROLE[user?.role] ?? [];

  return (
    <div className="flex min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* Vertical Theme-Blue Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r border-blue-200/70 bg-linear-to-b from-blue-50 via-blue-50/80 to-blue-100/70 md:flex">
        <div className="flex h-16 items-center border-b border-blue-200/60 px-5">
          <Link
            to="/"
            aria-label="EduConnect home"
            className={`flex items-center rounded-lg transition-transform duration-150 hover:scale-[1.01] ${focusRing}`}
          >
            <img
              src="/educonnect-horizontal-color.svg"
              alt="EduConnect"
              className="h-11 w-auto object-contain"
            />
          </Link>
        </div>

        <nav
          aria-label="Dashboard navigation"
          className="flex-1 space-y-1.5 px-3 py-5"
        >
          {links.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-150 motion-reduce:transition-none ${focusRing} ${
                  isActive
                    ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                    : "text-slate-700 hover:bg-white/70 hover:text-blue-700"
                }`
              }
            >
              <NavIcon name={item.icon} className="h-4.5 w-4.5 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-blue-200/60 bg-blue-100/50 px-5 py-3.5">
          <span className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-blue-800/80 uppercase">
            <span
              className="h-1.5 w-1.5 rounded-full bg-blue-600"
              aria-hidden="true"
            />
            {user?.role ? `${user.role} Portal` : "Dashboard"}
          </span>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Utility Bar (Clean Frosted Glass) */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/75 shadow-2xs backdrop-blur-md">
          <div className="flex h-16 items-center justify-between gap-4 px-5 sm:px-8">
            {/* Mobile Logo */}
            <Link
              to="/"
              aria-label="EduConnect home"
              className={`flex shrink-0 items-center rounded-xl md:hidden ${focusRing}`}
            >
              <img
                src="/educonnect-horizontal-color.svg"
                alt="EduConnect"
                className="h-10 w-auto object-contain"
              />
            </Link>

            {/* Desktop Breadcrumb / Context */}
            <div className="hidden items-center gap-2 text-sm text-slate-600 md:flex">
              <span
                className="inline-flex h-2 w-2 rounded-full bg-blue-600"
                aria-hidden="true"
              />
              <span className="font-semibold text-blue-900 capitalize">
                {user?.role ? `${user.role} Workspace` : "Dashboard"}
              </span>
              <span className="text-slate-300">/</span>
              <span className="truncate font-medium text-slate-600">{title}</span>
            </div>

            {/* Right Actions: Notifications & Profile Menu */}
            <div className="flex items-center gap-2.5 sm:gap-3">
              <NotificationBell />
              <div
                aria-hidden="true"
                className="hidden h-6 w-px bg-slate-200 sm:block"
              />
              <ProfileMenu />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-6 pb-24 sm:px-8 md:py-7 md:pb-8">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200/70 pb-5">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
                  {subtitle}
                </p>
              )}
            </div>
            {actions && (
              <div className="flex flex-wrap items-center gap-3">{actions}</div>
            )}
          </div>

          {children}
        </main>
      </div>

      {/* Minimal, Modern Mobile Bottom Navigation Bar */}
      {links.length > 0 && (
        <nav
          aria-label="Mobile dashboard navigation"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-blue-200/80 bg-white/95 backdrop-blur-md md:hidden"
        >
          <div className="flex items-center justify-around gap-1 overflow-x-auto px-2 py-2">
            {links.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex min-w-16 shrink-0 flex-col items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition-all duration-150 motion-reduce:transition-none ${focusRing} ${
                    isActive
                      ? "bg-blue-600 text-white shadow-xs shadow-blue-600/25"
                      : "text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                  }`
                }
              >
                <NavIcon name={item.icon} className="h-4.5 w-4.5" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}