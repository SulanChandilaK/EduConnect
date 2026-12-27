import { apiFetch } from "./api";

// Switch to false once the backend has these endpoints:
//   GET /admin/disputes?status=open|resolved        -> { disputes: [] }
//   PATCH /admin/disputes/:id/resolve { resolution } -> { dispute }
const USE_MOCK = false;

let disputes = [
  { id: 1, bookingId: 12, raisedBy: "Kaveen Perera", raisedByRole: "student", description: "The tutor did not join the session.", status: "open", resolution: null, createdAt: "2026-12-22T10:00:00Z" },
  { id: 2, bookingId: 9, raisedBy: "Kasun Perera", raisedByRole: "tutor", description: "The student left after ten minutes and disputes the fee.", status: "open", resolution: null, createdAt: "2026-12-24T14:30:00Z" },
];

const delay = () => new Promise((resolve) => setTimeout(resolve, 300));

export async function getDisputes(status) {
  if (!USE_MOCK) return (await apiFetch(`/admin/disputes?status=${status}`)).disputes;
  await delay();
  return disputes.filter((d) => d.status === status);
}

export async function resolveDispute(id, resolution) {
  if (!USE_MOCK) {
    return (await apiFetch(`/admin/disputes/${id}/resolve`, { method: "PATCH", body: { resolution } })).dispute;
  }
  await delay();
  disputes = disputes.map((d) => (d.id === id ? { ...d, status: "resolved", resolution } : d));
  return disputes.find((d) => d.id === id);
}