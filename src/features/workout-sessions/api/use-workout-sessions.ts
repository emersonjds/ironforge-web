"use client";

import { useQuery } from "@tanstack/react-query";
import { getWorkoutSessions } from "@/shared/lib/api/workout-sessions";

/** Treinos executados pelo aluno, mais recente primeiro. */
export function useWorkoutSessions(athleteId: string) {
  return useQuery({
    queryKey: ["coach", "workout-sessions", athleteId],
    queryFn: () => getWorkoutSessions(athleteId),
    enabled: athleteId !== "",
  });
}
