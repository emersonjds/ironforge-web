"use client";

import { useQuery } from "@tanstack/react-query";
import { getAthlete } from "@/shared/lib/api/athletes";

export function useAthlete(id: string) {
  return useQuery({
    queryKey: ["athletes", "detail", id],
    queryFn: () => getAthlete(id),
    enabled: id !== "",
  });
}
