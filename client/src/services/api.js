import { API_BASE_URL } from "../config/api";

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export function getToken() {
  return localStorage.getItem("token");
}

export function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

/**
 * One place for every backend call.
 * Usage: const data = await apiFetch("/auth/me");
 *        await apiFetch("/tutors/profile", { method: "PUT", body: {...} });
 * Returns the `data` field of { status: "success", data }.
 */
export async function apiFetch(path, { method = "GET", body, auth = true } = {}) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      "Unable to connect to the server. Please check that the backend is running.",
      0,
    );
  }

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    // Expired or revoked token: tell AuthContext to log the user out
    if (response.status === 401 && auth && token) {
      window.dispatchEvent(new Event("auth:expired"));
    }
    throw new ApiError(
      result?.message || "Something went wrong. Please try again.",
      response.status,
      result,
    );
  }

  return result?.data ?? result;
}
