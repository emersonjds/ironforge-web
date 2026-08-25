"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { suspendAthlete } from "@/shared/lib/api/coach";

export function useSuspendAthlete() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (athleteId: string) => suspendAthlete(athleteId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["coach", "athletes"] });
    },
  });
}
