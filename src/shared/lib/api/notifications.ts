import {
  MarkNotificationsReadResponseSchema,
  NotificationListResponseSchema,
} from "@/entities/notification";
import { apiGet, apiPost } from "./client";

/** GET /notifications — feed do personal, mais recente primeiro. */
export function getNotifications() {
  return apiGet("/notifications", NotificationListResponseSchema);
}

/** POST /notifications/read — marca as notificações informadas como lidas. */
export function markNotificationsRead(ids: string[]) {
  return apiPost(
    "/notifications/read",
    { ids },
    MarkNotificationsReadResponseSchema,
  );
}
