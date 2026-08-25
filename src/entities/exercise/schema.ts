import { z } from "zod";

// Recorte mínimo do catálogo de exercícios (ironforge-api/src/modules/exercises)
// — só o que o seletor de "vincular demo" precisa. Zod ignora os demais campos
// da resposta (primaryMuscle, equipment, etc.) por padrão.
export const ExerciseSchema = z.object({
  id: z.string(),
  name: z.string(),
});
export type Exercise = z.infer<typeof ExerciseSchema>;

export const ExerciseListResponseSchema = z.object({
  items: z.array(ExerciseSchema),
  total: z.number().int().min(0),
  limit: z.number().int().positive(),
  offset: z.number().int().min(0),
});
export type ExerciseListResponse = z.infer<typeof ExerciseListResponseSchema>;
