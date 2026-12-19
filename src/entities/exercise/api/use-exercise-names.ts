"use client";

import { useQueries } from "@tanstack/react-query";
import { getExercise } from "@/shared/lib/api/exercises";

/** Resolve exercise names by id, one cached GET /exercises/{id} per id. */
export function useExerciseNames(ids: string[]): Map<string, string> {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  const results = useQueries({
    queries: unique.map((id) => ({
      queryKey: ["exercise", id],
      queryFn: () => getExercise(id),
      staleTime: Infinity,
    })),
  });
  const map = new Map<string, string>();
  unique.forEach((id, index) => {
    const name = results[index]?.data?.name;
    if (name) map.set(id, name);
  });
  return map;
}
