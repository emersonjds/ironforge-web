"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { bulkAssignDietTemplate } from "@/shared/lib/api/diets";
import type { DietBulkAssignInput, DietBulkAssignResponse } from "@/entities/diet";

/** Mutation hook para bulk-assign de um template de dieta a vários alunos. */
export function useBulkAssignDiet(templateId: string) {
  const qc = useQueryClient();

  return useMutation<DietBulkAssignResponse, Error, DietBulkAssignInput>({
    mutationFn: (input) => bulkAssignDietTemplate(templateId, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["coach", "athlete-diet"] });
    },
  });
}
