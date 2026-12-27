import { apiFetch } from "./api";

// Switch to false once the backend has these endpoints:
//   GET /admin/users          POST /admin/users
//   PATCH /admin/users/:id    DELETE /admin/users/:id
const USE_MOCK = false;

let users = [
  { id: 1, fullName: "Kasun Perera", email: "kasun@example.com", mobile: "0771234567", role: "student", academicLevel: "GCE A/L", status: "active" },
  { id: 2, fullName: "Nimali Fernando", email: "nimali@example.com", mobile: "0719876543", role: "tutor", academicLevel: "", status: "active" },
  { id: 3, fullName: "Amaya Silva", email: "amaya@example.com", mobile: "0765554433", role: "student", academicLevel: "GCE O/L", status: "suspended" },
];

const delay = () => new Promise((resolve) => setTimeout(resolve, 300));

function checkEmail(email, id) {
  if (users.some((u) => u.id !== id && u.email.toLowerCase() === email.toLowerCase())) {
    throw new Error("An account with this email already exists.");
  }
}

export async function getUsers() {
  if (!USE_MOCK) return (await apiFetch("/admin/users")).users;
  await delay();
  return [...users];
}

export async function createUser(values) {
  if (!USE_MOCK) return (await apiFetch("/admin/users", { method: "POST", body: values })).user;
  await delay();
  checkEmail(values.email);
  const { password, ...details } = values; // never keep the password on the client
  const user = { ...details, id: Date.now(), status: "active" };
  users = [user, ...users];
  return user;
}

export async function updateUser(id, changes) {
  if (!USE_MOCK) return (await apiFetch(`/admin/users/${id}`, { method: "PATCH", body: changes })).user;
  await delay();
  if (changes.email) checkEmail(changes.email, id);
  users = users.map((u) => (u.id === id ? { ...u, ...changes } : u));
  return users.find((u) => u.id === id);
}

export async function deleteUser(id) {
  if (!USE_MOCK) return apiFetch(`/admin/users/${id}`, { method: "DELETE" });
  await delay();
  users = users.filter((u) => u.id !== id);
}