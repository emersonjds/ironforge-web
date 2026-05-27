import { z } from "zod";

// Versão simplificada do PlanTemplate para o builder (alinha-se a docs/data-model.md;
// campos ricos como targetRir/restSeconds entram em slices futuros). Zod é a fonte.

export const PlanGoalSchema = z.enum(["hypertrophy", "strength", "cutting", "recomp"]);
export const PlanLevelSchema = z.enum(["beginner", "intermediate", "advanced"]);

export const PlanExerciseSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  sets: z.number().int().min(1),
  repsMin: z.number().int().min(1),
  repsMax: z.number().int().min(1),
});
export type PlanExercise = z.infer<typeof PlanExerciseSchema>;

export const PlanDaySchema = z.object({
  id: z.string(),
  label: z.string().min(1),
  exercises: z.array(PlanExerciseSchema).default([]),
});
export type PlanDay = z.infer<typeof PlanDaySchema>;

export const PlanTemplateSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  weeks: z.number().int().min(1).max(16),
  level: PlanLevelSchema,
  goal: PlanGoalSchema,
  days: z.array(PlanDaySchema).default([]),
});
export type PlanTemplate = z.infer<typeof PlanTemplateSchema>;

/** Item da listagem (GET /coach/plan-templates). */
export const PlanTemplateListItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  weeks: z.number().int(),
  level: PlanLevelSchema,
  goal: PlanGoalSchema,
  dayCount: z.number().int(),
});
export type PlanTemplateListItem = z.infer<typeof PlanTemplateListItemSchema>;

export const PlanTemplateListSchema = z.object({
  items: z.array(PlanTemplateListItemSchema),
});
export type PlanTemplateList = z.infer<typeof PlanTemplateListSchema>;

/** Input de criação/atualização (sem id no create). */
export const PlanTemplateInputSchema = PlanTemplateSchema.omit({ id: true });
export type PlanTemplateInput = z.infer<typeof PlanTemplateInputSchema>;

export const GOAL_LABEL: Record<z.infer<typeof PlanGoalSchema>, string> = {
  hypertrophy: "Hipertrofia",
  strength: "Força",
  cutting: "Cutting",
  recomp: "Recomp",
};
export const LEVEL_LABEL: Record<z.infer<typeof PlanLevelSchema>, string> = {
  beginner: "Iniciante",
  intermediate: "Intermediário",
  advanced: "Avançado",
};
