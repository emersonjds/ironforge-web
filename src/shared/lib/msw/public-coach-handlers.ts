import { http, HttpResponse } from "msw";
import { API_BASE } from "@/shared/lib/api/client";
import type { PublicCoachProfile } from "@/entities/coach-profile";

// Diretório de perfis públicos por slug — espelha o subconjunto público do
// coach de coach-profile-handlers.ts (sem id/email/maxAthletes/activeAthleteCount).
const directory: Record<string, PublicCoachProfile> = {
  "emerson-coach": {
    displayName: "Emerson Coach",
    avatarUrl: null,
    bio: "Treino musculação há 10 anos. Foco em progressão de carga consistente e técnica segura. Acompanhamento próximo, sem enrolação.",
    cref: "012345-G/SP",
    specialties: ["chest", "back_upper"],
  },
  "bia-fit": {
    displayName: "Bia Fit",
    avatarUrl: null,
    bio: "Especialista em emagrecimento e condicionamento físico feminino. Treinos funcionais adaptados à sua rotina.",
    cref: "098765-G/RJ",
    specialties: ["glutes", "quads"],
  },
};

export const publicCoachHandlers = [
  http.get(`${API_BASE}/coaches/by-slug/:slug`, ({ params }) => {
    const p = directory[String(params.slug)];
    return p ? HttpResponse.json(p) : new HttpResponse(null, { status: 404 });
  }),
];
