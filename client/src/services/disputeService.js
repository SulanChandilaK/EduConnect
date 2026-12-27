import { apiFetch } from "./api";

/**
 * Reports a problem with an accepted or completed session whose start time has passed.
 * POST /api/disputes
 * Body: { bookingId, description } (description: 1 to 1000 characters)
 * Returns: { id, bookingId, description, status, resolution, createdAt }
 */
export async function createDispute({ bookingId, description }) {
  const data = await apiFetch("/disputes", {
    method: "POST",
    body: {
      bookingId,
      description: description.trim(),
    },
  });
  return data?.dispute ?? data;
}

/**
 * Returns the disputes raised by the logged-in student or tutor, newest first.
 * GET /api/disputes/me
 * Returns: Array<{ id, bookingId, description, status, resolution, createdAt }>
 */
export async function getMyDisputes() {
  const data = await apiFetch("/disputes/me");
  return Array.isArray(data?.disputes) ? data.disputes : [];
}