"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { DietTemplateInput } from "@/entities/diet";
import { createDietTemplate } from "@/shared/lib/api/diets";

export function useCreateDietTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: DietTemplateInput) => createDietTemplate(input),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["coach", "diet-templates"] }),
  });
}
