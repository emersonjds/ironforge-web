import { z } from "zod";

// Réplica de ../ironforge-api/docs/openapi.json (GET /notifications, POST /notifications/read).

export const NotificationSchema = z.object({
  id: z.string(),
  type: z.enum(["session_completed"]),
  athleteId: z.string(),
  athleteName: z.string(),
  sessionId: z.string().nullable(),
  sessionEndedAt: z.string().datetime().nullable(),
  sessionNotes: z.string().nullable(),
  readAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
});
export type Notification = z.infer<typeof NotificationSchema>;

/** GET /notifications — feed paginado com o total de não lidas no envelope. */
export const NotificationListResponseSchema = z.object({
  items: z.array(NotificationSchema),
  total: z.number().int(),
  limit: z.number().int(),
  offset: z.number().int(),
  unreadCount: z.number().int(),
});
export type NotificationListResponse = z.infer<
  typeof NotificationListResponseSchema
>;

/** POST /notifications/read */
export const MarkNotificationsReadResponseSchema = z.object({
  updated: z.number().int(),
});
