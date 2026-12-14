import {
  type ExerciseInput,
  ExerciseListResponseSchema,
  ExerciseSchema,
} from "@/entities/exercise";
import { apiDelete, apiGet, apiPatch, apiPost } from "./client";

export interface ExerciseFilters {
  search?: string;
  owner?: "mine" | "catalog";
  baseExerciseId?: string;
  limit?: number;
  offset?: number;
}

/** GET /exercises — usado pelo seletor de "vincular a exercício" (busca + paginação no servidor). */
export function getExercises(filters: ExerciseFilters = {}) {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.owner) params.set("owner", filters.owner);
  if (filters.baseExerciseId)
    params.set("baseExerciseId", filters.baseExerciseId);
  if (filters.limit !== undefined) params.set("limit", String(filters.limit));
  if (filters.offset !== undefined)
    params.set("offset", String(filters.offset));
  const qs = params.toString();
  return apiGet(`/exercises${qs ? `?${qs}` : ""}`, ExerciseListResponseSchema);
}

/** GET /exercises/{id} — resolve o nome de um exercício já selecionado, mesmo fora da página atual. */
export function getExercise(id: string) {
  return apiGet(`/exercises/${id}`, ExerciseSchema);
}

/** POST /exercises — exercício próprio do personal. */
export function createExercise(input: ExerciseInput) {
  return apiPost("/exercises", input, ExerciseSchema);
}

/** PATCH /exercises/{id} — só exercício próprio; global responde 403. */
export function updateExercise(id: string, input: ExerciseInput) {
  return apiPatch(`/exercises/${id}`, input, ExerciseSchema);
}

/** DELETE /exercises/{id} — soft delete, só exercício próprio. */
export function deleteExercise(id: string) {
  return apiDelete(`/exercises/${id}`);
}
