import { HttpResponse, http } from "msw";
import {
  DietAssignInputSchema,
  type DietAssignment,
  DietBulkAssignInputSchema,
  type DietTemplate,
  DietTemplateInputSchema,
  DietTemplatePatchSchema,
} from "@/entities/diet";
import { API_BASE } from "@/shared/lib/api/client";

const COACH_ID = "coach-1";

function errorBody(
  code: string,
  message: string,
  details: Record<string, unknown> = {},
) {
  return { error: { code, message, details } };
}

function seedTemplates(): DietTemplate[] {
  return [
    {
      id: "diet_t1",
      coachId: COACH_ID,
      name: "Cutting — 2200 kcal",
      content:
        "Café da manhã: 3 ovos + aveia\nAlmoço: 150g frango + arroz + salada\nJantar: 150g tilápia + legumes",
      version: 1,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
    {
      id: "diet_t2",
      coachId: COACH_ID,
      name: "Bulking — 3200 kcal",
      content:
        "Café da manhã: panqueca de aveia + whey\nAlmoço: 200g carne + batata doce\nJantar: 200g frango + arroz",
      version: 1,
      createdAt: "2026-01-02T00:00:00.000Z",
      updatedAt: "2026-01-02T00:00:00.000Z",
    },
  ];
}

let store: DietTemplate[] = seedTemplates();
let seq = 100;
const uid = (p: string) => `${p}_${++seq}`;

/** Reseta o store de fichas para o estado inicial (teardown de teste). */
export function resetDietTemplates(): void {
  store = seedTemplates();
  seq = 100;
}

/** Dieta vigente por aluno — ath_1 já chega com uma atribuída (mesmo padrão de seedAssignments em plan-handlers). */
function seedAthleteDiets(): Map<string, DietAssignment> {
  const template = store[0]!;
  return new Map([
    [
      "ath_1",
      {
        id: "diet_asg_seed_1",
        athleteId: "ath_1",
        coachId: template.coachId,
        templateId: template.id,
        name: template.name,
        content: template.content,
        version: 1,
        createdAt: "2026-06-01T00:00:00.000Z",
        updatedAt: "2026-06-01T00:00:00.000Z",
      },
    ],
  ]);
}

let athleteDiets = seedAthleteDiets();

/** Reseta as dietas atribuídas ao estado inicial (teardown de teste). */
export function resetAthleteDiets(): void {
  athleteDiets = seedAthleteDiets();
}

const unauthorized = (request: Request) =>
  !request.headers.get("Authorization");

export const dietHandlers = [
  http.get(`${API_BASE}/diet-templates`, ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const url = new URL(request.url);
    const search = url.searchParams.get("search")?.toLowerCase();
    const limit = Number(url.searchParams.get("limit") ?? 50);
    const offset = Number(url.searchParams.get("offset") ?? 0);

    let filtered = store;
    if (search)
      filtered = filtered.filter((t) => t.name.toLowerCase().includes(search));

    return HttpResponse.json({
      items: filtered.slice(offset, offset + limit),
      total: filtered.length,
      limit,
      offset,
    });
  }),

  http.get(`${API_BASE}/diet-templates/:id`, ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const t = store.find((x) => x.id === params.id);
    if (!t)
      return HttpResponse.json(errorBody("NOT_FOUND", "Ficha não encontrada"), {
        status: 404,
      });
    return HttpResponse.json(t);
  }),

  http.post(`${API_BASE}/diet-templates`, async ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const parsed = DietTemplateInputSchema.safeParse(await request.json());
    if (!parsed.success) {
      return HttpResponse.json(
        errorBody("VALIDATION_ERROR", "Dados inválidos", {
          issues: parsed.error.issues,
        }),
        { status: 422 },
      );
    }
    const now = new Date().toISOString();
    const created: DietTemplate = {
      id: uid("diet_t"),
      coachId: COACH_ID,
      name: parsed.data.name,
      content: parsed.data.content ?? "",
      version: 1,
      createdAt: now,
      updatedAt: now,
    };
    store = [created, ...store];
    return HttpResponse.json(created, { status: 201 });
  }),

  http.patch(`${API_BASE}/diet-templates/:id`, async ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const idx = store.findIndex((x) => x.id === params.id);
    if (idx === -1)
      return HttpResponse.json(errorBody("NOT_FOUND", "Ficha não encontrada"), {
        status: 404,
      });

    const parsed = DietTemplatePatchSchema.safeParse(await request.json());
    if (!parsed.success) {
      return HttpResponse.json(
        errorBody("VALIDATION_ERROR", "Dados inválidos", {
          issues: parsed.error.issues,
        }),
        { status: 422 },
      );
    }
    const current = store[idx]!;
    const updated: DietTemplate = {
      ...current,
      name: parsed.data.name ?? current.name,
      content: parsed.data.content ?? current.content,
      version: current.version + 1,
      updatedAt: new Date().toISOString(),
    };
    store = store.map((t, i) => (i === idx ? updated : t));
    return HttpResponse.json(updated);
  }),

  http.delete(`${API_BASE}/diet-templates/:id`, ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const idx = store.findIndex((x) => x.id === params.id);
    if (idx === -1)
      return HttpResponse.json(errorBody("NOT_FOUND", "Ficha não encontrada"), {
        status: 404,
      });
    store = store.filter((_, i) => i !== idx);
    return new HttpResponse(null, { status: 204 });
  }),

  // POST /diet-templates/:id/assign — atribuição a um único aluno.
  // ath_3 sempre falha (422) para exercitar o caminho de erro.
  http.post(
    `${API_BASE}/diet-templates/:id/assign`,
    async ({ request, params }) => {
      if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
      const template = store.find((t) => t.id === params.id);
      if (!template)
        return HttpResponse.json(
          errorBody("NOT_FOUND", "Ficha não encontrada"),
          { status: 404 },
        );

      const parsed = DietAssignInputSchema.safeParse(await request.json());
      if (!parsed.success) {
        return HttpResponse.json(
          errorBody("VALIDATION_ERROR", "Dados inválidos", {
            issues: parsed.error.issues,
          }),
          { status: 422 },
        );
      }
      if (parsed.data.athleteId === "ath_3") {
        return HttpResponse.json(
          errorBody("ASSIGN_FAILED", "Não foi possível atribuir a este aluno"),
          {
            status: 422,
          },
        );
      }
      const now = new Date().toISOString();
      const assignment: DietAssignment = {
        id: uid("diet_asg"),
        athleteId: parsed.data.athleteId,
        coachId: template.coachId,
        templateId: template.id,
        name: template.name,
        content: template.content,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      athleteDiets.set(assignment.athleteId, assignment);
      return HttpResponse.json(assignment, { status: 201 });
    },
  ),

  // POST /diet-templates/:id/bulk-assign — tudo ou nada: se ath_3 estiver no
  // lote, o lote inteiro falha (mesma convenção de plan-handlers).
  http.post(
    `${API_BASE}/diet-templates/:id/bulk-assign`,
    async ({ request, params }) => {
      if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
      const template = store.find((t) => t.id === params.id);
      if (!template)
        return HttpResponse.json(
          errorBody("NOT_FOUND", "Ficha não encontrada"),
          { status: 404 },
        );

      const parsed = DietBulkAssignInputSchema.safeParse(await request.json());
      if (!parsed.success) {
        return HttpResponse.json(
          errorBody("VALIDATION_ERROR", "Dados inválidos", {
            issues: parsed.error.issues,
          }),
          { status: 422 },
        );
      }
      if (parsed.data.athleteIds.includes("ath_3")) {
        return HttpResponse.json(
          errorBody(
            "ASSIGN_FAILED",
            "Não foi possível atribuir a um ou mais alunos",
          ),
          {
            status: 422,
          },
        );
      }
      const now = new Date().toISOString();
      const items: DietAssignment[] = parsed.data.athleteIds.map(
        (athleteId) => {
          const assignment: DietAssignment = {
            id: uid("diet_asg"),
            athleteId,
            coachId: template.coachId,
            templateId: template.id,
            name: template.name,
            content: template.content,
            version: 1,
            createdAt: now,
            updatedAt: now,
          };
          athleteDiets.set(athleteId, assignment);
          return assignment;
        },
      );
      return HttpResponse.json({ items }, { status: 201 });
    },
  ),

  http.get(`${API_BASE}/athletes/:id/diet`, ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const assignment = athleteDiets.get(String(params.id));
    if (!assignment) {
      return HttpResponse.json(
        errorBody("NOT_FOUND", "Aluno não tem dieta atribuída"),
        { status: 404 },
      );
    }
    return HttpResponse.json(assignment);
  }),
];
