import { HttpResponse, http } from "msw";
import {
  AssignInputSchema,
  type Assignment,
  AssignmentUpdateInputSchema,
  BulkAssignInputSchema,
  type PlanDayInput,
  type PlanTemplate,
  PlanTemplateInputSchema,
  PlanTemplatePatchSchema,
} from "@/entities/plan";
import { API_BASE } from "@/shared/lib/api/client";

// Store in-memory do worker (persiste durante a sessão do browser/teste).

function seedTemplates(): PlanTemplate[] {
  return [
    {
      id: "t1",
      coachId: "coach-1",
      name: "Hipertrofia ABCD — Intermediário",
      weeks: 8,
      targetLevel: "intermediate",
      targetGoal: "hypertrophy",
      description: null,
      days: [
        {
          id: "d1",
          slotLabel: "A",
          slotIndex: 0,
          name: "Peito e tríceps",
          targetDaysOfWeek: [1, 4],
          exercises: [
            {
              id: "e1",
              exerciseId: "ex_3",
              order: 0,
              targetSets: 4,
              repRangeMin: 8,
              repRangeMax: 12,
              restSeconds: 90,
              targetRir: 2,
              isSupersetWith: null,
              coachNote: null,
            },
          ],
        },
        {
          id: "d2",
          slotLabel: "B",
          slotIndex: 1,
          name: "Pernas",
          targetDaysOfWeek: [2, 5],
          exercises: [
            {
              id: "e2",
              exerciseId: "ex_1",
              order: 0,
              targetSets: 4,
              repRangeMin: 6,
              repRangeMax: 10,
              restSeconds: 120,
              targetRir: 1,
              isSupersetWith: null,
              coachNote: null,
            },
          ],
        },
      ],
      version: 1,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
    {
      id: "t2",
      coachId: "coach-1",
      name: "Full Body 3x — Iniciante",
      weeks: 6,
      targetLevel: "beginner",
      targetGoal: "recomp",
      description: null,
      days: [
        {
          id: "d3",
          slotLabel: "A",
          slotIndex: 0,
          name: "Corpo inteiro",
          targetDaysOfWeek: [1, 3, 5],
          exercises: [
            {
              id: "e3",
              exerciseId: "ex_1",
              order: 0,
              targetSets: 3,
              repRangeMin: 10,
              repRangeMax: 15,
              restSeconds: 60,
              targetRir: 3,
              isSupersetWith: null,
              coachNote: null,
            },
          ],
        },
      ],
      version: 1,
      createdAt: "2026-01-02T00:00:00.000Z",
      updatedAt: "2026-01-02T00:00:00.000Z",
    },
    {
      id: "t3",
      coachId: "coach-1",
      name: "Força 5x5 — Avançado",
      weeks: 12,
      targetLevel: "advanced",
      targetGoal: "strength",
      description: null,
      days: [
        {
          id: "d4",
          slotLabel: "A",
          slotIndex: 0,
          name: "Terra",
          targetDaysOfWeek: [1],
          exercises: [
            {
              id: "e4",
              exerciseId: "ex_2",
              order: 0,
              targetSets: 5,
              repRangeMin: 5,
              repRangeMax: 5,
              restSeconds: 180,
              targetRir: 1,
              isSupersetWith: null,
              coachNote: null,
            },
          ],
        },
      ],
      version: 1,
      createdAt: "2026-01-03T00:00:00.000Z",
      updatedAt: "2026-01-03T00:00:00.000Z",
    },
  ];
}

let store: PlanTemplate[] = seedTemplates();
let seq = 100;
const uid = (p: string) => `${p}_${++seq}`;

/** Reseta o store para o estado inicial (teardown de teste). */
export function resetPlanTemplates(): void {
  store = seedTemplates();
  seq = 100;
}

/** Uma atribuição ativa pré-existente para ath_1, espelhando o template t1 — cobre o caminho "plano atual" sem que cada teste precise atribuir do zero. */
function seedAssignments(): Assignment[] {
  const template = store.find((t) => t.id === "t1") ?? seedTemplates()[0];
  return [
    {
      id: "asg_seed_1",
      athleteId: "ath_1",
      coachId: template.coachId,
      templateId: template.id,
      name: template.name,
      weeks: template.weeks,
      startDate: "2026-06-01",
      status: "active",
      days: template.days,
      weekConfigs: [],
      weekVisibility: "current_and_next",
      coachNotes: null,
      version: 1,
      createdAt: "2026-06-01T00:00:00.000Z",
      updatedAt: "2026-06-01T00:00:00.000Z",
    },
  ];
}

let assignmentsStore: Assignment[] = seedAssignments();

/** Reseta as atribuições ao estado inicial (teardown de teste). */
export function resetAssignments(): void {
  assignmentsStore = seedAssignments();
}

const unauthorized = (request: Request) =>
  !request.headers.get("Authorization");

function errorBody(
  code: string,
  message: string,
  details: Record<string, unknown> = {},
) {
  return { error: { code, message, details } };
}

function materializeDays(days: PlanDayInput[] | undefined) {
  return (days ?? []).map((day) => ({
    id: uid("day"),
    slotLabel: day.slotLabel,
    slotIndex: day.slotIndex,
    name: day.name,
    targetDaysOfWeek: day.targetDaysOfWeek ?? [],
    exercises: (day.exercises ?? []).map((ex) => ({
      id: uid("ex"),
      exerciseId: ex.exerciseId,
      order: ex.order,
      targetSets: ex.targetSets,
      repRangeMin: ex.repRangeMin,
      repRangeMax: ex.repRangeMax,
      restSeconds: ex.restSeconds,
      targetRir: ex.targetRir,
      isSupersetWith: ex.isSupersetWith ?? null,
      coachNote: ex.coachNote ?? null,
    })),
  }));
}

export const planHandlers = [
  http.get(`${API_BASE}/plan-templates`, ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const url = new URL(request.url);
    const targetLevel = url.searchParams.get("targetLevel");
    const targetGoal = url.searchParams.get("targetGoal");
    const search = url.searchParams.get("search")?.toLowerCase();
    const limit = Number(url.searchParams.get("limit") ?? 20);
    const offset = Number(url.searchParams.get("offset") ?? 0);

    let filtered = store;
    if (targetLevel)
      filtered = filtered.filter((t) => t.targetLevel === targetLevel);
    if (targetGoal)
      filtered = filtered.filter((t) => t.targetGoal === targetGoal);
    if (search)
      filtered = filtered.filter((t) => t.name.toLowerCase().includes(search));

    return HttpResponse.json({
      items: filtered.slice(offset, offset + limit),
      total: filtered.length,
      limit,
      offset,
    });
  }),

  http.get(`${API_BASE}/plan-templates/:id`, ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const t = store.find((x) => x.id === params.id);
    if (!t) {
      return HttpResponse.json(
        errorBody("NOT_FOUND", "Treino não encontrado"),
        { status: 404 },
      );
    }
    return HttpResponse.json(t);
  }),

  http.post(`${API_BASE}/plan-templates`, async ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const parsed = PlanTemplateInputSchema.safeParse(await request.json());
    if (!parsed.success) {
      return HttpResponse.json(
        errorBody("VALIDATION_ERROR", "Dados inválidos", {
          issues: parsed.error.issues,
        }),
        { status: 422 },
      );
    }
    const now = new Date().toISOString();
    const created: PlanTemplate = {
      id: uid("tpl"),
      coachId: "coach-1",
      name: parsed.data.name,
      weeks: parsed.data.weeks,
      targetLevel: parsed.data.targetLevel ?? "beginner",
      targetGoal: parsed.data.targetGoal ?? "hypertrophy",
      description: parsed.data.description ?? null,
      days: materializeDays(parsed.data.days),
      version: 1,
      createdAt: now,
      updatedAt: now,
    };
    store = [created, ...store];
    return HttpResponse.json(created, { status: 201 });
  }),

  http.patch(`${API_BASE}/plan-templates/:id`, async ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const idx = store.findIndex((x) => x.id === params.id);
    if (idx === -1) {
      return HttpResponse.json(
        errorBody("NOT_FOUND", "Treino não encontrado"),
        { status: 404 },
      );
    }
    const parsed = PlanTemplatePatchSchema.safeParse(await request.json());
    if (!parsed.success) {
      return HttpResponse.json(
        errorBody("VALIDATION_ERROR", "Dados inválidos", {
          issues: parsed.error.issues,
        }),
        { status: 422 },
      );
    }
    const current = store[idx];
    const updated: PlanTemplate = {
      ...current,
      name: parsed.data.name ?? current.name,
      weeks: parsed.data.weeks ?? current.weeks,
      targetLevel: parsed.data.targetLevel ?? current.targetLevel,
      targetGoal: parsed.data.targetGoal ?? current.targetGoal,
      description:
        parsed.data.description !== undefined
          ? parsed.data.description
          : current.description,
      days: parsed.data.days ? materializeDays(parsed.data.days) : current.days,
      version: current.version + 1,
      updatedAt: new Date().toISOString(),
    };
    store = store.map((t, i) => (i === idx ? updated : t));
    return HttpResponse.json(updated);
  }),

  http.delete(`${API_BASE}/plan-templates/:id`, ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const idx = store.findIndex((x) => x.id === params.id);
    if (idx === -1) {
      return HttpResponse.json(
        errorBody("NOT_FOUND", "Treino não encontrado"),
        { status: 404 },
      );
    }
    store = store.filter((_, i) => i !== idx);
    return new HttpResponse(null, { status: 204 });
  }),

  // POST /plan-templates/:id/assign — atribuição a um único aluno.
  // ath_3 sempre falha (422) para exercitar o caminho de erro.
  http.post(
    `${API_BASE}/plan-templates/:id/assign`,
    async ({ request, params }) => {
      if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
      const template = store.find((t) => t.id === params.id);
      if (!template) {
        return HttpResponse.json(
          errorBody("NOT_FOUND", "Treino não encontrado"),
          { status: 404 },
        );
      }
      const parsed = AssignInputSchema.safeParse(await request.json());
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
          errorBody("ALREADY_ASSIGNED", "Aluno já possui plano ativo"),
          { status: 422 },
        );
      }
      const now = new Date().toISOString();
      const assignment: Assignment = {
        id: uid("asg"),
        athleteId: parsed.data.athleteId,
        coachId: template.coachId,
        templateId: template.id,
        name: template.name,
        weeks: template.weeks,
        startDate: parsed.data.startDate,
        status: "active",
        days: materializeDays(template.days),
        weekConfigs: parsed.data.weekConfigs ?? [],
        weekVisibility: "current_and_next",
        coachNotes: parsed.data.coachNotes ?? null,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      assignmentsStore = [assignment, ...assignmentsStore];
      return HttpResponse.json(assignment, { status: 201 });
    },
  ),

  // POST /plan-templates/:id/bulk-assign — o contrato real não tem split
  // succeeded/failed (é { items: Assignment[] }), então a falha é tudo ou
  // nada: se ath_3 (já tem plano ativo) estiver no lote, o lote inteiro 422s.
  http.post(
    `${API_BASE}/plan-templates/:id/bulk-assign`,
    async ({ request, params }) => {
      if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
      const template = store.find((t) => t.id === params.id);
      if (!template) {
        return HttpResponse.json(
          errorBody("NOT_FOUND", "Treino não encontrado"),
          { status: 404 },
        );
      }
      const parsed = BulkAssignInputSchema.safeParse(await request.json());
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
            "ALREADY_ASSIGNED",
            "Um ou mais alunos já possuem plano ativo",
          ),
          { status: 422 },
        );
      }
      const now = new Date().toISOString();
      const items: Assignment[] = parsed.data.athleteIds.map((athleteId) => ({
        id: uid("asg"),
        athleteId,
        coachId: template.coachId,
        templateId: template.id,
        name: template.name,
        weeks: template.weeks,
        startDate: parsed.data.startDate,
        status: "active",
        days: materializeDays(template.days),
        weekConfigs: parsed.data.weekConfigs ?? [],
        weekVisibility: "current_and_next",
        coachNotes: parsed.data.coachNotes ?? null,
        version: 1,
        createdAt: now,
        updatedAt: now,
      }));
      assignmentsStore = [...items, ...assignmentsStore];
      return HttpResponse.json({ items }, { status: 201 });
    },
  ),

  http.get(`${API_BASE}/assignments`, ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const url = new URL(request.url);
    const athleteId = url.searchParams.get("athleteId");
    const status = url.searchParams.get("status");
    const limit = Number(url.searchParams.get("limit") ?? 50);
    const offset = Number(url.searchParams.get("offset") ?? 0);

    let filtered = assignmentsStore;
    if (athleteId) filtered = filtered.filter((a) => a.athleteId === athleteId);
    if (status) filtered = filtered.filter((a) => a.status === status);
    filtered = [...filtered].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );

    return HttpResponse.json({
      items: filtered.slice(offset, offset + limit),
      total: filtered.length,
      limit,
      offset,
    });
  }),

  http.get(`${API_BASE}/assignments/:id`, ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const assignment = assignmentsStore.find((a) => a.id === params.id);
    if (!assignment) {
      return HttpResponse.json(
        errorBody("NOT_FOUND", "Atribuição não encontrada"),
        { status: 404 },
      );
    }
    return HttpResponse.json(assignment);
  }),

  http.patch(`${API_BASE}/assignments/:id`, async ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const idx = assignmentsStore.findIndex((a) => a.id === params.id);
    if (idx === -1) {
      return HttpResponse.json(
        errorBody("NOT_FOUND", "Atribuição não encontrada"),
        { status: 404 },
      );
    }
    const parsed = AssignmentUpdateInputSchema.safeParse(await request.json());
    if (!parsed.success) {
      return HttpResponse.json(
        errorBody("VALIDATION_ERROR", "Dados inválidos", {
          issues: parsed.error.issues,
        }),
        { status: 422 },
      );
    }
    const current = assignmentsStore[idx];
    const updated: Assignment = {
      ...current,
      status: parsed.data.status ?? current.status,
      coachNotes:
        parsed.data.coachNotes !== undefined
          ? parsed.data.coachNotes
          : current.coachNotes,
      weekVisibility: parsed.data.weekVisibility ?? current.weekVisibility,
      weekConfigs: parsed.data.weekConfigs ?? current.weekConfigs,
      version: current.version + 1,
      updatedAt: new Date().toISOString(),
    };
    assignmentsStore = assignmentsStore.map((a, i) =>
      i === idx ? updated : a,
    );
    return HttpResponse.json(updated);
  }),

  http.delete(`${API_BASE}/assignments/:id`, ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const idx = assignmentsStore.findIndex((a) => a.id === params.id);
    if (idx === -1) {
      return HttpResponse.json(
        errorBody("NOT_FOUND", "Atribuição não encontrada"),
        { status: 404 },
      );
    }
    assignmentsStore = assignmentsStore.filter((_, i) => i !== idx);
    return new HttpResponse(null, { status: 204 });
  }),
];
