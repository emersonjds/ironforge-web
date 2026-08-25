import { http, HttpResponse } from "msw";
import { z } from "zod";
import { API_BASE } from "@/shared/lib/api/client";
import type { AthleteListItem } from "@/entities/athlete";
import { InvitationInputSchema } from "@/entities/invitation";
import { planHandlers } from "./plan-handlers";
import { videoHandlers } from "./video-handlers";
import { exerciseHandlers } from "./exercise-handlers";
import { coachProfileHandlers } from "./coach-profile-handlers";
import { billingHandlers } from "./billing-handlers";
import { publicCoachHandlers } from "./public-coach-handlers";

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
    activePlanId: "t1",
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
      activePlanId: null,
      lastSessionAt: null,
    }),
    makeAthlete({
      athleteId: "ath_3",
      displayName: "Carla Inácio",
      goal: "cutting",
      experienceLevel: "beginner",
      hasActivePlan: true,
      activePlanId: "t2",
      lastSessionAt: "2026-05-01T10:00:00.000Z",
    }),
  ];
}

// Store in-memory mutable — seeded once; reset via resetAthletes().
// Permite que POST /coach/invitations faça append sem clobberar os testes
// de contrato (que exigem items[0].displayName === "Ana Personal").
let store: AthleteListItem[] = devAthletes();

let inviteSeq = 0;
const inviteUid = () => `inv_${++inviteSeq}`;

/** E-mails já convidados — evita duplicatas no store de desenvolvimento. */
const invitedEmails = new Set<string>();

/** Reseta o store e contadores para o estado inicial (teardown de teste). */
export function resetAthletes(): void {
  store = devAthletes();
  inviteSeq = 0;
  invitedEmails.clear();
}

// Zod schema para o body de assign-plan (validação na borda do handler)
const AssignPlanBodySchema = z.object({
  templateId: z.string().min(1),
  startDate: z.string().min(1),
});

