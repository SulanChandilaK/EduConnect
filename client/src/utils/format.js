export function todayISO() {
  // YYYY-MM-DD in the user's local time zone
  return new Date().toLocaleDateString("en-CA");
}

export function weekdayOf(dateISO) {
  return new Date(`${dateISO}T00:00:00`).toLocaleDateString("en-US", {
    weekday: "long",
  });
}

export function formatDate(dateISO) {
  return new Date(`${dateISO}T00:00:00`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatTime(time) {
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function formatLKR(amount) {
  return `LKR ${Number(amount).toLocaleString("en-LK")}`;
}
