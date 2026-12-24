import { apiFetch } from "./api";

export async function createReview({ bookingId, rating, comment = "" }) {
  const data = await apiFetch("/reviews", {
    method: "POST",
    body: {
      bookingId: Number(bookingId),
      rating: Number(rating),
      comment: comment.trim(),
    },
  });
  return data?.review;
}

export async function getTutorReviews(tutorId, { page = 1, limit = 5 } = {}) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  return apiFetch(`/tutors/${tutorId}/reviews?${params.toString()}`);
}