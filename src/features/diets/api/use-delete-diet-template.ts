"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteDietTemplate } from "@/shared/lib/api/diets";

export function useDeleteDietTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteDietTemplate(id),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["coach", "diet-templates"] }),
  });
}
