"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateMeasurement } from "@/shared/lib/api/measurements";
import type { UpdateMeasurementInput } from "@/entities/measurement";

export function useUpdateMeasurement(athleteId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateMeasurementInput }) =>
      updateMeasurement(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coach", "measurements", athleteId] }),
  });
}
