
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

// Temporary demonstration data.
// These values will be connected to database tables later.
const demoSessions = [
  {
    subject: "Biology: Genetics",
    tutor: "Dr. Dilani J.",
    when: "Thu 7 Nov, 5:30 PM",
    status: "Confirmed",
  },
  {
    subject: "ICT: Python basics",
    tutor: "Nuwan Alwis",
    when: "Sat 9 Nov, 9:00 AM",
    status: "Pending",
  },
  {
    subject: "Physics: Mechanics",
    tutor: "Eng. Kaveen P.",
    when: "Mon 11 Nov, 4:00 PM",
    status: "Confirmed",
  },
];

const demoPayments = [
  { subject: "Combined Maths", date: "6 Nov", amount: "LKR 3,750", status: "In escrow" },
  { subject: "Physics", date: "2 Nov", amount: "LKR 3,000", status: "Paid out" },
  { subject: "Biology", date: "28 Oct", amount: "LKR 3,200", status: "Paid out" },
];

function SummaryCard({ title, value, subtitle, icon }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <span className="rounded-xl bg-blue-50 px-3 py-2 text-lg text-blue-600">
          {icon}
        </span>
      </div>
      <h3 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
        {value}
      </h3>
      <p className="mt-2 text-sm text-slate-500">{subtitle}</p>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    Confirmed: "bg-emerald-50 text-emerald-700",
    Pending: "bg-amber-50 text-amber-700",
    "In escrow": "bg-blue-50 text-blue-700",
    "Paid out": "bg-emerald-50 text-emerald-700",
  };

  return (
    <span className={`rounded-full px-3 py-1.5 text-xs font-medium ${styles[status] || "bg-slate-100 text-slate-600"}`}>
      {status}
    </span>
  );
}

