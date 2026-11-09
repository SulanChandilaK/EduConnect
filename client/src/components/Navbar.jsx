import { Link, NavLink, useNavigate } from "react-router";
import { useState } from "react";
import { API_BASE_URL } from "../config/api";

const navigation = [
  { href: "/#find-tutors", label: "Find Tutors" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#subjects", label: "Subjects" },
  { href: "/#become-tutor", label: "Become a Tutor" },
];

export default function Navbar() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem("user");
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      return null;
    }
  });

  async function handleLogout() {
    const token = localStorage.getItem("token");
    if (token) {
      try {
        await fetch(`${API_BASE_URL}/auth/logout`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      } catch {
        // Continue clearing local state even if server is unreachable
      }
    }

    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setCurrentUser(null);
    navigate("/login");
  }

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

        {currentUser ? (
          <div className="flex shrink-0 items-center gap-3 text-sm sm:gap-4">
            <span className="font-semibold text-slate-800">
              {currentUser.fullName}
            </span>
            <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold capitalize text-blue-800">
              {currentUser.role}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Log out
            </button>
          </div>
        ) : (
          <div className="flex shrink-0 items-center gap-3 text-sm sm:gap-4">
            <NavLink
              to="/login"
              className={({ isActive }) =>
                `rounded-lg px-2 py-2 transition-colors ${
                  isActive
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
                `rounded-xl px-4 py-3 font-semibold text-white transition-colors sm:px-5 ${
                  isActive
                    ? "bg-blue-700"
                    : "bg-blue-600 hover:bg-blue-700"
                }`
              }
            >
              Register
            </NavLink>
          </div>
        )}
      </div>
    </header>
  );
}
