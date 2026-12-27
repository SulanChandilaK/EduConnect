import { apiFetch } from "./api";

// Switch to false once the backend has this endpoint:
//   GET /admin/reports -> same shape as SAMPLE below
const USE_MOCK = false;

const SAMPLE = {
  users: { students: 42, tutors: 12 },
  bookings: { pending: 6, accepted: 9, completed: 31, declined: 4, cancelled: 5 },
  revenue: 68000,
  commission: 6800,
  tutors: [
    { id: 1, name: "Kasun Perera", sessions: 14, earnings: 25200, rating: 4.7, reviewCount: 9 },
    { id: 2, name: "Nimali Fernando", sessions: 11, earnings: 21780, rating: 4.5, reviewCount: 6 },
    { id: 3, name: "Ruwan Jayasuriya", sessions: 6, earnings: 14220, rating: 0, reviewCount: 0 },
  ],
};

export async function getReports() {
  if (!USE_MOCK) return apiFetch("/admin/reports");
  await new Promise((resolve) => setTimeout(resolve, 300));
  return SAMPLE;
}   