export default function StudentDashboard() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activePage, setActivePage] = useState("Dashboard");

  const navigate = useNavigate();

  useEffect(() => {
    async function fetchStudentProfile() {
      const token = localStorage.getItem("educonnect_token");

      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const result = await response.json();

        if (!response.ok) {
          localStorage.removeItem("educonnect_token");
          navigate("/login", { replace: true });
          return;
        }

        const student = result.data?.user;

        if (!student || student.role !== "student") {
          setError("This dashboard is only available to student accounts.");
          return;
        }

        setUser(student);
      } catch {
        setError("Unable to load your profile. Please check your connection.");
      } finally {
        setLoading(false);
      }
    }

    fetchStudentProfile();
  }, [navigate]);

  async function handleLogout() {
    const token = localStorage.getItem("educonnect_token");

    try {
      if (token) {
        await fetch(`${API_BASE_URL}/auth/logout`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      }
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      localStorage.removeItem("educonnect_token");
      navigate("/login", { replace: true });
    }
  }

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50">
        <p className="font-medium text-slate-600">Loading your dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 p-6">
        <p className="rounded-xl bg-white p-6 text-red-600 shadow-sm">{error}</p>
      </div>
    );
  }

  if (!user) return null;

  const firstName = user.fullName.split(" ")[0];
  const initials = user.fullName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const navigationItems = [
    { label: "Dashboard", icon: "▦" },
    { label: "Find tutors", icon: "⌕" },
    { label: "My sessions", icon: "▣" },
    { label: "Payments", icon: "▤" },
    { label: "Profile & guardian", icon: "♙" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">

      {/* Sidebar */}
      <aside className="flex w-full flex-col border-r border-slate-200 bg-white lg:fixed lg:inset-y-0 lg:w-[260px]">
        <div className="flex items-center gap-3 px-6 py-6">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-blue-600 font-bold text-white">
            E
          </div>
          <h1 className="text-xl font-bold">EduConnect</h1>
        </div>

        <nav className="flex gap-2 overflow-x-auto px-4 pb-4 lg:flex-col lg:overflow-visible">
          {navigationItems.map((item) => (
            <button
              key={item.label}
              onClick={() => setActivePage(item.label)}
              className={`flex shrink-0 items-center gap-4 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                activePage === item.label
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <span className="w-3 text-lg">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="mt-auto hidden p-4 lg:block">
          <div className="flex items-center justify-between rounded-xl bg-slate-100 p-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-blue-50 text-sm font-bold text-blue-600">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{user.fullName}</p>
                <p className="text-xs text-slate-500">
                  Student · {user.academicLevel || "Academic level not set"}
                </p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              title="Log out"
              className="ml-2 rounded-lg p-2 text-slate-600 hover:bg-white"
            >
              ⇥
            </button>
          </div>
        </div>
      </aside>

      {/* Main Dashboard */}
      <main className="min-w-0 flex-1 px-5 py-8 sm:px-8 lg:ml-[260px] lg:px-12">

        {/* Welcome */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">
              Ayubowan, {firstName}
            </h2>
            <p className="mt-2 text-slate-500">
              Here's what's coming up this week.
            </p>
          </div>

          <button
            onClick={() => setActivePage("Find tutors")}
            className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Find a tutor
          </button>
        </div>

        {/* Summary Cards */}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            title="Upcoming sessions"
            value="3"
            subtitle="2 this week"
            icon="▦"
          />
          <SummaryCard
            title="Completed sessions"
            value="18"
            subtitle="27 hours taught"
            icon="✓"
          />
          <SummaryCard
            title="Total spent"
            value="LKR 67,500"
            subtitle="Held safely until sessions finish"
            icon="▤"
          />
          <SummaryCard
            title="Avg. quiz score"
            value="94%"
            subtitle="Across 2 subjects"
            icon="↗"
          />
        </section>

        {/* Main Content Grid */}
        <div className="mt-6 grid items-start gap-6 xl:grid-cols-[1.8fr_1fr]">

          <div className="space-y-6">

            {/* Next Session */}
            <section className="rounded-2xl bg-blue-50 p-6 shadow-sm sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-blue-600">
                  Starts in 2h 15m
                </span>
                <span className="text-xs font-semibold tracking-wider text-slate-500">
                  NEXT SESSION
                </span>
              </div>

              <h3 className="mt-5 text-xl font-bold">
                Combined Maths: Integration
              </h3>

              <div className="mt-5 flex items-center gap-3">
                <div className="grid h-12 w-12 place-items-center rounded-full bg-white text-xl">
                  ♙
                </div>
                <div>
                  <p className="text-sm font-semibold">Eng. Kaveen Perera</p>
                  <p className="text-sm text-slate-500">
                    B.Sc. Eng (Hons), Moratuwa · 4.95 rating
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-600">
                <span>◷ Today, 4:00 – 5:30 PM</span>
                <span>▣ Online (Google Meet)</span>
                <span>□ English & Sinhala</span>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  onClick={() => setActivePage("My sessions")}
                  className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Join classroom
                </button>
                <button
                  onClick={() => setActivePage("My sessions")}
                  className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold hover:bg-slate-50"
                >
                  Reschedule
                </button>
              </div>
            </section>

            {/* Upcoming Sessions Table */}
            <section>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-xl font-bold">Upcoming sessions</h3>
                <button
                  onClick={() => setActivePage("My sessions")}
                  className="text-sm font-semibold text-blue-600 hover:underline"
                >
                  View calendar
                </button>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white p-1 shadow-sm">
                <table className="w-full min-w-[620px] text-left text-sm">
                  <thead className="bg-slate-100 text-xs text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-medium">Subject</th>
                      <th className="px-4 py-3 font-medium">Tutor</th>
                      <th className="px-4 py-3 font-medium">When</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {demoSessions.map((session) => (
                      <tr key={session.subject} className="border-t border-slate-100">
                        <td className="px-4 py-4 font-medium">{session.subject}</td>
                        <td className="px-4 py-4">{session.tutor}</td>
                        <td className="px-4 py-4 whitespace-nowrap">{session.when}</td>
                        <td className="px-4 py-4">
                          <StatusBadge status={session.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* Right Side Panels */}
          <div className="space-y-6">

            {/* Recent Payments */}
            <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <div className="mb-5 flex items-center justify-between">
                <h3 className="font-bold">Recent payments</h3>
                <button
                  onClick={() => setActivePage("Payments")}
                  className="text-sm font-semibold text-blue-600 hover:underline"
                >
                  See all
                </button>
              </div>

              <div className="space-y-5">
                {demoPayments.map((payment) => (
                  <div key={payment.subject} className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold">{payment.subject}</p>
                      <p className="mt-1 text-sm text-slate-500">
                        {payment.date} · {payment.amount}
                      </p>
                    </div>
                    <StatusBadge status={payment.status} />
                  </div>
                ))}
              </div>
            </section>

            {/* Payment Protection */}
            <section className="rounded-2xl bg-emerald-50 p-6">
              <div className="flex items-center gap-2 font-semibold text-emerald-700">
                <span>♢</span>
                Your money is protected
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                We hold your payment until the tutor marks the session
                complete. If you have a problem with a class, raise a
                dispute and our administrators will step in.
              </p>
            </section>

            {/* Real Student Details */}
            <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <h3 className="font-bold">My account</h3>

              <div className="mt-4 space-y-3 text-sm">
                <div>
                  <p className="text-slate-500">Email</p>
                  <p className="font-medium break-all">{user.email}</p>
                </div>
                <div>
                  <p className="text-slate-500">Mobile</p>
                  <p className="font-medium">{user.mobile || "Not provided"}</p>
                </div>
                <div>
                  <p className="text-slate-500">Academic level</p>
                  <p className="font-medium">{user.academicLevel || "Not provided"}</p>
                </div>
                <div>
                  <p className="text-slate-500">Account status</p>
                  <p className="font-medium capitalize">{user.status}</p>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Demo Data Notice */}
        <p className="mt-8 text-center text-xs text-slate-400">
          Session, payment and quiz figures are demonstration data and are not yet connected to the database.
        </p>
      </main>
    </div>
  );
}
