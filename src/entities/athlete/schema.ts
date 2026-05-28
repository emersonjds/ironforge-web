import { z } from "zod";

// Réplica parcial de docs/data-model.md (enums e o DTO de listagem que o
// painel do personal consome). Zod é a fonte; tipos via z.infer<>.

export const GoalSchema = z.enum(["hypertrophy", "strength", "cutting", "recomp"]);
export const ExperienceSchema = z.enum(["beginner", "intermediate", "advanced"]);
export const RelationStatusSchema = z.enum(["pending", "active", "suspended", "terminated"]);

/** Item da tabela de alunos (GET /coach/athletes). */
export const AthleteListItemSchema = z.object({
  athleteId: z.string(),
  displayName: z.string(),
  avatarUrl: z.string().url().nullable().default(null),
  goal: GoalSchema,
  experienceLevel: ExperienceSchema,
  relationStatus: RelationStatusSchema,
  hasActivePlan: z.boolean(),
  activePlanId: z.string().nullable().default(null),
  lastSessionAt: z.string().datetime().nullable(),
});
export type AthleteListItem = z.infer<typeof AthleteListItemSchema>;

/** Envelope paginado por cursor (ver docs/adr/0006-offline-sync-contract.md). */
export const AthletePageSchema = z.object({
  items: z.array(AthleteListItemSchema),
  nextCursor: z.string().nullable(),
});
export type AthletePage = z.infer<typeof AthletePageSchema>;
