import { useEffect, useState } from "react";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import ConfirmModal from "../../components/ui/ConfirmModal";
import { ListRowSkeleton, Spinner } from "../../components/ui/Skeleton";
import {
  cardClass,
  errorBox,
  focusRing,
  inputClass,
  labelClass,
  primaryBtn,
  secondaryBtn,
  successBox,
} from "../../components/ui/styles";
import {
  createUser,
  deleteUser,
  getUsers,
  updateUser,
} from "../../services/adminAccountService";

const EMPTY = {
  fullName: "",
  email: "",
  mobile: "",
  role: "student",
  academicLevel: "GCE A/L",
  password: "",
};

const linkBtn = `inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition motion-reduce:transition-none ${focusRing}`;

const ICONS = {
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  mail: (
    <>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-10 6L2 7" />
    </>
  ),
  phone: (
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
  ),
  edit: (
    <>
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </>
  ),
  trash: (
    <>
      <path d="M3 6h18" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </>
  ),
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  x: <path d="M18 6 6 18M6 6l12 12" />,
};

function Icon({ name, className = "h-4 w-4" }) {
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
      {ICONS[name]}
    </svg>
  );
}

export default function AdminAccounts() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [form, setForm] = useState(null); // null = closed
  const [confirm, setConfirm] = useState(null); // { type, user }

  useEffect(() => {
    getUsers()
      .then(setUsers)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const nonAdminUsers = users.filter((u) => u.role !== "admin");
  const studentCount = nonAdminUsers.filter((u) => u.role === "student").length;
  const tutorCount = nonAdminUsers.filter((u) => u.role === "tutor").length;

  const term = search.trim().toLowerCase();
  const visible = nonAdminUsers.filter(
    (u) =>
      (role === "all" || u.role === role) &&
      `${u.fullName} ${u.email}`.toLowerCase().includes(term)
  );

  function open(values) {
    setError("");
    setNotice("");
    setForm(values);
  }

  async function run(action, message) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(message);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleSave(event) {
    event.preventDefault();
    const { id, fullName, email, mobile, academicLevel, password } = form;
    const values = {
      fullName: fullName.trim(),
      email: email.trim(),
      mobile: mobile.trim(),
      academicLevel: form.role === "student" ? academicLevel : "",
    };
    const digits = values.mobile.replace(/\D/g, "").length;
    if (!values.fullName || digits < 9 || digits > 15) {
      setError("Enter a full name and a mobile number with 9 to 15 digits.");
      return;
    }
    const ok = await run(
      async () => {
        if (id) {
          const saved = await updateUser(id, values);
          setUsers((list) => list.map((u) => (u.id === id ? saved : u)));
        } else {
          const saved = await createUser({
            ...values,
            role: form.role,
            password,
          });
          setUsers((list) => [saved, ...list]);
        }
      },
      id ? "Changes saved." : "Account created."
    );
    if (ok) setForm(null);
  }

  async function handleConfirm() {
    const { type, user } = confirm;
    await run(
      async () => {
        if (type === "delete") {
          await deleteUser(user.id);
          setUsers((list) => list.filter((u) => u.id !== user.id));
        } else {
          const status = type === "suspend" ? "suspended" : "active";
          const saved = await updateUser(user.id, { status });
          setUsers((list) => list.map((u) => (u.id === user.id ? saved : u)));
        }
      },
      {
        delete: "Account deleted.",
        suspend: "Account suspended.",
        activate: "Account reactivated.",
      }[type]
    );
    setConfirm(null);
  }

  function field(name, label, props) {
    return (
      <div>
        <label htmlFor={name} className={labelClass}>
          {label}
        </label>
        <input
          id={name}
          required
          value={form[name]}
          onChange={(e) => setForm({ ...form, [name]: e.target.value })}
          className={inputClass}
          {...props}
        />
      </div>
    );
  }

  const verb = { delete: "Delete", suspend: "Suspend", activate: "Reactivate" }[
    confirm?.type
  ];

  return (
    <DashboardLayout
      title="Accounts"
      subtitle="Manage student and tutor accounts."
      actions={
        !form && (
          <button
            type="button"
            className={primaryBtn}
            onClick={() => open(EMPTY)}
          >
            <Icon name="plus" className="h-4 w-4" />
            Add account
          </button>
        )
      }
    >
      <ConfirmModal
        open={Boolean(confirm)}
        title={`${verb} this account?`}
        message={
          confirm &&
          {
            delete: `${confirm.user.fullName}'s account will be removed permanently.`,
            suspend: `${confirm.user.fullName} will not be able to log in until reactivated.`,
            activate: `${confirm.user.fullName} will be able to log in again.`,
          }[confirm.type]
        }
        confirmLabel={`${verb} account`}
        variant={confirm?.type === "activate" ? "primary" : "danger"}
        busy={busy}
        onConfirm={handleConfirm}
        onCancel={() => setConfirm(null)}
      />

      {/* Royal-Blue Gradient Summary Strip */}
      <section
        aria-label="Accounts overview"
        className="relative isolate mb-6 overflow-hidden rounded-2xl bg-linear-to-r from-blue-600 via-blue-700 to-blue-950 p-6 text-white shadow-lg shadow-blue-950/15 sm:p-7"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 text-white opacity-10"
          style={{
            backgroundImage:
              "radial-gradient(currentColor 1px, transparent 1px)",
            backgroundSize: "18px 18px",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 -z-10 h-56 w-56 rounded-full bg-blue-400/25 blur-3xl"
        />

        <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-xs">
              <Icon name="users" className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold tracking-wider text-blue-200 uppercase">
                User Directory
              </p>
              <h2 className="mt-0.5 text-lg font-extrabold tracking-tight text-white sm:text-xl">
                {loading
                  ? "Loading accounts..."
                  : `${nonAdminUsers.length} total ${
                      nonAdminUsers.length === 1 ? "account" : "accounts"
                    }`}
              </h2>
              <p className="mt-1 text-xs leading-5 text-blue-100/90 sm:text-sm">
                {studentCount} {studentCount === 1 ? "student" : "students"} ·{" "}
                {tutorCount} {tutorCount === 1 ? "tutor" : "tutors"}
              </p>
            </div>
          </div>

          {!form && (
            <button
              type="button"
              onClick={() => open(EMPTY)}
              className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-blue-700 shadow-sm transition hover:bg-blue-50 hover:shadow-md motion-reduce:transition-none ${focusRing}`}
            >
              <Icon name="plus" className="h-4 w-4" />
              New account
            </button>
          )}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className={`${errorBox} mb-5 flex items-start justify-between gap-3`}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
            className={`rounded-md p-0.5 text-red-700 transition hover:bg-red-100 ${focusRing}`}
          >
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className={`${successBox} mb-5 flex items-start justify-between gap-3`}
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <Icon
              name="checkCircle"
              className="h-4 w-4 shrink-0 text-emerald-600"
            />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss message"
            className={`rounded-md p-0.5 text-emerald-800 transition hover:bg-emerald-100 ${focusRing}`}
          >
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>
      )}

      {form && (
        <form
          onSubmit={handleSave}
          className={`${cardClass} mb-6 border-blue-200/80`}
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
            <h2 className="text-lg font-bold text-slate-900">
              {form.id ? "Edit account" : "New account"}
            </h2>
            <button
              type="button"
              disabled={busy}
              onClick={() => setForm(null)}
              aria-label="Close form"
              className={`rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 ${focusRing}`}
            >
              <Icon name="x" className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {field("fullName", "Full name", {
              maxLength: 150,
              autoFocus: true,
            })}
            {field("email", "Email address", { type: "email" })}
            {field("mobile", "Mobile number", { type: "tel", maxLength: 20 })}
            {!form.id &&
              field("password", "Temporary password", {
                type: "password",
                minLength: 8,
                autoComplete: "new-password",
              })}
            {!form.id && (
              <div>
                <label htmlFor="newRole" className={labelClass}>
                  Role
                </label>
                <select
                  id="newRole"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className={inputClass}
                >
                  <option value="student">Student</option>
                  <option value="tutor">Tutor</option>
                </select>
              </div>
            )}
            {form.role === "student" && (
              <div>
                <label htmlFor="level" className={labelClass}>
                  Academic level
                </label>
                <select
                  id="level"
                  value={form.academicLevel}
                  onChange={(e) =>
                    setForm({ ...form, academicLevel: e.target.value })
                  }
                  className={inputClass}
                >
                  {["GCE O/L", "GCE A/L", "Other"].map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div className="mt-5 flex flex-wrap gap-3 border-t border-slate-100 pt-4">
            <button type="submit" disabled={busy} className={primaryBtn}>
              {busy && <Spinner />}
              {form.id ? "Save changes" : "Create account"}
            </button>
            <button
              type="button"
              disabled={busy}
              className={secondaryBtn}
              onClick={() => setForm(null)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Search & Role Filter Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-xs">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
            <Icon name="search" className="h-4 w-4" />
          </span>
          <input
            type="search"
            aria-label="Search accounts"
            placeholder="Search by name or email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${inputClass} pl-10`}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            ["all", "All"],
            ["student", "Students"],
            ["tutor", "Tutors"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={role === value}
              onClick={() => setRole(value)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-all motion-reduce:transition-none sm:text-sm ${focusRing} ${
                role === value
                  ? "bg-blue-600 text-white shadow-xs shadow-blue-600/25"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-blue-50/50 hover:text-blue-700"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <section className={cardClass}>
        <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
          <h2 className="text-base font-bold text-slate-900">
            Registered users
          </h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
            {loading ? "..." : visible.length}
          </span>
        </div>

        {loading ? (
          <ListRowSkeleton count={4} />
        ) : visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-200/70">
              <Icon name="search" className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-slate-900">
              No accounts match
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Clear the search or choose another role filter.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {visible.map((u) => {
              const initials =
                u.fullName
                  ?.trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((p) => p[0])
                  .join("")
                  .toUpperCase() || "U";

              return (
                <li
                  key={u.id}
                  className="group flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 transition-all duration-200 hover:border-blue-200 hover:bg-blue-50/20 hover:shadow-md hover:shadow-blue-950/5 motion-reduce:transition-none"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div
                      aria-hidden="true"
                      className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-sm font-extrabold text-blue-700 ring-1 ring-blue-200/60 transition-colors group-hover:bg-blue-600 group-hover:text-white motion-reduce:transition-none"
                    >
                      {initials}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-slate-900">{u.fullName}</p>
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold capitalize text-blue-700 ring-1 ring-blue-200/60">
                          {u.role}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${
                            u.status === "suspended"
                              ? "bg-red-50 text-red-800 ring-red-200"
                              : "bg-emerald-50 text-emerald-800 ring-emerald-200"
                          }`}
                        >
                          {u.status}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-slate-600 sm:text-sm">
                        <span className="inline-flex items-center gap-1.5 break-all">
                          <Icon
                            name="mail"
                            className="h-3.5 w-3.5 shrink-0 text-slate-400"
                          />
                          {u.email}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Icon
                            name="phone"
                            className="h-3.5 w-3.5 shrink-0 text-slate-400"
                          />
                          {u.mobile || "No mobile"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      className={`${linkBtn} text-blue-700 hover:bg-blue-50`}
                      onClick={() => {
                        open({
                          ...EMPTY,
                          ...u,
                          mobile: u.mobile || "",
                          academicLevel: u.academicLevel || "Other",
                        });
                        window.scrollTo({ top: 0 });
                      }}
                    >
                      <Icon name="edit" className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      className={`${linkBtn} text-slate-600 hover:bg-slate-100`}
                      onClick={() =>
                        setConfirm({
                          type: u.status === "suspended" ? "activate" : "suspend",
                          user: u,
                        })
                      }
                    >
                      {u.status === "suspended" ? "Reactivate" : "Suspend"}
                    </button>
                    <button
                      type="button"
                      className={`${linkBtn} text-red-600 hover:bg-red-50`}
                      onClick={() => setConfirm({ type: "delete", user: u })}
                    >
                      <Icon name="trash" className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </DashboardLayout>
  );
}