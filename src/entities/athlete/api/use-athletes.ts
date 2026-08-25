"use client";

import { useQuery } from "@tanstack/react-query";
import { getAthletes } from "@/shared/lib/api/athletes";
import type { AthleteStatus } from "../schema";

export function useAthletes(status?: AthleteStatus) {
  return useQuery({
    queryKey: ["athletes", status ?? "all"],
    queryFn: () => getAthletes(status),
  });
}
