"use client";

import { useQueries } from "@tanstack/react-query";
import { getWorkoutSession } from "@/shared/lib/api/workout-sessions";

/**
 * O número de séries só existe no detalhe de cada sessão — a lista não traz.
 * Busca em paralelo pelas sessões visíveis e conta; a mesma chave de query
 * alimenta o cache que a expansão do detalhe reaproveita.
 */
export function useSessionSetCounts(sessionIds: string[]): Map<string, number> {
  const results = useQueries({
    queries: sessionIds.map((id) => ({
      queryKey: ["coach", "workout-session", id],
      queryFn: () => getWorkoutSession(id),
      staleTime: 60_000,
    })),
  });

  const counts = new Map<string, number>();
  sessionIds.forEach((id, index) => {
    const sets = results[index]?.data?.sets;
    if (sets) counts.set(id, sets.length);
  });

  return counts;
}
