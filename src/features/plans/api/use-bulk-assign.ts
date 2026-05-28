"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { bulkAssignPlan, type BulkAssignInput, type BulkAssignResponse } from "@/shared/lib/api/plans";

export type { BulkAssignResponse };

/**
 * Mutation hook para bulk-assign de um template de treino a vários alunos.
 * Ao concluir com sucesso, invalida ["coach", "athletes"] para refletir os
 * planos recém-atribuídos na tabela de alunos.
 */
export function useBulkAssign(templateId: string) {
  const qc = useQueryClient();

  return useMutation<BulkAssignResponse, Error, BulkAssignInput>({
    mutationFn: (input) => bulkAssignPlan(templateId, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["coach", "athletes"] });
    },
  });
}
