import { apiFetch } from "./api";
import { MOCK_TUTORS } from "../mocks/tutors";

/**
 * true  = everything works without the backend (data kept in localStorage)
 * false = calls the real endpoints below (once the backend devs build them)
 *
 * Endpoints the backend needs to provide (share this list with them):
 *   GET   /tutors?subject=&level=&maxPrice=&day=   -> verified tutors only
 *   GET   /tutors/:id
 *   GET   /tutors/me/availability   -> { availability: { Monday: ["16:00"] } }
 *   PUT   /tutors/me/availability   -> same shape; must NOT reset verification
 *   POST  /bookings                 -> { tutorId, subject, date, time, note }
 *   GET   /bookings/me              -> bookings of the logged-in student or tutor
 *   PATCH /bookings/:id             -> { status: "accepted" | "declined" }
 *   PATCH /bookings/:id/reschedule  -> { date, time }
 *   PATCH /bookings/:id/reschedule/answer -> { answer: "accepted" | "rejected" }
 *   GET   /bookings/booked-slots?tutorId=&date=   -> ["16:00", ...]
 */
export const USE_MOCK = false;

const PROFILES_KEY = "mock_tutor_profiles";
const BOOKINGS_KEY = "mock_bookings";

const delay = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

const unwrap = (res, key) => res?.[key] ?? res;

export function emptyProfile(user) {
  return {
    id: `u${user.id}`,
    fullName: user.fullName,
    headline: "",
    bio: "",
    subjects: [],
    levels: [],
    hourlyRate: "",
    qualifications: [],
    documents: [],
    availability: {},
    status: "pending",
    rating: 0,
    reviewCount: 0,
  };
}

function allMockTutors() {
  return [...MOCK_TUTORS, ...Object.values(read(PROFILES_KEY, {}))];
}

/* ---------------- Tutors (student side) ---------------- */

export async function getTutors(filters = {}) {
  if (!USE_MOCK) {
    const params = new URLSearchParams(
      Object.entries(filters).filter(([, value]) => value),
    ).toString();
    return unwrap(await apiFetch(`/tutors${params ? `?${params}` : ""}`), "tutors");
  }

  await delay();
  const { subject, level, maxPrice, minRating, day } = filters;

  return allMockTutors()
    .filter((t) => t.status === "verified" && t.subjects.length > 0)
    .filter((t) => !subject || t.subjects.includes(subject))
    .filter((t) => !level || t.levels.includes(level))
    .filter((t) => !maxPrice || Number(t.hourlyRate) <= Number(maxPrice))
    .filter((t) => !minRating || t.rating >= Number(minRating))
    .filter((t) => !day || (t.availability[day] ?? []).length > 0)
    .sort((a, b) => a.hourlyRate - b.hourlyRate);
}

export async function getTutorById(id) {
  if (!USE_MOCK) return unwrap(await apiFetch(`/tutors/${id}`), "tutor");

  await delay();
  const tutor = allMockTutors().find((t) => t.id === id);
  if (!tutor) throw new Error("Tutor not found.");
  return tutor;
}

/* ---------------- Tutor profile (tutor side) ---------------- */

export async function getMyTutorProfile(user) {
  if (!USE_MOCK) return unwrap(await apiFetch("/tutors/me"), "profile");

  await delay(150);
  return read(PROFILES_KEY, {})[user.id] ?? emptyProfile(user);
}

export async function saveMyTutorProfile(user, profile) {
  if (!USE_MOCK) {
    return unwrap(await apiFetch("/tutors/me", { method: "PUT", body: profile }), "profile");
  }

  await delay();
  const profiles = read(PROFILES_KEY, {});
  const saved = {
    ...emptyProfile(user),
    ...profile,
    id: `u${user.id}`,
    fullName: user.fullName,
    status: profiles[user.id]?.status ?? "pending",
  };
  profiles[user.id] = saved;
  write(PROFILES_KEY, profiles);
  return saved;
}

// Demo only: stands in for the admin verifying the tutor (FR12)
export async function simulateApproval(user) {
  await delay(150);
  const profiles = read(PROFILES_KEY, {});
  if (!profiles[user.id]) throw new Error("Save your profile first.");
  profiles[user.id].status = "verified";
  write(PROFILES_KEY, profiles);
  return profiles[user.id];
}

/* ---------------- Availability ---------------- */

export async function getMyAvailability(user) {
  if (!USE_MOCK) return (await apiFetch("/tutors/me/availability")).availability;

  await delay(150);
  return read(PROFILES_KEY, {})[user.id]?.availability ?? {};
}

// `profile` is the real tutor profile; mock mode copies it so students can find this tutor
export async function saveMyAvailability(user, availability, profile) {
  if (!USE_MOCK) {
    const body = { availability };
    return (await apiFetch("/tutors/me/availability", { method: "PUT", body })).availability;
  }

  await delay();
  const profiles = read(PROFILES_KEY, {});
  const offerings = profile?.offerings ?? [];
  profiles[user.id] = {
    ...emptyProfile(user),
    ...profile,
    id: `u${user.id}`,
    fullName: user.fullName,
    subjects: [...new Set(offerings.map((o) => o.subject))],
    levels: [...new Set(offerings.map((o) => o.academicLevel))],
    availability,
  };
  write(PROFILES_KEY, profiles);
  return availability;
}

