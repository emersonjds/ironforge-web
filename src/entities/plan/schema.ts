import { z } from "zod";

// Contrato real (ironforge-api/docs/openapi.json) — plan-templates + assignment.
// Zod é a fonte; tipos via z.infer<>.

export const PlanGoalSchema = z.enum([
  "hypertrophy",
  "strength",
  "cutting",
  "recomp",
]);
export const PlanLevelSchema = z.enum(["beginner", "intermediate", "advanced"]);

export const TemplateExerciseSchema = z.object({
  id: z.string(),
  exerciseId: z.string(),
  order: z.number().int(),
  targetSets: z.number().int().min(1),
  repRangeMin: z.number().int().min(1),
  repRangeMax: z.number().int().min(1),
  restSeconds: z.number().int().min(0),
  targetRir: z.number().int(),
  isSupersetWith: z.string().nullable(),
  coachNote: z.string().nullable(),
});
export type TemplateExercise = z.infer<typeof TemplateExerciseSchema>;

export const PlanDaySchema = z.object({
  id: z.string(),
  slotLabel: z.string().min(1),
  slotIndex: z.number().int(),
  name: z.string().min(1),
  targetDaysOfWeek: z.array(z.number().int()).default([]),
  exercises: z.array(TemplateExerciseSchema).default([]),
});
export type PlanDay = z.infer<typeof PlanDaySchema>;

export const PlanTemplateSchema = z.object({
  id: z.string(),
  coachId: z.string(),
  name: z.string().min(1),
  weeks: z.number().int().min(1),
  targetLevel: PlanLevelSchema,
  targetGoal: PlanGoalSchema,
  description: z.string().nullable(),
  days: z.array(PlanDaySchema).default([]),
  version: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type PlanTemplate = z.infer<typeof PlanTemplateSchema>;

/** Envelope paginado (GET /plan-templates). */
export const PlanTemplateListSchema = z.object({
  items: z.array(PlanTemplateSchema),
  total: z.number().int(),
  limit: z.number().int(),
  offset: z.number().int(),
});
export type PlanTemplateList = z.infer<typeof PlanTemplateListSchema>;

export const PlanTemplateFiltersSchema = z.object({
  targetLevel: PlanLevelSchema.optional(),
  targetGoal: PlanGoalSchema.optional(),
  search: z.string().optional(),
  limit: z.number().int().optional(),
  offset: z.number().int().optional(),
});
export type PlanTemplateFilters = z.infer<typeof PlanTemplateFiltersSchema>;

/** Corpo de exercício no create/update — server atribui `id`. */
export const TemplateExerciseInputSchema = z.object({
  exerciseId: z.string().min(1),
  order: z.number().int(),
  targetSets: z.number().int().min(1),
  repRangeMin: z.number().int().min(1),
  repRangeMax: z.number().int().min(1),
  restSeconds: z.number().int().min(0),
  targetRir: z.number().int(),
  isSupersetWith: z.string().nullable().optional(),
  coachNote: z.string().nullable().optional(),
});
export type TemplateExerciseInput = z.infer<typeof TemplateExerciseInputSchema>;

export const PlanDayInputSchema = z.object({
  slotLabel: z.string().min(1),
  slotIndex: z.number().int(),
  name: z.string().min(1),
  targetDaysOfWeek: z.array(z.number().int()).optional(),
  exercises: z.array(TemplateExerciseInputSchema).optional(),
});
export type PlanDayInput = z.infer<typeof PlanDayInputSchema>;

/** Corpo de POST /plan-templates (create). */
export const PlanTemplateInputSchema = z.object({
  name: z.string().min(1),
  weeks: z.number().int().min(1),
  targetLevel: PlanLevelSchema.optional(),
  targetGoal: PlanGoalSchema.optional(),
  description: z.string().nullable().optional(),
  days: z.array(PlanDayInputSchema).optional(),
});
export type PlanTemplateInput = z.infer<typeof PlanTemplateInputSchema>;

/** Corpo de PATCH /plan-templates/{id} — mesmo shape do create, tudo opcional. */
export const PlanTemplatePatchSchema = PlanTemplateInputSchema.partial();
export type PlanTemplatePatchInput = z.infer<typeof PlanTemplatePatchSchema>;

// ─── Assignment (POST .../assign e .../bulk-assign) ────────────────────────

export const AssignmentStatusSchema = z.enum([
  "active",
  "paused",
  "completed",
  "archived",
]);
export const WeekVisibilitySchema = z.enum([
  "current_only",
  "current_and_next",
  "all",
]);

export const WeekConfigSchema = z.object({
  weekNumber: z.number().int(),
  volumeMultiplier: z.number().optional(),
  rir: z.number().int().nullable().optional(),
  intensityNote: z.string().nullable().optional(),
});
export type WeekConfig = z.infer<typeof WeekConfigSchema>;

export const AssignmentSchema = z.object({
  id: z.string(),
  athleteId: z.string(),
  coachId: z.string().nullable(),
  templateId: z.string().nullable(),
  name: z.string(),
  weeks: z.number().int(),
  startDate: z.string(),
  status: AssignmentStatusSchema,
  days: z.array(PlanDaySchema),
  weekConfigs: z.array(WeekConfigSchema),
  weekVisibility: WeekVisibilitySchema,
  coachNotes: z.string().nullable(),
  version: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Assignment = z.infer<typeof AssignmentSchema>;

/** Corpo de POST /plan-templates/{id}/assign (um único aluno). */
export const AssignInputSchema = z.object({
  athleteId: z.string().min(1),
  startDate: z.string().min(1),
  coachNotes: z.string().nullable().optional(),
  weekConfigs: z.array(WeekConfigSchema).optional(),
});
export type AssignInput = z.infer<typeof AssignInputSchema>;

/** Corpo de POST /plan-templates/{id}/bulk-assign (vários alunos). */
export const BulkAssignInputSchema = z.object({
  athleteIds: z.array(z.string().min(1)).min(1),
  startDate: z.string().min(1),
  coachNotes: z.string().nullable().optional(),
  weekConfigs: z.array(WeekConfigSchema).optional(),
});
export type BulkAssignInput = z.infer<typeof BulkAssignInputSchema>;

export const BulkAssignResponseSchema = z.object({
  items: z.array(AssignmentSchema),
});
export type BulkAssignResponse = z.infer<typeof BulkAssignResponseSchema>;

/** Envelope paginado (GET /assignments). */
export const AssignmentListSchema = z.object({
  items: z.array(AssignmentSchema),
  total: z.number().int(),
  limit: z.number().int(),
  offset: z.number().int(),
});
export type AssignmentList = z.infer<typeof AssignmentListSchema>;

export const AssignmentFiltersSchema = z.object({
  athleteId: z.string().optional(),
  status: AssignmentStatusSchema.optional(),
  limit: z.number().int().optional(),
  offset: z.number().int().optional(),
});
export type AssignmentFilters = z.infer<typeof AssignmentFiltersSchema>;

/** Corpo de PATCH /assignments/{id} — o snapshot de dias (`days`) não é editável aqui. */
export const AssignmentUpdateInputSchema = z.object({
  status: AssignmentStatusSchema.optional(),
  coachNotes: z.string().max(2000).nullable().optional(),
  weekVisibility: WeekVisibilitySchema.optional(),
  weekConfigs: z.array(WeekConfigSchema).optional(),
});
export type AssignmentUpdateInput = z.infer<typeof AssignmentUpdateInputSchema>;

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
