"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { DietAssignInput, DietAssignment } from "@/entities/diet";
import { assignDietTemplate } from "@/shared/lib/api/diets";

/** Mutation hook para atribuir um template de dieta a um único aluno. */
export function useAssignDiet(templateId: string) {
  const qc = useQueryClient();

  return useMutation<DietAssignment, Error, DietAssignInput>({
    mutationFn: (input) => assignDietTemplate(templateId, input),
    onSuccess: (assignment) => {
      void qc.invalidateQueries({
        queryKey: ["coach", "athlete-diet", assignment.athleteId],
      });
    },
  });
}
