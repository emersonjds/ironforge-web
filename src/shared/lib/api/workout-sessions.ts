import {
  WorkoutSessionListResponseSchema,
  WorkoutSessionDetailSchema,
} from "@/entities/workout-session";
import { apiGet } from "./client";

/** GET /sessions?athleteId= — treinos executados pelo aluno, mais recente primeiro. */
export function getWorkoutSessions(athleteId: string, limit = 20) {
  const params = new URLSearchParams({ athleteId, limit: String(limit) });
  return apiGet(`/sessions?${params.toString()}`, WorkoutSessionListResponseSchema);
}

/** GET /sessions/{id} — a sessão com as séries executadas. */
export function getWorkoutSession(id: string) {
  return apiGet(`/sessions/${id}`, WorkoutSessionDetailSchema);
}