/* ---------------- Bookings ---------------- */

export async function getBookedSlots(tutorId, date) {
  if (!USE_MOCK) {
    const res = await apiFetch(`/bookings/booked-slots?tutorId=${tutorId}&date=${date}`);
    return unwrap(res, "slots");
  }

  await delay(100);
  return read(BOOKINGS_KEY, [])
    .filter(
      (b) =>
        b.tutorId === tutorId &&
        b.date === date &&
        ["pending", "accepted"].includes(b.status),
    )
    .map((b) => b.time);
}

export async function createBooking(user, { tutor, subject, date, time, note }) {
  if (!USE_MOCK) {
    return unwrap(
      await apiFetch("/bookings", {
        method: "POST",
        body: { tutorId: tutor.id, subject, date, time, note },
      }),
      "booking",
    );
  }

  await delay();
  const bookings = read(BOOKINGS_KEY, []);

  const taken = bookings.some(
    (b) =>
      b.tutorId === tutor.id &&
      b.date === date &&
      b.time === time &&
      ["pending", "accepted"].includes(b.status),
  );
  if (taken) throw new Error("That time slot was just taken. Please choose another.");

  const booking = {
    id: `b${Date.now()}`,
    tutorId: tutor.id,
    tutorName: tutor.fullName,
    studentId: user.id,
    studentName: user.fullName,
    subject,
    date,
    time,
    rescheduleRequest: null,
    note: note || "",
    hourlyRate: tutor.hourlyRate,
    status: "pending",
    isPaid: false,
    canReview: false,
    createdAt: new Date().toISOString(),
  };
  write(BOOKINGS_KEY, [booking, ...bookings]);
  return booking;
}

export async function getMyBookings(user, view = "") {
  if (!USE_MOCK) {
    const query = view ? `?view=${encodeURIComponent(view)}` : "";
    return unwrap(await apiFetch(`/bookings/me${query}`), "bookings");
  }

  await delay(150);
  const bookings = read(BOOKINGS_KEY, []);
  return user.role === "tutor"
    ? bookings.filter((b) => b.tutorId === `u${user.id}`)
    : bookings.filter((b) => b.studentId === user.id);
}

export async function updateBookingStatus(id, status) {
  if (!USE_MOCK) {
    return unwrap(
      await apiFetch(`/bookings/${id}`, { method: "PATCH", body: { status } }),
      "booking",
    );
  }

  await delay(150);
  const bookings = read(BOOKINGS_KEY, []).map((b) =>
    b.id === id ? { ...b, status } : b,
  );
  write(BOOKINGS_KEY, bookings);
  return bookings.find((b) => b.id === id);
}

export async function cancelBooking(id) {
  if (!USE_MOCK) {
    return unwrap(
      await apiFetch(`/bookings/${id}/cancel`, { method: "PATCH" }),
      "booking",
    );
  }

  await delay(150);
  const bookings = read(BOOKINGS_KEY, []).map((b) =>
    b.id === id ? { ...b, status: "cancelled", rescheduleRequest: null } : b,
  );
  write(BOOKINGS_KEY, bookings);
  return bookings.find((b) => b.id === id);
}

export async function completeBooking(id) {
  if (!USE_MOCK) {
    return unwrap(
      await apiFetch(`/bookings/${id}/complete`, { method: "PATCH" }),
      "booking",
    );
  }

  await delay(150);
  const bookings = read(BOOKINGS_KEY, []).map((b) =>
    b.id === id ? { ...b, status: "completed", rescheduleRequest: null } : b,
  );
  write(BOOKINGS_KEY, bookings);
  return bookings.find((b) => b.id === id);
}

export async function requestBookingReschedule(id, { date, time }) {
  if (!USE_MOCK) {
    return unwrap(
      await apiFetch(`/bookings/${id}/reschedule`, {
        method: "PATCH",
        body: { date, time },
      }),
      "booking",
    );
  }

  await delay(150);
  const bookings = read(BOOKINGS_KEY, []).map((b) =>
    b.id === id ? { ...b, rescheduleRequest: { date, time } } : b,
  );
  write(BOOKINGS_KEY, bookings);
  return bookings.find((b) => b.id === id);
}

export async function answerBookingReschedule(id, answer) {
  if (!USE_MOCK) {
    return unwrap(
      await apiFetch(`/bookings/${id}/reschedule/answer`, {
        method: "PATCH",
        body: { answer },
      }),
      "booking",
    );
  }

  await delay(150);
  const bookings = read(BOOKINGS_KEY, []).map((b) => {
    if (b.id !== id) return b;
    if (answer === "accepted" && b.rescheduleRequest) {
      return {
        ...b,
        date: b.rescheduleRequest.date,
        time: b.rescheduleRequest.time,
        rescheduleRequest: null,
      };
    }
    return { ...b, rescheduleRequest: null };
  });
  write(BOOKINGS_KEY, bookings);
  return bookings.find((b) => b.id === id);
}