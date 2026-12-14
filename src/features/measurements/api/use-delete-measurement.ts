"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteMeasurement } from "@/shared/lib/api/measurements";

export function useDeleteMeasurement(athleteId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteMeasurement(id),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["coach", "measurements", athleteId] }),
  });
}
