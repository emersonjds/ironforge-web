"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { assignPlan, type AssignPlanInput } from "@/shared/lib/api/coach";

export function useAssignPlan(athleteId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: AssignPlanInput) => assignPlan(athleteId, input),
    onSuccess: () => {
      // Invalida a lista para reflectir hasActivePlan: true + activePlanId no row
      qc.invalidateQueries({ queryKey: ["coach", "athletes"] });
    },
  });
}
