import { apiFetch } from "./api";

/**
 * Fetches visible subjects and academic levels for dropdowns.
 * Public endpoint (no auth token required).
 * GET /api/catalogue
 * Returns: { subjects: Array<{ id, name }>, levels: Array<{ id, name }> }
 */
export async function getCatalogue() {
  const data = await apiFetch("/catalogue", { auth: false });
  return {
    subjects: Array.isArray(data?.subjects) ? data.subjects : [],
    levels: Array.isArray(data?.levels) ? data.levels : [],
  };
}