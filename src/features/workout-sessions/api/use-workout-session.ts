"use client";

import { useQuery } from "@tanstack/react-query";
import { getWorkoutSession } from "@/shared/lib/api/workout-sessions";

/** Detalhe de uma sessão com as séries — buscado só quando o personal abre. */
export function useWorkoutSession(sessionId: string, enabled = true) {
  return useQuery({
    queryKey: ["coach", "workout-session", sessionId],
    queryFn: () => getWorkoutSession(sessionId),
    enabled: enabled && sessionId !== "",
  });
}
