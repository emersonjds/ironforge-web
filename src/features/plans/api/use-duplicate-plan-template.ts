"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import type { PlanTemplate, PlanTemplateInput } from "@/entities/plan";
import { createPlanTemplate, getPlanTemplate } from "@/shared/lib/api/plans";

const toCopyInput = (template: PlanTemplate): PlanTemplateInput => ({
  name: `${template.name} (cópia)`,
  weeks: template.weeks,
  targetLevel: template.targetLevel,
  targetGoal: template.targetGoal,
  description: template.description,
  days: template.days.map((day) => ({
    slotLabel: day.slotLabel,
    slotIndex: day.slotIndex,
    name: day.name,
    targetDaysOfWeek: day.targetDaysOfWeek,
    exercises: day.exercises.map((exercise) => ({
      exerciseId: exercise.exerciseId,
      order: exercise.order,
      targetSets: exercise.targetSets,
      repRangeMin: exercise.repRangeMin,
      repRangeMax: exercise.repRangeMax,
      restSeconds: exercise.restSeconds,
      targetRir: exercise.targetRir,
      isSupersetWith: exercise.isSupersetWith,
      coachNote: exercise.coachNote,
    })),
  })),
});

export function useDuplicatePlanTemplate() {
  const qc = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: async (templateId: string) =>
      createPlanTemplate(toCopyInput(await getPlanTemplate(templateId))),
    onSuccess: (copy) => {
      void qc.invalidateQueries({ queryKey: ["coach", "plan-templates"] });
      router.push(`/plans/builder?id=${copy.id}`);
    },
  });
}
