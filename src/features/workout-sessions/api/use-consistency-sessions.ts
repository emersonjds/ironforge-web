"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { weeksRangeEndingNow } from "@/entities/workout-session";
import { getWorkoutSessions } from "@/shared/lib/api/workout-sessions";

export const CONSISTENCY_WEEKS = 26;

/** Sessões do aluno nas últimas 26 semanas, numa chamada só. */
export function useConsistencySessions(athleteId: string) {
  const [{ from, to }] = useState(() => weeksRangeEndingNow(CONSISTENCY_WEEKS));
  return useQuery({
    queryKey: ["coach", "workout-sessions", athleteId, "consistency", from, to],
    queryFn: async () =>
      (await getWorkoutSessions(athleteId, { from, to, limit: 200 })).items,
    enabled: athleteId !== "",
  });
}
