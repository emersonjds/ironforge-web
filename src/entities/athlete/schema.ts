import { z } from "zod";

// Réplica de ../ironforge-api/docs/openapi.json (schema Athlete e endpoints
// /athletes*). Zod é a fonte; tipos via z.infer<>.

export const GoalSchema = z.enum([
  "hypertrophy",
  "strength",
  "cutting",
  "recomp",
]);
export const ExperienceSchema = z.enum([
  "beginner",
  "intermediate",
  "advanced",
]);
export const AthleteStatusSchema = z.enum([
  "pending",
  "active",
  "suspended",
  "terminated",
]);
export const UnitSystemSchema = z.enum(["kg", "lb"]);

export type Goal = z.infer<typeof GoalSchema>;
export type Experience = z.infer<typeof ExperienceSchema>;
export type AthleteStatus = z.infer<typeof AthleteStatusSchema>;
export type UnitSystem = z.infer<typeof UnitSystemSchema>;

/** GET /athletes, GET /athletes/{id}, PATCH /athletes/{id} response. */
export const AthleteSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  displayName: z.string(),
  avatarUrl: z.string().url().nullable(),
  status: AthleteStatusSchema,
  goal: GoalSchema,
  experienceLevel: ExperienceSchema,
  unitSystem: UnitSystemSchema,
  bodyweightKg: z.number().nullable(),
  restrictions: z.array(z.string()),
  startedAt: z.string().datetime(),
  terminatedAt: z.string().datetime().nullable(),
  phone: z.string().nullable(),
});
export type Athlete = z.infer<typeof AthleteSchema>;

/** GET /athletes — resposta é um array puro, sem envelope de paginação. */
/** GET /athletes envelope — `limit` 1..100 (default 50), `q` matches name or e-mail. */
export const AthletePageSchema = z.object({
  items: z.array(AthleteSchema),
  total: z.number().int().min(0),
});
export type AthletePage = z.infer<typeof AthletePageSchema>;

export interface AthleteFilters {
  status?: AthleteStatus | AthleteStatus[];
  goal?: Goal;
  q?: string;
  limit?: number;
  offset?: number;
}

/** PATCH /athletes/{id} body — todos os campos opcionais; status não é editável aqui. */
export const AthleteUpdateInputSchema = z.object({
  goal: GoalSchema.optional(),
  experienceLevel: ExperienceSchema.optional(),
  unitSystem: UnitSystemSchema.optional(),
  bodyweightKg: z.number().nullable().optional(),
  restrictions: z.array(z.string()).optional(),
  phone: z.string().nullable().optional(),
});
export type AthleteUpdateInput = z.infer<typeof AthleteUpdateInputSchema>;
