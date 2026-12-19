import { HttpResponse, http } from "msw";
import type { Athlete } from "@/entities/athlete";
import { AthleteUpdateInputSchema } from "@/entities/athlete";
import type {
  CreateInvitationResponse,
  Invitation,
} from "@/entities/invitation";
import { CreateInvitationInputSchema } from "@/entities/invitation";
import { API_BASE } from "@/shared/lib/api/client";
import { authHandlers } from "./auth-handlers";
import { coachProfileHandlers } from "./coach-profile-handlers";
import { dashboardHandlers } from "./dashboard-handlers";
import { dietHandlers } from "./diet-handlers";
import { exerciseHandlers } from "./exercise-handlers";
import { loadHistoryHandlers } from "./load-history-handlers";
import { measurementHandlers } from "./measurement-handlers";
import { notificationHandlers } from "./notification-handlers";
import { planHandlers } from "./plan-handlers";
import { publicCoachHandlers } from "./public-coach-handlers";
import { retentionHandlers } from "./retention-handlers";
import { videoHandlers } from "./video-handlers";
import { workoutSessionHandlers } from "./workout-session-handlers";

// Handlers canônicos do contrato real (../ironforge-api/docs/openapi.json) —
// reusados pelo dev (browser worker) e pelos testes (node server).

function errorBody(code: string, message: string) {
  return { error: { code, message, details: {} } };
}

function unauthorized(request: Request): boolean {
  return !request.headers.get("Authorization");
}

/** GET /athletes envelope: repeated `status`, `goal`, `q` (name or e-mail), `limit` (default 50) and `offset`. */
export function pageAthletes(items: Athlete[], url: URL) {
  const statuses = url.searchParams.getAll("status");
  const goal = url.searchParams.get("goal");
  const query = url.searchParams.get("q")?.toLowerCase();
  const limit = Number(url.searchParams.get("limit") ?? 50);
  const offset = Number(url.searchParams.get("offset") ?? 0);
  const filtered = items.filter(
    (athlete) =>
      (statuses.length === 0 || statuses.includes(athlete.status)) &&
      (!goal || athlete.goal === goal) &&
      (!query ||
        athlete.displayName.toLowerCase().includes(query) ||
        athlete.email.toLowerCase().includes(query)),
  );
  return {
    items: filtered.slice(offset, offset + limit),
    total: filtered.length,
  };
}

/** Test override: serve a fixed athlete list through the real paging rules. */
export function serveAthletes(items: Athlete[]) {
  return http.get(`${API_BASE}/athletes`, ({ request }) =>
    HttpResponse.json(pageAthletes(items, new URL(request.url))),
  );
}

export function makeAthlete(over: Partial<Athlete> = {}): Athlete {
  return {
    id: "ath_1",
    email: "ana@ironforge.test",
    displayName: "Ana Personal",
    avatarUrl: null,
    status: "active",
    goal: "hypertrophy",
    experienceLevel: "intermediate",
    unitSystem: "kg",
    bodyweightKg: 62,
    restrictions: [],
    startedAt: "2026-05-01T10:00:00.000Z",
    terminatedAt: null,
    phone: null,
    ...over,
  };
}

/** Conjunto de alunos de exemplo para o dev (mock no browser) e seed dos testes. */
export function devAthletes(): Athlete[] {
  return [
    makeAthlete({ phone: "5511987654321" }),
    makeAthlete({
      id: "ath_2",
      email: "bruno@ironforge.test",
      displayName: "Bruno Aluno",
      status: "pending",
      goal: "strength",
      bodyweightKg: null,
    }),
    makeAthlete({
      id: "ath_3",
      email: "carla@ironforge.test",
      displayName: "Carla Inácio",
      status: "suspended",
      goal: "cutting",
      experienceLevel: "beginner",
      bodyweightKg: 58,
      phone: "5521991234567",
    }),
  ];
}

/** Mirrors the API: user-typed phone becomes 55 + DDD + number digits. */
function toPhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length > 11 ? digits : `55${digits}`;
}

// Stores in-memory mutáveis — reset via resetAthletes() (teardown de teste).
let athletes: Athlete[] = devAthletes();
let invites: Invitation[] = [];
let inviteSeq = 0;

export function resetAthletes(): void {
  athletes = devAthletes();
  invites = [];
  inviteSeq = 0;
}

