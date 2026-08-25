"use client";

import { useQuery } from "@tanstack/react-query";
import { getExerciseDemos } from "@/shared/lib/api/video";

/** Demos já vinculados a um exercício — usado para mostrar quem é a principal antes de trocar. */
export function useExerciseDemos(exerciseId: string | null) {
  return useQuery({
    queryKey: ["exercise-demos", exerciseId],
    queryFn: () => getExerciseDemos(exerciseId as string),
    enabled: exerciseId !== null,
  });
}
