"use client";

import { useQuery } from "@tanstack/react-query";
import { getDietTemplates } from "@/shared/lib/api/diets";

export function useDietTemplates() {
  return useQuery({
    queryKey: ["coach", "diet-templates"],
    queryFn: () => getDietTemplates(),
  });
}
