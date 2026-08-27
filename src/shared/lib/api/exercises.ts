import { ExerciseListResponseSchema, ExerciseSchema } from "@/entities/exercise";
import { apiGet } from "./client";

export interface ExerciseFilters {
  search?: string;
  limit?: number;
  offset?: number;
}

/** GET /exercises — usado pelo seletor de "vincular a exercício" (busca + paginação no servidor). */
export function getExercises(filters: ExerciseFilters = {}) {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.limit !== undefined) params.set("limit", String(filters.limit));
  if (filters.offset !== undefined) params.set("offset", String(filters.offset));
  const qs = params.toString();
  return apiGet(`/exercises${qs ? `?${qs}` : ""}`, ExerciseListResponseSchema);
}

/** GET /exercises/{id} — resolve o nome de um exercício já selecionado, mesmo fora da página atual. */
export function getExercise(id: string) {
  return apiGet(`/exercises/${id}`, ExerciseSchema);
}
