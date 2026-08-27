"use client";

import { useQuery } from "@tanstack/react-query";
import { getExercises } from "@/shared/lib/api/exercises";

/** Busca do catálogo de exercícios para o combobox de vínculo (§4 da spec de UX). */
export function useExercises(search: string) {
  return useQuery({
    queryKey: ["exercises", search],
    queryFn: () => getExercises({ search: search || undefined }),
    placeholderData: (previous) => previous,
  });
}
