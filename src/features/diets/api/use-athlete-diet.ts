"use client";

import { useQuery } from "@tanstack/react-query";
import { getAthleteDiet } from "@/shared/lib/api/diets";

/** Dieta vigente do aluno. Consumidor trata 404 (ApiError) como "sem dieta atribuída". */
export function useAthleteDiet(athleteId: string) {
  return useQuery({
    queryKey: ["coach", "athlete-diet", athleteId],
    queryFn: () => getAthleteDiet(athleteId),
    enabled: athleteId !== "",
  });
}
