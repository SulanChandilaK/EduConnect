import { apiFetch } from "./api";

export function requestReschedule(bookingId, date, time) {
  return apiFetch(`/bookings/${bookingId}/reschedule`, { method: "PATCH", body: { date, time } });
}

export function answerReschedule(bookingId, answer) {
  return apiFetch(`/bookings/${bookingId}/reschedule/answer`, { method: "PATCH", body: { answer } });
}