export const handlers = [
  http.get(`${API_BASE}/athletes`, ({ request }) => {
    if (unauthorized(request)) {
      return HttpResponse.json(errorBody("UNAUTHORIZED", "Não autenticado"), {
        status: 401,
      });
    }

    return HttpResponse.json(pageAthletes(athletes, new URL(request.url)));
  }),

  // Rotas /athletes/invites são registradas antes de /athletes/:id — MSW
  // casa path patterns na ordem declarada e "invites" bateria com :id primeiro.
  http.get(`${API_BASE}/athletes/invites`, ({ request }) => {
    if (unauthorized(request)) {
      return HttpResponse.json(errorBody("UNAUTHORIZED", "Não autenticado"), {
        status: 401,
      });
    }
    return HttpResponse.json(invites);
  }),

  http.post(`${API_BASE}/athletes/invites`, async ({ request }) => {
    if (unauthorized(request)) {
      return HttpResponse.json(errorBody("UNAUTHORIZED", "Não autenticado"), {
        status: 401,
      });
    }

    const body: unknown = await request.json();
    const parsed = CreateInvitationInputSchema.safeParse(body);
    if (!parsed.success) {
      return HttpResponse.json(
        errorBody("VALIDATION_ERROR", "E-mail inválido"),
        { status: 422 },
      );
    }

    const email = parsed.data.email ?? null;
    const phone = parsed.data.phone ? toPhoneDigits(parsed.data.phone) : null;
    if (email && invites.some((i) => i.email === email)) {
      return HttpResponse.json(
        errorBody("CONFLICT", "Já existe um convite pendente para este e-mail"),
        { status: 409 },
      );
    }

    const id = `inv_${++inviteSeq}`;
    const now = new Date();
    const expiresAt = new Date(
      now.getTime() + 7 * 24 * 60 * 60 * 1000,
    ).toISOString();

    invites = [
      ...invites,
      { id, email, phone, expiresAt, createdAt: now.toISOString() },
    ];

    const response: CreateInvitationResponse = {
      id,
      token: id,
      deepLink: `https://app.ironforge.fit/i/${id}`,
      email,
      phone,
      expiresAt,
    };
    return HttpResponse.json(response, { status: 201 });
  }),

  http.delete(`${API_BASE}/athletes/invites/:id`, ({ request, params }) => {
    if (unauthorized(request)) {
      return HttpResponse.json(errorBody("UNAUTHORIZED", "Não autenticado"), {
        status: 401,
      });
    }

    const idx = invites.findIndex((i) => i.id === String(params.id));
    if (idx === -1) {
      return HttpResponse.json(
        errorBody("NOT_FOUND", "Convite não encontrado"),
        { status: 404 },
      );
    }
    invites = invites.filter((_, i) => i !== idx);
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${API_BASE}/athletes/:id`, ({ request, params }) => {
    if (unauthorized(request)) {
      return HttpResponse.json(errorBody("UNAUTHORIZED", "Não autenticado"), {
        status: 401,
      });
    }

    const athlete = athletes.find((a) => a.id === String(params.id));
    if (!athlete) {
      return HttpResponse.json(errorBody("NOT_FOUND", "Aluno não encontrado"), {
        status: 404,
      });
    }
    return HttpResponse.json(athlete);
  }),

  http.patch(`${API_BASE}/athletes/:id`, async ({ request, params }) => {
    if (unauthorized(request)) {
      return HttpResponse.json(errorBody("UNAUTHORIZED", "Não autenticado"), {
        status: 401,
      });
    }

    const idx = athletes.findIndex((a) => a.id === String(params.id));
    if (idx === -1) {
      return HttpResponse.json(errorBody("NOT_FOUND", "Aluno não encontrado"), {
        status: 404,
      });
    }

    const body: unknown = await request.json();
    const parsed = AthleteUpdateInputSchema.safeParse(body);
    if (!parsed.success) {
      return HttpResponse.json(
        errorBody("VALIDATION_ERROR", "Dados inválidos"),
        { status: 422 },
      );
    }

    const { phone, ...fields } = parsed.data;
    const updated: Athlete = {
      ...athletes[idx],
      ...fields,
      ...(phone !== undefined && {
        phone: phone === null ? null : toPhoneDigits(phone),
      }),
    };
    athletes = athletes.map((a, i) => (i === idx ? updated : a));
    return HttpResponse.json(updated);
  }),

  http.delete(`${API_BASE}/athletes/:id`, ({ request, params }) => {
    if (unauthorized(request)) {
      return HttpResponse.json(errorBody("UNAUTHORIZED", "Não autenticado"), {
        status: 401,
      });
    }

    const idx = athletes.findIndex((a) => a.id === String(params.id));
    if (idx === -1) {
      return HttpResponse.json(errorBody("NOT_FOUND", "Aluno não encontrado"), {
        status: 404,
      });
    }
    athletes = athletes.filter((_, i) => i !== idx);
    return new HttpResponse(null, { status: 204 });
  }),

  ...planHandlers,
  ...videoHandlers,
  ...exerciseHandlers,
  ...coachProfileHandlers,
  ...authHandlers,
  ...publicCoachHandlers,
  ...measurementHandlers,
  ...workoutSessionHandlers,
  ...loadHistoryHandlers,
  ...dietHandlers,
  ...notificationHandlers,
  ...dashboardHandlers,
  ...retentionHandlers,
];
