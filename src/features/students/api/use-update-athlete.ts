"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AthleteUpdateInput } from "@/entities/athlete";
import { updateAthlete } from "@/shared/lib/api/athletes";

export function useUpdateAthlete(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: AthleteUpdateInput) => updateAthlete(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["athletes"] }),
  });
}
