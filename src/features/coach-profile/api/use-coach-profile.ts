"use client";

import { useQuery } from "@tanstack/react-query";
import { getCoachProfile } from "@/shared/lib/api/coach-profile";

export function useCoachProfile() {
  return useQuery({ queryKey: ["coach", "profile"], queryFn: getCoachProfile });
}
