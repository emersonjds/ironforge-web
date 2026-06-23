import { http, HttpResponse } from "msw";
import { API_BASE } from "@/shared/lib/api/client";
import type { PublicCoachProfile } from "@/entities/coach-profile";

// Diretório de perfis públicos por slug — sem userId/maxAthletes (campos privados).
// O emerson-coach espelha os dados de coach-profile-handlers.ts.
const directory: Record<string, PublicCoachProfile> = {
  "emerson-coach": {
    displayName: "Emerson Coach",
    avatarUrl: null,
    slug: "emerson-coach",
    bio: "Treino musculação há 10 anos. Foco em progressão de carga consistente e técnica segura. Acompanhamento próximo, sem enrolação.",
    cref: "012345-G/SP",
    specialties: ["Hipertrofia", "Força"],
  },
  "bia-fit": {
    displayName: "Bia Fit",
    avatarUrl: null,
    slug: "bia-fit",
    bio: "Especialista em emagrecimento e condicionamento físico feminino. Treinos funcionais adaptados à sua rotina.",
    cref: "098765-G/RJ",
    specialties: ["Emagrecimento", "Funcional"],
  },
};

export const publicCoachHandlers = [
  http.get(`${API_BASE}/public/coaches/:slug`, ({ params }) => {
    const p = directory[String(params.slug)];
    return p ? HttpResponse.json(p) : new HttpResponse(null, { status: 404 });
  }),
];
