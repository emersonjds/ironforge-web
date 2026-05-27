import { http, HttpResponse } from "msw";
import { API_BASE } from "@/shared/lib/api/client";
import type { AthleteListItem } from "@/entities/athlete";
import { planHandlers } from "./plan-handlers";
import { videoHandlers } from "./video-handlers";
import { coachProfileHandlers } from "./coach-profile-handlers";
import { billingHandlers } from "./billing-handlers";

// Handlers canônicos do contrato — reusados pelo dev (browser worker) e pelos
// testes (node server). Ver docs/superpowers/specs/2026-05-26-students-table-slice1-design.md.

export function makeAthlete(over: Partial<AthleteListItem> = {}): AthleteListItem {
  return {
    athleteId: "ath_1",
    displayName: "Ana Personal",
    avatarUrl: null,
    goal: "hypertrophy",
    experienceLevel: "intermediate",
    relationStatus: "active",
    hasActivePlan: true,
    lastSessionAt: "2026-05-25T18:30:00.000Z",
    ...over,
  };
}

/** Conjunto de alunos de exemplo para o dev (mock no browser). */
export function devAthletes(): AthleteListItem[] {
  return [
    makeAthlete(),
    makeAthlete({
      athleteId: "ath_2",
      displayName: "Bruno Aluno",
      goal: "strength",
      hasActivePlan: false,
      lastSessionAt: null,
    }),
    makeAthlete({
      athleteId: "ath_3",
      displayName: "Carla Inácio",
      goal: "cutting",
      experienceLevel: "beginner",
      hasActivePlan: true,
      lastSessionAt: "2026-05-01T10:00:00.000Z",
    }),
  ];
}

export const handlers = [
  http.get(`${API_BASE}/coach/athletes`, ({ request }) => {
    // multi-tenant: sem token = não autorizado (ver docs/adr/0005-multi-tenant-rls.md)
    if (!request.headers.get("Authorization")) {
      return new HttpResponse(null, { status: 401 });
    }
    return HttpResponse.json({ items: devAthletes(), nextCursor: null });
  }),
  ...planHandlers,
  ...videoHandlers,
  ...coachProfileHandlers,
  ...billingHandlers,
];
