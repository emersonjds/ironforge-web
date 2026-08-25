import { ExerciseListResponseSchema } from "@/entities/exercise";
import { apiGet } from "./client";

const TOKEN = "dev-coach"; // TODO(auth): vem da sessão do coach

/** GET /exercises — usado pelo seletor de "vincular a exercício" (busca por nome). */
export function getExercises(search?: string) {
  const qs = search ? `?search=${encodeURIComponent(search)}` : "";
  return apiGet(`/exercises${qs}`, ExerciseListResponseSchema, { token: TOKEN });
}
