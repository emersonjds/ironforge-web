import { HttpResponse, http } from "msw";
import {
  type CoachProfile,
  CoachProfileInputSchema,
} from "@/entities/coach-profile";
import { API_BASE } from "@/shared/lib/api/client";

const unauthorized = (request: Request) =>
  !request.headers.get("Authorization");

let profile: CoachProfile = {
  id: "coach_1",
  email: "personal@ironforge.test",
  displayName: "Emerson Coach",
  avatarUrl: null,
  slug: "emerson-coach",
  bio: "Treino musculação há 10 anos. Foco em progressão de carga consistente e técnica segura. Acompanhamento próximo, sem enrolação.",
  cref: "012345-G/SP",
  specialties: ["chest", "back_upper"],
  maxAthletes: 50,
  activeAthleteCount: 12,
  createdAt: "2026-01-01T00:00:00.000Z",
};

export const coachProfileHandlers = [
  http.get(`${API_BASE}/coaches/me`, ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    return HttpResponse.json(profile);
  }),
  http.patch(`${API_BASE}/coaches/me`, async ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const parsed = CoachProfileInputSchema.safeParse(await request.json());
    if (!parsed.success) return new HttpResponse(null, { status: 400 });
    profile = { ...profile, ...parsed.data };
    return HttpResponse.json(profile);
  }),
];
