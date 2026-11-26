import { apiFetch } from "./api";

export function toTutorDraft(profile) {
  return {
    headline: profile.headline,
    bio: profile.bio,
    hourlyRate: Number(profile.hourlyRate),
    qualifications: [...profile.qualifications],
    offerings: profile.offerings.map(({ subject, academicLevel }) => ({
      subject,
      academicLevel,
    })),
  };
}

export async function getTutorProfile() {
  const data = await apiFetch("/tutors/me");
  return data.profile;
}

export async function saveTutorProfile(profile) {
  const data = await apiFetch("/tutors/me", {
    method: "PUT",
    body: toTutorDraft(profile),
  });

  return data.profile;
}

export async function submitTutorApplication() {
  return apiFetch("/tutors/me/submit", { method: "POST" });
}