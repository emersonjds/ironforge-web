import { http, HttpResponse } from "msw";
import { API_BASE } from "@/shared/lib/api/client";
import { CoachProfileInputSchema, type CoachProfile } from "@/entities/coach-profile";

const unauthorized = (request: Request) => !request.headers.get("Authorization");

let profile: CoachProfile = {
  userId: "coach_1",
  displayName: "Emerson Coach",
  avatarUrl: null,
  slug: "emerson-coach",
  bio: "Treino musculação há 10 anos. Foco em progressão de carga consistente e técnica segura. Acompanhamento próximo, sem enrolação.",
  cref: "012345-G/SP",
  specialties: ["Hipertrofia", "Força"],
  maxAthletes: 50,
};

export const coachProfileHandlers = [
  http.get(`${API_BASE}/coach/profile`, ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    return HttpResponse.json(profile);
  }),
  http.put(`${API_BASE}/coach/profile`, async ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const parsed = CoachProfileInputSchema.safeParse(await request.json());
    if (!parsed.success) return new HttpResponse(null, { status: 400 });
    profile = { userId: profile.userId, ...parsed.data };
    return HttpResponse.json(profile);
  }),
];
