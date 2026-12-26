import { Link, NavLink } from "react-router";
import { useAuth } from "../../context/AuthContext";
import ProfileMenu from "../ui/ProfileMenu";
import NotificationBell from "../ui/NotificationBell";
import { focusRing } from "../ui/styles";

const NAV_BY_ROLE = {
  student: [
    { to: "/student", label: "Overview", end: true },
    { to: "/student/tutors", label: "Find tutors" },
    { to: "/student/profile", label: "My profile" },
  ],
  tutor: [
    { to: "/tutor", label: "Overview", end: true },
    { to: "/tutor/profile", label: "Teaching profile" },
    { to: "/tutor/availability", label: "Availability" },
  ],
  admin: [
    { to: "/admin", label: "Tutor applications", end: true },
    { to: "/admin/accounts", label: "Accounts" },
    { to: "/admin/settings", label: "Settings" },
    { to: "/admin/disputes", label: "Disputes" },
    { to: "/admin/refunds", label: "Refunds" },
    { to: "/admin/reports", label: "Reports" },
  ],
};

export default function DashboardLayout({ title, subtitle, actions, children }) {
  const { user } = useAuth();
  const links = NAV_BY_ROLE[user?.role] ?? [];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 font-sans text-slate-900">
      {/* Identical bg-slate-50/90 glass header, h-20 height, & h-12 logo as public Navbar */}
      <header className="sticky top-0 z-30 h-20 shrink-0 border-b border-blue-100/90 bg-slate-50/90 shadow-2xs backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-6 sm:px-10">
          <div className="flex items-center gap-8">
            <Link
              to="/"
              aria-label="EduConnect home"
              className={`flex shrink-0 items-center rounded-xl transition-transform duration-150 hover:scale-[1.01] ${focusRing}`}
            >
              <img
                src="/educonnect-horizontal-color.svg"
                alt="EduConnect"
                className="h-11 w-auto object-contain sm:h-12"
              />
            </Link>

            <nav aria-label="Dashboard navigation" className="hidden items-center gap-1.5 md:flex">
              {links.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `rounded-xl px-3.5 py-2 text-sm font-semibold transition-all ${focusRing} ${
                      isActive
                        ? "bg-blue-600 text-white shadow-xs"
                        : "text-slate-600 hover:bg-blue-100/60 hover:text-blue-700"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Right Actions: Notifications & Profile Menu */}
          <div className="flex items-center gap-3">
            <NotificationBell />
            <ProfileMenu />
          </div>
        </div>

        {/* Mobile sub-navigation bar for dashboard routes */}
        {links.length > 0 && (
          <nav
            aria-label="Mobile dashboard navigation"
            className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-200 bg-white px-6 py-2 md:hidden"
          >
            {links.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-8 pt-12 sm:px-10 md:pt-8">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1.5 text-sm leading-6 text-slate-600 sm:text-base">
                {subtitle}
              </p>
            )}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
        </div>

        {children}
      </main>
    </div>
  );
}