export const handlers = [
  http.get(`${API_BASE}/coach/athletes`, ({ request }) => {
    // multi-tenant: sem token = não autorizado (ver docs/adr/0005-multi-tenant-rls.md)
    if (!request.headers.get("Authorization")) {
      return new HttpResponse(null, { status: 401 });
    }
    return HttpResponse.json({ items: store, nextCursor: null });
  }),

  http.post(`${API_BASE}/coach/invitations`, async ({ request }) => {
    if (!request.headers.get("Authorization")) {
      return new HttpResponse(null, { status: 401 });
    }

    const body: unknown = await request.json();
    const parsed = InvitationInputSchema.safeParse(body);
    if (!parsed.success) {
      return new HttpResponse(null, { status: 400 });
    }

    const token = inviteUid();
    const athleteId = `ath_inv_${token}`;
    const email = parsed.data.email;

    // Dedup: se o e-mail já foi convidado, não cria duplicata no store
    if (email && invitedEmails.has(email)) {
      const invitation = {
        id: token,
        email,
        inviteUrl: `https://app.ironforge.fit/i/${token}`,
        status: "pending" as const,
        createdAt: new Date().toISOString(),
      };
      return HttpResponse.json(invitation, { status: 201 });
    }
    if (email) invitedEmails.add(email);

    // Deriva displayName: local-part do e-mail ou fallback
    const displayName = email ? email.split("@")[0] : "Convite pendente";

    // APPEND (não prepend) — mantém items[0] === "Ana Personal" para o contrato
    store = [
      ...store,
      makeAthlete({
        athleteId,
        displayName,
        relationStatus: "pending",
        hasActivePlan: false,
        activePlanId: null,
        lastSessionAt: null,
      }),
    ];

    const invitation = {
      id: token,
      email: email ?? null,
      inviteUrl: `https://app.ironforge.fit/i/${token}`,
      status: "pending" as const,
      createdAt: new Date().toISOString(),
    };

    return HttpResponse.json(invitation, { status: 201 });
  }),

  // POST /coach/athletes/:id/assign-plan
  // 401 sem token; 404 se não encontrado ou se pending; 400 se body inválido
  // Retorna { ok: true, athlete: AthleteListItem } atualizado
  http.post(`${API_BASE}/coach/athletes/:id/assign-plan`, async ({ request, params }) => {
    if (!request.headers.get("Authorization")) {
      return new HttpResponse(null, { status: 401 });
    }

    const athleteId = String(params.id);
    const idx = store.findIndex((a) => a.athleteId === athleteId);

    if (idx === -1) {
      return new HttpResponse(null, { status: 404 });
    }

    const athlete = store[idx];

    // Atletas pendentes não podem receber plano (guardrail do PO)
    if (athlete.relationStatus === "pending") {
      return new HttpResponse(null, { status: 404 });
    }

    const body: unknown = await request.json();
    const parsed = AssignPlanBodySchema.safeParse(body);
    if (!parsed.success) {
      return new HttpResponse(null, { status: 400 });
    }

    const updated: AthleteListItem = {
      ...athlete,
      hasActivePlan: true,
      activePlanId: parsed.data.templateId,
    };

    store = store.map((a, i) => (i === idx ? updated : a));

    return HttpResponse.json({ ok: true, athlete: updated });
  }),

  // POST /coach/athletes/:id/resend-invite
  // 401 sem token; 404 se não encontrado
  // Retorna { resentAt, email }
  http.post(`${API_BASE}/coach/athletes/:id/resend-invite`, ({ request, params }) => {
    if (!request.headers.get("Authorization")) {
      return new HttpResponse(null, { status: 401 });
    }

    const athleteId = String(params.id);
    const athlete = store.find((a) => a.athleteId === athleteId);

    if (!athlete) {
      return new HttpResponse(null, { status: 404 });
    }

    return HttpResponse.json({
      resentAt: new Date().toISOString(),
      email: null,
    });
  }),

  // POST /coach/athletes/:id/suspend — suspende acesso do aluno (inadimplência)
  http.post(`${API_BASE}/coach/athletes/:id/suspend`, ({ request, params }) => {
    if (!request.headers.get("Authorization")) {
      return new HttpResponse(null, { status: 401 });
    }
    const athleteId = String(params.id);
    const idx = store.findIndex((a) => a.athleteId === athleteId);
    if (idx === -1) return new HttpResponse(null, { status: 404 });
    const updated: AthleteListItem = { ...store[idx], relationStatus: "suspended" };
    store = store.map((a, i) => (i === idx ? updated : a));
    return HttpResponse.json({ ok: true, athlete: updated });
  }),

  // POST /coach/athletes/:id/reactivate — reativa aluno suspenso
  http.post(`${API_BASE}/coach/athletes/:id/reactivate`, ({ request, params }) => {
    if (!request.headers.get("Authorization")) {
      return new HttpResponse(null, { status: 401 });
    }
    const athleteId = String(params.id);
    const idx = store.findIndex((a) => a.athleteId === athleteId);
    if (idx === -1) return new HttpResponse(null, { status: 404 });
    const updated: AthleteListItem = { ...store[idx], relationStatus: "active" };
    store = store.map((a, i) => (i === idx ? updated : a));
    return HttpResponse.json({ ok: true, athlete: updated });
  }),

  // POST /coach/athletes/:id/terminate — encerra acompanhamento (irreversível)
  http.post(`${API_BASE}/coach/athletes/:id/terminate`, ({ request, params }) => {
    if (!request.headers.get("Authorization")) {
      return new HttpResponse(null, { status: 401 });
    }
    const athleteId = String(params.id);
    const idx = store.findIndex((a) => a.athleteId === athleteId);
    if (idx === -1) return new HttpResponse(null, { status: 404 });
    const updated: AthleteListItem = { ...store[idx], relationStatus: "terminated" };
    store = store.map((a, i) => (i === idx ? updated : a));
    return HttpResponse.json({ ok: true, athlete: updated });
  }),

  ...planHandlers,
  ...videoHandlers,
  ...exerciseHandlers,
  ...coachProfileHandlers,
  ...billingHandlers,
  ...publicCoachHandlers,
];
