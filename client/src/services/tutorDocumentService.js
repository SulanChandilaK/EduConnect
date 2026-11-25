import { API_BASE_URL } from "../config/api";
import { ApiError, apiFetch, getToken } from "./api";

async function documentRequest(path, options = {}) {
  const token = getToken();

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  } catch {
    throw new ApiError(
      "Unable to connect to the server. Check that the backend is running.",
      0
    );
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

  return response;
}

export async function getTutorDocuments() {
  const data = await apiFetch("/tutor-documents");
  return data.documents;
}

export async function uploadTutorDocument(file) {
  const form = new FormData();
  form.append("document", file);

  const response = await documentRequest("/tutor-documents", {
    method: "POST",
    body: form,
  });

  const result = await response.json();
  return result.data.document;
}

export async function deleteTutorDocument(documentId) {
  return apiFetch(`/tutor-documents/${documentId}`, {
    method: "DELETE",
  });
}

export async function downloadTutorDocument(document) {
  const response = await documentRequest(
    `/tutor-documents/${document.id}/download`
  );

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = window.document.createElement("a");

  link.href = url;
  link.download = document.originalFilename;
  window.document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 10000);
}