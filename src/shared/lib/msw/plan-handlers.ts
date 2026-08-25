import { http, HttpResponse } from "msw";
import { API_BASE } from "@/shared/lib/api/client";
import {
  PlanTemplateInputSchema,
  type PlanTemplate,
  type PlanTemplateListItem,
} from "@/entities/plan";

// Store in-memory do worker (persiste durante a sessão do browser). Sem backend ainda.
const store: PlanTemplate[] = [
  {
    id: "t1",
    name: "Hipertrofia ABCD — Intermediário",
    weeks: 8,
    level: "intermediate",
    goal: "hypertrophy",
    days: [
      { id: "d1", label: "A", exercises: [{ id: "e1", name: "Supino reto", sets: 4, repsMin: 8, repsMax: 12 }] },
      { id: "d2", label: "B", exercises: [{ id: "e2", name: "Agachamento livre", sets: 4, repsMin: 6, repsMax: 10 }] },
    ],
  },
  {
    id: "t2",
    name: "Full Body 3x — Iniciante",
    weeks: 6,
    level: "beginner",
    goal: "recomp",
    days: [{ id: "d3", label: "A", exercises: [{ id: "e3", name: "Leg press 45°", sets: 3, repsMin: 10, repsMax: 15 }] }],
  },
  {
    id: "t3",
    name: "Força 5x5 — Avançado",
    weeks: 12,
    level: "advanced",
    goal: "strength",
    days: [{ id: "d4", label: "A", exercises: [{ id: "e4", name: "Levantamento terra", sets: 5, repsMin: 5, repsMax: 5 }] }],
  },
];

let seq = 100;
const uid = (p: string) => `${p}_${++seq}`;

function toListItem(t: PlanTemplate): PlanTemplateListItem {
  return { id: t.id, name: t.name, weeks: t.weeks, level: t.level, goal: t.goal, dayCount: t.days.length };
}

const unauthorized = (request: Request) => !request.headers.get("Authorization");

export const planHandlers = [
  http.get(`${API_BASE}/coach/plan-templates`, ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    return HttpResponse.json({ items: store.map(toListItem) });
  }),

  http.get(`${API_BASE}/coach/plan-templates/:id`, ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const t = store.find((x) => x.id === params.id);
    return t ? HttpResponse.json(t) : new HttpResponse(null, { status: 404 });
  }),

  http.post(`${API_BASE}/coach/plan-templates`, async ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const parsed = PlanTemplateInputSchema.safeParse(await request.json());
    if (!parsed.success) return new HttpResponse(null, { status: 400 });
    const created: PlanTemplate = { id: uid("tpl"), ...parsed.data };
    store.unshift(created);
    return HttpResponse.json(created, { status: 201 });
  }),

  http.put(`${API_BASE}/coach/plan-templates/:id`, async ({ request, params }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const parsed = PlanTemplateInputSchema.safeParse(await request.json());
    if (!parsed.success) return new HttpResponse(null, { status: 400 });
    const idx = store.findIndex((x) => x.id === params.id);
    if (idx === -1) return new HttpResponse(null, { status: 404 });
    const updated: PlanTemplate = { id: String(params.id), ...parsed.data };
    store[idx] = updated;
    return HttpResponse.json(updated);
  }),

  // POST /coach/plan-templates/:id/bulk-assign
  // Simula atribuição em massa: ath_3 sempre falha (plano já ativo), demais succedem.
  http.post(`${API_BASE}/coach/plan-templates/:id/bulk-assign`, async ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const body = (await request.json()) as {
      athleteIds: string[];
      startDate: string;
      coachNotes?: string;
    };
    const succeeded: string[] = [];
    const failed: Array<{ athleteId: string; reason: string }> = [];
    for (const id of body.athleteIds) {
      if (id === "ath_3") {
        failed.push({ athleteId: id, reason: "Aluno já possui plano ativo" });
      } else {
        succeeded.push(id);
      }
    }
    return HttpResponse.json({ succeeded, failed }, { status: 200 });
  }),
];
