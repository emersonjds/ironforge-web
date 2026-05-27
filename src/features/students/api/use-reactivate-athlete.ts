"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { reactivateAthlete } from "@/shared/lib/api/coach";

export function useReactivateAthlete() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (athleteId: string) => reactivateAthlete(athleteId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["coach", "athletes"] });
    },
  });
}
