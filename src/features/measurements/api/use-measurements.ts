"use client";

import { useQuery } from "@tanstack/react-query";
import { getMeasurements } from "@/shared/lib/api/measurements";

/** Histórico de medidas do aluno, mais recente primeiro. */
export function useMeasurements(athleteId: string) {
  return useQuery({
    queryKey: ["coach", "measurements", athleteId],
    queryFn: () => getMeasurements(athleteId),
    enabled: athleteId !== "",
  });
}
