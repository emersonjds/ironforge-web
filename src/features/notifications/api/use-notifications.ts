"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { NotificationListResponse } from "@/entities/notification";
import {
  getNotifications,
  markNotificationsRead,
} from "@/shared/lib/api/notifications";

const NOTIFICATIONS_KEY = ["coach", "notifications"];

/** Feed do personal, atualizado a cada minuto com a aba visível. */
export function useNotifications() {
  return useQuery({
    queryKey: NOTIFICATIONS_KEY,
    queryFn: getNotifications,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  });
}

/** Marca como lidas com atualização otimista; devolve o feed anterior se a API falhar. */
export function useMarkNotificationsRead(onError: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markNotificationsRead,
    onMutate: async (ids: string[]) => {
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_KEY });
      const previous =
        queryClient.getQueryData<NotificationListResponse>(NOTIFICATIONS_KEY);
      if (previous) {
        const readAt = new Date().toISOString();
        queryClient.setQueryData<NotificationListResponse>(NOTIFICATIONS_KEY, {
          ...previous,
          items: previous.items.map((notification) =>
            ids.includes(notification.id)
              ? { ...notification, readAt }
              : notification,
          ),
          unreadCount: Math.max(0, previous.unreadCount - ids.length),
        });
      }
      return { previous };
    },
    onError: (_error, _ids, context) => {
      if (context?.previous)
        queryClient.setQueryData(NOTIFICATIONS_KEY, context.previous);
      onError();
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
  });
}
