"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateAthlete } from "@/shared/lib/api/athletes";
import type { AthleteUpdateInput } from "@/entities/athlete";

export function useUpdateAthlete(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: AthleteUpdateInput) => updateAthlete(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["athletes"] }),
  });
}
