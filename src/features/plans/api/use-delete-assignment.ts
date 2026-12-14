"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteAssignment } from "@/shared/lib/api/assignments";

/** Cancela (soft delete) uma atribuição — o histórico de treino do aluno não é apagado. */
export function useDeleteAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteAssignment(id),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["coach", "assignments"] }),
  });
}
