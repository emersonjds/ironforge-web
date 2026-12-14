import { HttpResponse, http } from "msw";
import { z } from "zod";
import type { Notification } from "@/entities/notification";
import { API_BASE } from "@/shared/lib/api/client";

export const MarkReadBodySchema = z.object({
  ids: z.array(z.string()).min(1).optional(),
});

const HOUR_MS = 60 * 60 * 1000;

function ago(ms: number): string {
  return new Date(Date.now() - ms).toISOString();
}

function seedNotifications(): Notification[] {
  return [
    {
      id: "00000000-0000-4000-8000-000000000001",
      type: "session_completed",
      athleteId: "ath_1",
      athleteName: "Ana Souza",
      sessionId: "s1",
      sessionEndedAt: ago(HOUR_MS),
      sessionNotes:
        "Senti o joelho no agachamento, reduzi a carga na última série.",
      readAt: null,
      createdAt: ago(HOUR_MS),
    },
    {
      id: "00000000-0000-4000-8000-000000000002",
      type: "session_completed",
      athleteId: "ath_1",
      athleteName: "Ana Souza",
      sessionId: "s2",
      sessionEndedAt: ago(26 * HOUR_MS),
      sessionNotes: null,
      readAt: ago(20 * HOUR_MS),
      createdAt: ago(26 * HOUR_MS),
    },
  ];
}

let notifications = seedNotifications();

export function resetNotifications(): void {
  notifications = seedNotifications();
}

export const notificationHandlers = [
  http.get(`${API_BASE}/notifications`, () =>
    HttpResponse.json({
      items: notifications,
      total: notifications.length,
      limit: 50,
      offset: 0,
      unreadCount: notifications.filter(
        (notification) => notification.readAt === null,
      ).length,
    }),
  ),
  http.post(`${API_BASE}/notifications/read`, async ({ request }) => {
    const body = MarkReadBodySchema.parse(await request.json());
    const readAt = new Date().toISOString();
    let updated = 0;
    notifications = notifications.map((notification) => {
      const target =
        body.ids === undefined || body.ids.includes(notification.id);
      if (!target || notification.readAt !== null) return notification;
      updated += 1;
      return { ...notification, readAt };
    });
    return HttpResponse.json({ updated });
  }),
];
