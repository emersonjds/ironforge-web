"use client";

import { useQuery } from "@tanstack/react-query";
import { getPublicCoachProfile } from "@/shared/lib/api/public-coach";

export function usePublicCoach(slug: string) {
  return useQuery({
    queryKey: ["public-coach", slug],
    queryFn: () => getPublicCoachProfile(slug),
    retry: false,
  });
}
