import { API_BASE_URL } from "../config/api";
import { ApiError, apiFetch, getToken } from "./api";

export async function getApplications(status = "pending") {
  const data = await apiFetch(`/admin/tutor-applications?status=${status}`);
  return data.applications;
}

export async function getApplication(id) {
  const data = await apiFetch(`/admin/tutor-applications/${id}`);
  return data.application;
}

export function approveApplication(id) {
  return apiFetch(`/admin/tutor-applications/${id}/approve`, {
    method: "POST",
  });
}

export function rejectApplication(id, reason) {
  return apiFetch(`/admin/tutor-applications/${id}/reject`, {
    method: "POST",
    body: { reason },
  });
}

export async function downloadApplicationDocument(applicationId, doc) {
  const token = getToken();
  let response;

  try {
    response = await fetch(
      `${API_BASE_URL}/admin/tutor-applications/${applicationId}/documents/${doc.id}/download`,
      { headers: token ? { Authorization: `Bearer ${token}` } : {} }
    );
  } catch {
    throw new ApiError("Unable to connect to the server.", 0);
  }

  if (!response.ok) {
    const result = await response.json().catch(() => null);

    if (response.status === 401 && token) {
      window.dispatchEvent(new Event("auth:expired"));
    }

    throw new ApiError(
      result?.message || "The document request failed.",
      response.status,
      result
    );
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = window.document.createElement("a");

  link.href = url;
  link.download = doc.originalFilename;
  window.document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 10000);
}