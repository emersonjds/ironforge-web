"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateDietTemplate } from "@/shared/lib/api/diets";
import type { DietTemplatePatchInput } from "@/entities/diet";

export function useUpdateDietTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: DietTemplatePatchInput }) =>
      updateDietTemplate(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coach", "diet-templates"] }),
  });
}
