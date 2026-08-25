"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { assignPlanTemplate } from "@/shared/lib/api/plans";
import type { AssignInput, Assignment } from "@/entities/plan";

/** Mutation hook para atribuir um template de treino a um único aluno. */
export function useAssign(templateId: string) {
  const qc = useQueryClient();

  return useMutation<Assignment, Error, AssignInput>({
    mutationFn: (input) => assignPlanTemplate(templateId, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["coach", "athletes"] });
    },
  });
}
