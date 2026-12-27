import { apiFetch } from "./api";

// Switch to false once the backend has these endpoints:
//   GET /admin/refunds?status=pending|approved|rejected -> { refunds: [] }
//   PATCH /admin/refunds/:id { status, note }           -> { refund }
const USE_MOCK = false;

let refunds = [
  { id: 1, bookingId: 14, studentName: "Kaveen Perera", tutorName: "Kasun Perera", amount: 2000, reason: "The session did not take place.", status: "pending", note: null, createdAt: "2026-12-23T09:00:00Z" },
  { id: 2, bookingId: 11, studentName: "Amaya Silva", tutorName: "Nimali Fernando", amount: 2500, reason: "I was charged for a session that was cut short.", status: "pending", note: null, createdAt: "2026-12-25T16:20:00Z" },
];

const delay = () => new Promise((resolve) => setTimeout(resolve, 300));

export async function getRefunds(status) {
  if (!USE_MOCK) return (await apiFetch(`/admin/refunds?status=${status}`)).refunds;
  await delay();
  return refunds.filter((r) => r.status === status);
}

export async function decideRefund(id, status, note) {
  if (!USE_MOCK) return (await apiFetch(`/admin/refunds/${id}`, { method: "PATCH", body: { status, note } })).refund;
  await delay();
  refunds = refunds.map((r) => (r.id === id ? { ...r, status, note } : r));
  return refunds.find((r) => r.id === id);
}