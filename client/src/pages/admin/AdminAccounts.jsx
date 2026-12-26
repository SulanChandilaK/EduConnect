import { useEffect, useState } from "react";
import DashboardLayout from "../../components/dashboard/DashboardLayout";
import ConfirmModal from "../../components/ui/ConfirmModal";
import { ListRowSkeleton, Spinner } from "../../components/ui/Skeleton";
import {
  cardClass, errorBox, inputClass, labelClass, primaryBtn, secondaryBtn, successBox,
} from "../../components/ui/styles";
import { createUser, deleteUser, getUsers, updateUser } from "../../services/adminAccountService";

const EMPTY = { fullName: "", email: "", mobile: "", role: "student", academicLevel: "GCE A/L", password: "" };

const linkBtn = "rounded-lg px-2.5 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-blue-600";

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

  const term = search.trim().toLowerCase();
  const visible = users.filter(
    (u) =>
      u.role !== "admin" &&
      (role === "all" || u.role === role) &&
      `${u.fullName} ${u.email}`.toLowerCase().includes(term),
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
    const ok = await run(async () => {
      if (id) {
        const saved = await updateUser(id, values);
        setUsers((list) => list.map((u) => (u.id === id ? saved : u)));
      } else {
        const saved = await createUser({ ...values, role: form.role, password });
        setUsers((list) => [saved, ...list]);
      }
    }, id ? "Changes saved." : "Account created.");
    if (ok) setForm(null);
  }

  async function handleConfirm() {
    const { type, user } = confirm;
    await run(async () => {
      if (type === "delete") {
        await deleteUser(user.id);
        setUsers((list) => list.filter((u) => u.id !== user.id));
      } else {
        const status = type === "suspend" ? "suspended" : "active";
        const saved = await updateUser(user.id, { status });
        setUsers((list) => list.map((u) => (u.id === user.id ? saved : u)));
      }
    }, { delete: "Account deleted.", suspend: "Account suspended.", activate: "Account reactivated." }[type]);
    setConfirm(null);
  }

  function field(name, label, props) {
    return (
      <div>
        <label htmlFor={name} className={labelClass}>{label}</label>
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

  const verb = { delete: "Delete", suspend: "Suspend", activate: "Reactivate" }[confirm?.type];

  return (
    <DashboardLayout
      title="Accounts"
      subtitle="Manage student and tutor accounts."
      actions={!form && (
        <button type="button" className={primaryBtn} onClick={() => open(EMPTY)}>Add account</button>
      )}
    >
      <ConfirmModal
        open={Boolean(confirm)}
        title={`${verb} this account?`}
        message={confirm && {
          delete: `${confirm.user.fullName}'s account will be removed permanently.`,
          suspend: `${confirm.user.fullName} will not be able to log in until reactivated.`,
          activate: `${confirm.user.fullName} will be able to log in again.`,
        }[confirm.type]}
        confirmLabel={`${verb} account`}
        variant={confirm?.type === "activate" ? "primary" : "danger"}
        busy={busy}
        onConfirm={handleConfirm}
        onCancel={() => setConfirm(null)}
      />

      {error && <p role="alert" className={`${errorBox} mb-5`}>{error}</p>}
      {notice && <p role="status" className={`${successBox} mb-5`}>{notice}</p>}

      {form && (
        <form onSubmit={handleSave} className={`${cardClass} mb-6`}>
          <h2 className="text-lg font-bold">{form.id ? "Edit account" : "New account"}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {field("fullName", "Full name", { maxLength: 150, autoFocus: true })}
            {field("email", "Email address", { type: "email" })}
            {field("mobile", "Mobile number", { type: "tel", maxLength: 20 })}
            {!form.id && field("password", "Temporary password", { type: "password", minLength: 8, autoComplete: "new-password" })}
            {!form.id && (
              <div>
                <label htmlFor="newRole" className={labelClass}>Role</label>
                <select id="newRole" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className={inputClass}>
                  <option value="student">Student</option>
                  <option value="tutor">Tutor</option>
                </select>
              </div>
            )}
            {form.role === "student" && (
              <div>
                <label htmlFor="level" className={labelClass}>Academic level</label>
                <select id="level" value={form.academicLevel} onChange={(e) => setForm({ ...form, academicLevel: e.target.value })} className={inputClass}>
                  {["GCE O/L", "GCE A/L", "Other"].map((l) => <option key={l}>{l}</option>)}
                </select>
              </div>
            )}
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="submit" disabled={busy} className={primaryBtn}>
              {busy && <Spinner />}
              {form.id ? "Save changes" : "Create account"}
            </button>
            <button type="button" disabled={busy} className={secondaryBtn} onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <input
          type="search"
          aria-label="Search accounts"
          placeholder="Search by name or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={`${inputClass} sm:max-w-xs`}
        />
        <div className="flex gap-2">
          {[["all", "All"], ["student", "Students"], ["tutor", "Tutors"]].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={role === value}
              onClick={() => setRole(value)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                role === value ? "bg-blue-600 text-white shadow-xs" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <section className={cardClass}>
        {loading ? (
          <ListRowSkeleton count={4} />
        ) : visible.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-6 text-sm text-slate-600">
            No accounts match. Clear the search or choose another role.
          </p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {visible.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <p className="font-bold text-slate-900">{u.fullName}</p>
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-bold capitalize text-blue-700">{u.role}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${
                      u.status === "suspended" ? "bg-red-50 text-red-800 ring-red-200" : "bg-green-50 text-green-800 ring-green-200"
                    }`}>{u.status}</span>
                  </div>
                  <p className="mt-1 break-all text-sm text-slate-600">{u.email}, {u.mobile || "no mobile"}</p>
                </div>
                <div className="flex gap-1">
                  <button type="button" className={`${linkBtn} text-blue-700 hover:bg-blue-50`} onClick={() => { open({ ...EMPTY, ...u, mobile: u.mobile || "", academicLevel: u.academicLevel || "Other" }); window.scrollTo({ top: 0 }); }}>Edit</button>
                  <button type="button" className={`${linkBtn} text-slate-600 hover:bg-slate-100`} onClick={() => setConfirm({ type: u.status === "suspended" ? "activate" : "suspend", user: u })}>
                    {u.status === "suspended" ? "Reactivate" : "Suspend"}
                  </button>
                  <button type="button" className={`${linkBtn} text-red-600 hover:bg-red-50`} onClick={() => setConfirm({ type: "delete", user: u })}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </DashboardLayout>
  );
}