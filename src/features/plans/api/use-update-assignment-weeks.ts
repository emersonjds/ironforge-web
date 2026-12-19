"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { WeekConfig } from "@/entities/plan";
import { updateAssignment } from "@/shared/lib/api/assignments";

export function useUpdateAssignmentWeeks() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      weekConfigs,
    }: {
      id: string;
      weekConfigs: WeekConfig[];
    }) => updateAssignment(id, { weekConfigs }),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["coach", "assignments"] }),
  });
}
