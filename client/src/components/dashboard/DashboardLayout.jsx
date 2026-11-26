import { Link, NavLink, useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext";
import { focusRing } from "../ui/styles";

const NAV = {
  student: [
    { to: "/student", label: "Dashboard", end: true },
    { to: "/student/tutors", label: "Find tutors" },
    { to: "/student/profile", label: "My profile" },
  ],
  tutor: [
    { to: "/tutor", label: "Dashboard", end: true },
    { to: "/tutor/profile", label: "My profile" },
    { to: "/tutor/availability", label: "Availability" },
  ],
  admin: [
    { to: "/admin", label: "Tutor applications" }
  ],
};

export default function DashboardLayout({ title, subtitle, actions, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const links = NAV[user?.role] ?? [];

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className={`rounded ${focusRing}`}>
            <img
              src="/educonnect-horizontal-color.svg"
              alt="EduConnect"
              className="h-8 w-auto"
            />
          </Link>

          <div className="flex items-center gap-3 text-sm">
            <span className="hidden font-medium sm:inline">{user?.fullName}</span>
            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold capitalize text-blue-700">
              {user?.role}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className={`rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-50 ${focusRing}`}
            >
              Log out
            </button>
          </div>
        </div>

        <nav
          aria-label="Dashboard"
          className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6"
        >
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `whitespace-nowrap border-b-2 px-3 py-3 text-sm font-semibold transition-colors ${focusRing} ${isActive
                  ? "border-blue-600 text-blue-700"
                  : "border-transparent text-slate-600 hover:text-slate-900"
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            {subtitle && <p className="mt-1 text-slate-600">{subtitle}</p>}
          </div>
          {actions}
        </div>

        {children}
      </main>
    </div>
  );
}
