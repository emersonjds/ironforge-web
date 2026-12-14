import {
  WorkoutSessionDetailSchema,
  WorkoutSessionListResponseSchema,
} from "@/entities/workout-session";
import { apiGet } from "./client";

/** GET /sessions?athleteId= — treinos executados pelo aluno, mais recente primeiro. */
export function getWorkoutSessions(
  athleteId: string,
  { limit = 20, offset = 0 }: { limit?: number; offset?: number } = {},
) {
  const params = new URLSearchParams({
    athleteId,
    limit: String(limit),
    offset: String(offset),
  });
  return apiGet(
    `/sessions?${params.toString()}`,
    WorkoutSessionListResponseSchema,
  );
}

/** GET /sessions/{id} — a sessão com as séries executadas. */
export function getWorkoutSession(id: string) {
  return apiGet(`/sessions/${id}`, WorkoutSessionDetailSchema);
}
