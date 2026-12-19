"use client";

import { useQuery } from "@tanstack/react-query";
import { getCoachRetention } from "@/shared/lib/api/retention";

export function useCoachRetention(inactiveDays: number) {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return useQuery({
    queryKey: ["coach", "retention", inactiveDays, timeZone],
    queryFn: () => getCoachRetention(inactiveDays, timeZone),
  });
}
