import { apiFetch } from "./api";

export async function getNotifications() {
  const data = await apiFetch("/notifications");
  return {
    notifications: data?.notifications ?? [],
    unreadCount: Number(data?.unreadCount ?? 0),
  };
}

export async function markNotificationRead(id) {
  const data = await apiFetch(`/notifications/${id}/read`, {
    method: "PATCH",
  });
  return data?.notification;
}

export async function markAllNotificationsRead() {
  return apiFetch("/notifications/read-all", {
    method: "PATCH",
  });
}