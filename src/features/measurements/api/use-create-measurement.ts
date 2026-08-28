"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createMeasurement } from "@/shared/lib/api/measurements";
import type { CreateMeasurementInput } from "@/entities/measurement";

export function useCreateMeasurement(athleteId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateMeasurementInput) => createMeasurement(athleteId, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coach", "measurements", athleteId] }),
  });
}
