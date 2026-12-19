"use client";

import { useQuery } from "@tanstack/react-query";
import { getCoachDashboard } from "@/shared/lib/api/dashboard";

export function useCoachDashboard() {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return useQuery({
    queryKey: ["coach", "dashboard", timeZone],
    queryFn: () => getCoachDashboard(timeZone),
  });
}
