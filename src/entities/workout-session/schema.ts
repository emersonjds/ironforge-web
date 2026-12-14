import { z } from "zod";

// Réplica de ../ironforge-api/docs/openapi.json (schemas de treino executado,
// endpoints GET /sessions, GET /sessions/{id}).

export const WorkoutSetSchema = z.object({
  id: z.string(),
  sessionId: z.string(),
  exerciseId: z.string(),
  planExerciseId: z.string().nullable(),
  assignedPlanId: z.string().nullable(),
  setIndex: z.number().int(),
  type: z.enum(["warmup", "working", "backoff", "dropset", "myorep"]),
  weight: z.number(),
  reps: z.number().int(),
  rir: z.number().int().nullable(),
  restTakenSeconds: z.number().int().nullable(),
  completedAt: z.string().datetime(),
  notes: z.string().nullable(),
  editedAt: z.string().datetime().nullable(),
  originalWeight: z.number().nullable(),
  version: z.number().int(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type WorkoutSet = z.infer<typeof WorkoutSetSchema>;

/** Sessão sem as séries. */
export const WorkoutSessionSchema = z.object({
  id: z.string(),
  athleteId: z.string(),
  assignedPlanId: z.string().nullable(),
  planDayId: z.string().nullable(),
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime().nullable(),
  bodyweightKg: z.number().nullable(),
  perceivedFatigue: z.number().int().nullable(),
  notes: z.string().nullable(),
  version: z.number().int(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type WorkoutSession = z.infer<typeof WorkoutSessionSchema>;

/** GET /sessions — item da lista com o número de séries não excluídas. */
export const WorkoutSessionListItemSchema = WorkoutSessionSchema.extend({
  setCount: z.number().int().min(0),
});
export type WorkoutSessionListItem = z.infer<
  typeof WorkoutSessionListItemSchema
>;

/** GET /sessions — resposta paginada. */
export const WorkoutSessionListResponseSchema = z.object({
  items: z.array(WorkoutSessionListItemSchema),
  total: z.number().int(),
  limit: z.number().int(),
  offset: z.number().int(),
});
export type WorkoutSessionListResponse = z.infer<
  typeof WorkoutSessionListResponseSchema
>;

/** GET /sessions/{id} — a mesma sessão com as séries. */
export const WorkoutSessionDetailSchema = WorkoutSessionSchema.extend({
  sets: z.array(WorkoutSetSchema),
});
export type WorkoutSessionDetail = z.infer<typeof WorkoutSessionDetailSchema>;
