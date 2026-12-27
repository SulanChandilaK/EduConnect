import { apiFetch } from "./api";

// Switch to false once the backend has these endpoints:
//   GET /admin/settings -> { subjects: [], levels: [], commissionRate }
//   POST /admin/:type   PATCH /admin/:type/:id   (type = subjects | levels)
//   PUT /admin/commission
const USE_MOCK = false;

const item = (id, name) => ({ id, name, isActive: true });
let data = {
  subjects: ["Combined Maths", "Physics", "Chemistry", "Biology", "ICT", "Commerce", "Mathematics", "Science", "English"].map((n, i) => item(i + 1, n)),
  levels: [item(1, "GCE O/L"), item(2, "GCE A/L")],
  commissionRate: 10,
};

const delay = () => new Promise((resolve) => setTimeout(resolve, 300));

export async function getSettings() {
  if (!USE_MOCK) return apiFetch("/admin/settings");
  await delay();
  return { ...data };
}

export async function addItem(type, name) {
  if (!USE_MOCK) return (await apiFetch(`/admin/${type}`, { method: "POST", body: { name } })).item;
  await delay();
  if (data[type].some((i) => i.name.toLowerCase() === name.toLowerCase())) {
    throw new Error(`"${name}" is already in the list.`);
  }
  const created = item(Date.now(), name);
  data = { ...data, [type]: [...data[type], created] };
  return created;
}

export async function setItemActive(type, id, isActive) {
  if (!USE_MOCK) return (await apiFetch(`/admin/${type}/${id}`, { method: "PATCH", body: { isActive } })).item;
  await delay();
  data = { ...data, [type]: data[type].map((i) => (i.id === id ? { ...i, isActive } : i)) };
  return data[type].find((i) => i.id === id);
}

export async function saveCommission(commissionRate) {
  if (!USE_MOCK) return apiFetch("/admin/commission", { method: "PUT", body: { commissionRate } });
  await delay();
  data = { ...data, commissionRate };
}