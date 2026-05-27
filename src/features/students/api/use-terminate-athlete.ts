"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { terminateAthlete } from "@/shared/lib/api/coach";

export function useTerminateAthlete() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (athleteId: string) => terminateAthlete(athleteId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["coach", "athletes"] });
    },
  });
}
