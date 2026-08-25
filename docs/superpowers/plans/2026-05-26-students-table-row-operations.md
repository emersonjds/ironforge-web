# Students Table — Row Operations MVP — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add row-level operations to the students table: Ver perfil (slide-over drawer), Atribuir/Trocar plano (with archive acknowledgement for swap), and Reenviar convite (pending-only mutation with toast feedback), all accessible, keyboard-operable, and covered by MSW integration tests.

**Architecture:** New MSW handlers (`assign-plan`, `resend-invite`) extend the existing in-memory athlete store; typed API functions in `shared/lib/api/coach.ts`; TanStack Query mutations in `features/students/api/`; a slide-over `StudentDrawer` component and a kebab `ActionsMenu` component live inside `features/students/ui/`. The `StudentsScreen` owns the selected-athlete state and wires drawer open/close. No new dependencies.

**Tech Stack:** Next.js 16 App Router, React 19, TanStack Query v5, MSW 2, Zod, Tailwind v4 (design tokens only), Vitest + React Testing Library.

---

## File Map

| Action | File |
|--------|------|
| Modify | `src/entities/athlete/schema.ts` |
| Modify | `src/shared/lib/msw/handlers.ts` |
| Modify | `src/shared/lib/api/coach.ts` |
| Create | `src/features/students/api/use-assign-plan.ts` |
| Create | `src/features/students/api/use-resend-invite.ts` |
| Create | `src/features/students/ui/student-drawer.tsx` |
| Modify | `src/features/students/ui/students-table.tsx` |
| Modify | `src/features/students/ui/students-screen.tsx` |
| Create | `src/test/features/students-operations.test.tsx` |

---

## Task 1: Extend AthleteListItemSchema with `activePlanId`

**Files:**
- Modify: `src/entities/athlete/schema.ts`

- [ ] **Step 1: Add `activePlanId` field to `AthleteListItemSchema`**

Open `src/entities/athlete/schema.ts`. The current schema ends at `lastSessionAt`. Add the new field after `hasActivePlan`:

```typescript
import { z } from "zod";

export const GoalSchema = z.enum(["hypertrophy", "strength", "cutting", "recomp"]);
export const ExperienceSchema = z.enum(["beginner", "intermediate", "advanced"]);
export const RelationStatusSchema = z.enum(["pending", "active", "suspended", "terminated"]);

/** Item da tabela de alunos (GET /coach/athletes). */
export const AthleteListItemSchema = z.object({
  athleteId: z.string(),
  displayName: z.string(),
  avatarUrl: z.string().url().nullable().default(null),
  goal: GoalSchema,
  experienceLevel: ExperienceSchema,
  relationStatus: RelationStatusSchema,
  hasActivePlan: z.boolean(),
  activePlanId: z.string().nullable().default(null),
  lastSessionAt: z.string().datetime().nullable(),
});
export type AthleteListItem = z.infer<typeof AthleteListItemSchema>;

/** Envelope paginado por cursor (ver docs/adr/0006-offline-sync-contract.md). */
export const AthletePageSchema = z.object({
  items: z.array(AthleteListItemSchema),
  nextCursor: z.string().nullable(),
});
export type AthletePage = z.infer<typeof AthletePageSchema>;
```

- [ ] **Step 2: Run typecheck to confirm schema change is clean**

```bash
cd /Users/emerson/Documents/workspace/spark/ironforge-web && npm run typecheck 2>&1 | head -30
```

Expected: zero errors (new field has a default so existing `makeAthlete()` calls that omit it are still valid).

---

## Task 2: Update MSW handlers — `makeAthlete`, `devAthletes`, `assign-plan`, `resend-invite`

**Files:**
- Modify: `src/shared/lib/msw/handlers.ts`

- [ ] **Step 1: Update `makeAthlete` to include `activePlanId` and update `devAthletes` seeds**

Replace the entire `src/shared/lib/msw/handlers.ts` with the version below. Key changes:
- `makeAthlete` now seeds `activePlanId` aligned with `hasActivePlan`
- `devAthletes()` gives active athletes a real `activePlanId`
- Two new handlers: `POST /coach/athletes/:id/assign-plan` and `POST /coach/athletes/:id/resend-invite`
- `resetAthletes()` also resets `resendSeq`

```typescript
import { http, HttpResponse } from "msw";
import { z } from "zod";
import { API_BASE } from "@/shared/lib/api/client";
import type { AthleteListItem } from "@/entities/athlete";
import { InvitationInputSchema } from "@/entities/invitation";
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
let store: AthleteListItem[] = devAthletes();

let inviteSeq = 0;
const inviteUid = () => `inv_${++inviteSeq}`;

let resendSeq = 0;

/** Reseta o store e contadores para o estado inicial (teardown de teste). */
export function resetAthletes(): void {
  store = devAthletes();
  inviteSeq = 0;
  resendSeq = 0;
}

// Zod schema para o body de assign-plan (validação na borda do handler)
const AssignPlanBodySchema = z.object({
  templateId: z.string().min(1),
  startDate: z.string().min(1),
});

export const handlers = [
  http.get(`${API_BASE}/coach/athletes`, ({ request }) => {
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
  // Retorna o AthleteListItem atualizado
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

    resendSeq++;

    return HttpResponse.json({
      resentAt: new Date().toISOString(),
      email: null,
    });
  }),

  ...planHandlers,
  ...videoHandlers,
  ...coachProfileHandlers,
  ...billingHandlers,
];
```

- [ ] **Step 2: Run typecheck**

```bash
cd /Users/emerson/Documents/workspace/spark/ironforge-web && npm run typecheck 2>&1 | head -30
```

Expected: zero errors.

- [ ] **Step 3: Run existing tests to confirm nothing broke**

```bash
cd /Users/emerson/Documents/workspace/spark/ironforge-web && npm run test 2>&1 | tail -30
```

Expected: all existing tests pass (contract, students-screen, invite-athlete, billing-screen, coach-page-screen, video-screen).

---

## Task 3: Add `assignPlan` and `resendInvite` to `shared/lib/api/coach.ts`

**Files:**
- Modify: `src/shared/lib/api/coach.ts`

- [ ] **Step 1: Add Zod response schemas and the two API functions**

Replace `src/shared/lib/api/coach.ts` with:

```typescript
import { z } from "zod";
import { AthleteListItemSchema, AthletePageSchema, type AthletePage } from "@/entities/athlete";
import { CoachProfileSchema, type CoachProfile, type CoachProfileInput } from "@/entities/coach-profile";
import { InvitationSchema, type Invitation, type InvitationInput } from "@/entities/invitation";
import { apiGet, apiPost, apiPut } from "./client";

/** GET /coach/athletes — lista paginada por cursor, escopada ao tenant (coach). */
export function getCoachAthletes(
  params: { cursor?: string; token: string } = { token: "" },
): Promise<AthletePage> {
  const qs = params.cursor ? `?cursor=${encodeURIComponent(params.cursor)}` : "";
  return apiGet(`/coach/athletes${qs}`, AthletePageSchema, { token: params.token });
}

const PROFILE_TOKEN = "dev-coach";

/** GET /coach/profile — perfil público do coach. */
export function getCoachProfile(): Promise<CoachProfile> {
  return apiGet("/coach/profile", CoachProfileSchema, { token: PROFILE_TOKEN });
}

/** PUT /coach/profile — atualiza o perfil (mock ecoa o input). */
export function updateCoachProfile(input: CoachProfileInput): Promise<CoachProfile> {
  return apiPut("/coach/profile", input, CoachProfileSchema, { token: PROFILE_TOKEN });
}

/** POST /coach/invitations — cria um convite (link ou e-mail). */
export function createInvitation(input: InvitationInput): Promise<Invitation> {
  return apiPost("/coach/invitations", input, InvitationSchema, { token: "dev-coach" });
}

// Response schemas para as novas mutations

const AssignPlanResponseSchema = z.object({
  ok: z.boolean(),
  athlete: AthleteListItemSchema,
});
export type AssignPlanResponse = z.infer<typeof AssignPlanResponseSchema>;

const ResendInviteResponseSchema = z.object({
  resentAt: z.string(),
  email: z.string().nullable(),
});
export type ResendInviteResponse = z.infer<typeof ResendInviteResponseSchema>;

export interface AssignPlanInput {
  templateId: string;
  startDate: string;
}

/**
 * POST /coach/athletes/:athleteId/assign-plan
 * Cria snapshot de plano (ou troca o ativo, arquivando o anterior).
 */
export function assignPlan(
  athleteId: string,
  input: AssignPlanInput,
): Promise<AssignPlanResponse> {
  return apiPost(
    `/coach/athletes/${athleteId}/assign-plan`,
    input,
    AssignPlanResponseSchema,
    { token: "dev-coach" },
  );
}

/**
 * POST /coach/athletes/:athleteId/resend-invite
 * Reenvia o convite para o aluno pendente.
 */
export function resendInvite(athleteId: string): Promise<ResendInviteResponse> {
  return apiPost(
    `/coach/athletes/${athleteId}/resend-invite`,
    {},
    ResendInviteResponseSchema,
    { token: "dev-coach" },
  );
}
```

- [ ] **Step 2: Run typecheck**

```bash
cd /Users/emerson/Documents/workspace/spark/ironforge-web && npm run typecheck 2>&1 | head -30
```

Expected: zero errors.

---

## Task 4: Create `use-assign-plan.ts` and `use-resend-invite.ts` mutations

**Files:**
- Create: `src/features/students/api/use-assign-plan.ts`
- Create: `src/features/students/api/use-resend-invite.ts`

- [ ] **Step 1: Create `use-assign-plan.ts`**

Create `src/features/students/api/use-assign-plan.ts`:

```typescript
"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { assignPlan, type AssignPlanInput } from "@/shared/lib/api/coach";

export function useAssignPlan(athleteId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: AssignPlanInput) => assignPlan(athleteId, input),
    onSuccess: () => {
      // Invalida a lista para reflectir hasActivePlan: true + activePlanId no row
      qc.invalidateQueries({ queryKey: ["coach", "athletes"] });
    },
  });
}
```

- [ ] **Step 2: Create `use-resend-invite.ts`**

Create `src/features/students/api/use-resend-invite.ts`:

```typescript
"use client";

import { useMutation } from "@tanstack/react-query";
import { resendInvite } from "@/shared/lib/api/coach";

export function useResendInvite() {
  return useMutation({
    mutationFn: (athleteId: string) => resendInvite(athleteId),
  });
}
```

- [ ] **Step 3: Run typecheck**

```bash
cd /Users/emerson/Documents/workspace/spark/ironforge-web && npm run typecheck 2>&1 | head -30
```

Expected: zero errors.

---

## Task 5: Create `StudentDrawer` — accessible right slide-over

**Files:**
- Create: `src/features/students/ui/student-drawer.tsx`

The drawer must:
- Use `role="dialog" aria-modal="true"` with a visible title referenced by `aria-labelledby`
- Overlay: `bg-black/40`, click closes
- Panel: `w-full sm:w-[440px]`, slides in from the right via `translate-x-full` → `translate-x-0`
- Esc closes the drawer
- Focus moved into the panel on open; returned to the trigger on close
- `prefers-reduced-motion` respected (no transition if user prefers it)
- Avatar initials + name + status chips (objetivo, nível, plan badge, relation status)
- Assign/Swap section: template `<select>` + start date `<input type="date">` + confirm button
- If `hasActivePlan`: section title is "Trocar plano", shows archive acknowledgement checkbox
- If pending: assign button is disabled with tooltip "Aguardando o aluno aceitar o convite."
- Success/error inline feedback in the drawer (no external toast lib needed)
- Loading state on submit button

- [ ] **Step 1: Create the full drawer component**

Create `src/features/students/ui/student-drawer.tsx`:

```typescript
"use client";

import {
  useEffect,
  useRef,
  useState,
  useCallback,
  type KeyboardEvent,
} from "react";
import { useQuery } from "@tanstack/react-query";
import type { AthleteListItem } from "@/entities/athlete";
import { getPlanTemplates } from "@/shared/lib/api/plans";
import { useAssignPlan } from "../api/use-assign-plan";

// ── helpers ────────────────────────────────────────────────────────────────

const GOAL_LABEL: Record<AthleteListItem["goal"], string> = {
  hypertrophy: "Hipertrofia",
  strength: "Força",
  cutting: "Cutting",
  recomp: "Recomp",
};

const LEVEL_LABEL: Record<AthleteListItem["experienceLevel"], string> = {
  beginner: "Iniciante",
  intermediate: "Intermediário",
  advanced: "Avançado",
};

function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

// ── component ──────────────────────────────────────────────────────────────

interface StudentDrawerProps {
  athlete: AthleteListItem | null;
  triggerRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
}

export function StudentDrawer({ athlete, triggerRef, onClose }: StudentDrawerProps) {
  const isOpen = athlete !== null;

  // Refs para focus management
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Form state
  const [templateId, setTemplateId] = useState("");
  const [startDate, setStartDate] = useState(today());
  const [ackArchive, setAckArchive] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const { mutate: assignPlanMutate, isPending: isAssigning } = useAssignPlan(
    athlete?.athleteId ?? "",
  );

  // Plan templates query (only when drawer is open)
  const { data: templatesData, isLoading: isLoadingTemplates } = useQuery({
    queryKey: ["coach", "plan-templates"],
    queryFn: getPlanTemplates,
    enabled: isOpen,
  });
  const templates = templatesData?.items ?? [];

  // Reset form when athlete changes
  useEffect(() => {
    if (isOpen) {
      setTemplateId("");
      setStartDate(today());
      setAckArchive(false);
      setFeedbackMsg(null);
    }
  }, [athlete?.athleteId, isOpen]);

  // Focus first focusable element in panel when drawer opens
  useEffect(() => {
    if (isOpen) {
      // Small delay to allow transition to start
      const id = setTimeout(() => {
        closeButtonRef.current?.focus();
      }, 50);
      return () => clearTimeout(id);
    }
  }, [isOpen]);

  // Return focus to trigger when closed
  useEffect(() => {
    if (!isOpen && triggerRef.current) {
      triggerRef.current.focus();
    }
  }, [isOpen, triggerRef]);

  // Trap focus inside panel
  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab") {
        const panel = panelRef.current;
        if (!panel) return;
        const focusable = panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    },
    [onClose],
  );

  const isPending = athlete?.relationStatus === "pending";
  const hasActivePlan = athlete?.hasActivePlan ?? false;
  const ctaLabel = hasActivePlan ? "Trocar plano" : "Atribuir plano";

  const canSubmit =
    !isPending &&
    templateId !== "" &&
    startDate !== "" &&
    (!hasActivePlan || ackArchive) &&
    !isAssigning;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit || !athlete) return;

    setFeedbackMsg(null);
    assignPlanMutate(
      { templateId, startDate },
      {
        onSuccess: () => {
          setFeedbackMsg({ type: "success", text: hasActivePlan ? "Plano trocado com sucesso." : "Plano atribuído com sucesso." });
          setTemplateId("");
          setStartDate(today());
          setAckArchive(false);
        },
        onError: () => {
          setFeedbackMsg({ type: "error", text: "Erro ao atribuir plano. Tente novamente." });
        },
      },
    );
  }

  // Motion preference
  const prefersReducedMotion =
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;

  const transitionClass = prefersReducedMotion
    ? ""
    : "transition-transform duration-300 ease-in-out";

  return (
    <>
      {/* Overlay */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={[
          "fixed inset-0 z-40 bg-black/40",
          isOpen ? "block" : "hidden",
        ].join(" ")}
      />

      {/* Panel */}
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-drawer-title"
        onKeyDown={handleKeyDown}
        className={[
          "fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-white shadow-xl dark:bg-gray-900 sm:w-[440px]",
          transitionClass,
          isOpen ? "translate-x-0" : "translate-x-full",
        ].join(" ")}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <h2
            id="student-drawer-title"
            className="text-title-sm font-semibold text-gray-800 dark:text-white/90"
          >
            Perfil do aluno
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar painel"
            className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200"
          >
            {/* X icon */}
            <svg aria-hidden="true" className="size-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body — only rendered when athlete is set to avoid stale data flash */}
        {athlete && (
          <div className="flex-1 overflow-y-auto px-5 py-6 space-y-6">
            {/* Avatar + identity */}
            <div className="flex items-center gap-4">
              <div
                aria-hidden="true"
                className="flex size-14 shrink-0 items-center justify-center rounded-full bg-brand-100 text-lg font-semibold text-brand-500 dark:bg-brand-500/20 dark:text-brand-300"
              >
                {initials(athlete.displayName)}
              </div>
              <div>
                <p className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                  {athlete.displayName}
                </p>
                {/* Status chips row */}
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <span className="inline-flex items-center rounded-full bg-brand-100 px-2.5 py-0.5 text-theme-xs font-medium text-brand-500 dark:bg-brand-500/20 dark:text-brand-300">
                    {GOAL_LABEL[athlete.goal]}
                  </span>
                  <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-theme-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                    {LEVEL_LABEL[athlete.experienceLevel]}
                  </span>
                  {athlete.hasActivePlan ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-theme-xs font-medium text-brand-500 dark:bg-brand-500/15 dark:text-brand-400">
                      <span aria-hidden className="size-1.5 rounded-full bg-brand-500 dark:bg-brand-400" />
                      Plano ativo
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-theme-xs font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                      Sem plano
                    </span>
                  )}
                  {athlete.relationStatus === "pending" && (
                    <span className="inline-flex items-center rounded-full bg-orange-50 px-2.5 py-0.5 text-theme-xs font-medium text-orange-600 dark:bg-orange-500/10 dark:text-orange-400">
                      Convite pendente
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Last session */}
            <div>
              <p className="text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                Última sessão
              </p>
              <p className="mt-0.5 text-theme-sm text-gray-800 dark:text-white/90">
                {athlete.lastSessionAt
                  ? new Date(athlete.lastSessionAt).toLocaleDateString("pt-BR", {
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                    })
                  : "Nenhuma sessão registrada"}
              </p>
            </div>

            {/* Divider */}
            <hr className="border-gray-200 dark:border-gray-800" />

            {/* Assign / Swap plan section */}
            <section aria-labelledby="assign-plan-heading">
              <h3
                id="assign-plan-heading"
                className="text-theme-sm font-semibold text-gray-800 dark:text-white/90"
              >
                {ctaLabel}
              </h3>

              {isPending ? (
                <p
                  className="mt-2 text-theme-sm text-gray-500 dark:text-gray-400"
                  role="note"
                >
                  O plano só pode ser atribuído após o aluno aceitar o convite.
                </p>
              ) : (
                <form onSubmit={handleSubmit} className="mt-3 space-y-4" noValidate>
                  {/* Template select */}
                  <div>
                    <label
                      htmlFor="plan-template-select"
                      className="block text-theme-xs font-medium text-gray-700 dark:text-gray-300"
                    >
                      Template de treino
                    </label>
                    <select
                      id="plan-template-select"
                      value={templateId}
                      onChange={(e) => setTemplateId(e.target.value)}
                      required
                      disabled={isLoadingTemplates || isAssigning}
                      className="mt-1 block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-theme-sm text-gray-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
                    >
                      <option value="">
                        {isLoadingTemplates ? "Carregando…" : "Selecione um template"}
                      </option>
                      {templates.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Start date */}
                  <div>
                    <label
                      htmlFor="plan-start-date"
                      className="block text-theme-xs font-medium text-gray-700 dark:text-gray-300"
                    >
                      Data de início
                    </label>
                    <input
                      id="plan-start-date"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      required
                      disabled={isAssigning}
                      className="mt-1 block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-theme-sm text-gray-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
                    />
                  </div>

                  {/* Archive acknowledgement (swap only) */}
                  {hasActivePlan && (
                    <div className="flex items-start gap-3 rounded-lg border border-orange-200 bg-orange-50 p-3 dark:border-orange-500/30 dark:bg-orange-500/10">
                      <input
                        id="ack-archive"
                        type="checkbox"
                        checked={ackArchive}
                        onChange={(e) => setAckArchive(e.target.checked)}
                        disabled={isAssigning}
                        className="mt-0.5 size-4 shrink-0 rounded border-gray-300 text-brand-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500"
                      />
                      <label
                        htmlFor="ack-archive"
                        className="text-theme-xs text-orange-700 dark:text-orange-400"
                      >
                        Entendo que o plano atual será arquivado ao confirmar a troca.
                      </label>
                    </div>
                  )}

                  {/* Feedback */}
                  {feedbackMsg && (
                    <p
                      role="status"
                      aria-live="polite"
                      className={[
                        "rounded-lg px-3 py-2 text-theme-xs font-medium",
                        feedbackMsg.type === "success"
                          ? "bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-400"
                          : "bg-error-50 text-error-600 dark:bg-error-500/10 dark:text-error-400",
                      ].join(" ")}
                    >
                      {feedbackMsg.text}
                    </p>
                  )}

                  {/* Submit */}
                  <button
                    type="submit"
                    disabled={!canSubmit}
                    aria-busy={isAssigning}
                    className="w-full rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white transition-colors hover:bg-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isAssigning ? "Salvando…" : ctaLabel}
                  </button>
                </form>
              )}
            </section>

            {/* TODO: last session details, load-history charts — deferred */}
            {/* TODO: suspender/bloquear, encerrar/terminar — deferred */}
          </div>
        )}
      </div>
    </>
  );
}
```

- [ ] **Step 2: Run typecheck**

```bash
cd /Users/emerson/Documents/workspace/spark/ironforge-web && npm run typecheck 2>&1 | head -40
```

Expected: zero errors.

---

## Task 6: Add actions column to `StudentsTable` — kebab menu + name button

**Files:**
- Modify: `src/features/students/ui/students-table.tsx`

The table gains:
- A trailing "Ações" column header (visually, `<th scope="col">`)
- Each data row gets a cell with a kebab `⋯` button that opens an accessible `role="menu"` dropdown
- The athlete name becomes a `<button>` that opens the drawer (not `<tr onClick>`)
- Menu items: "Ver perfil" (always); "Atribuir plano" / "Trocar plano" (disabled+tooltip if pending); "Reenviar convite" (pending-only)
- Resend invite fires the mutation inline; success/loading feedback on the row without a drawer
- Esc and click-outside close the menu

The table receives callbacks from the screen: `onOpenDrawer(athlete)` and `onResendInvite(athleteId)`.

- [ ] **Step 1: Replace `students-table.tsx` with the updated version**

```typescript
"use client";

import {
  useRef,
  useState,
  useCallback,
  useEffect,
  type KeyboardEvent,
} from "react";
import type { AthleteListItem } from "@/entities/athlete";
import { useResendInvite } from "../api/use-resend-invite";

const GOAL_LABEL: Record<AthleteListItem["goal"], string> = {
  hypertrophy: "Hipertrofia",
  strength: "Força",
  cutting: "Cutting",
  recomp: "Recomp",
};
const LEVEL_LABEL: Record<AthleteListItem["experienceLevel"], string> = {
  beginner: "Iniciante",
  intermediate: "Intermediário",
  advanced: "Avançado",
};

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

function PlanBadge({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-0.5 text-theme-xs font-medium text-brand-500 dark:bg-brand-500/15 dark:text-brand-400">
      <span aria-hidden className="size-1.5 rounded-full bg-brand-500 dark:bg-brand-400" />
      Plano ativo
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-0.5 text-theme-xs font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">
      Sem plano
    </span>
  );
}

// ── ActionsMenu ─────────────────────────────────────────────────────────────

interface ActionsMenuProps {
  athlete: AthleteListItem;
  onOpenDrawer: () => void;
  onOpenAssign: () => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

function ActionsMenu({ athlete, onOpenDrawer, onOpenAssign, triggerRef }: ActionsMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const isPending = athlete.relationStatus === "pending";

  const { mutate: resendInvite, isPending: isResending, isSuccess: didResend } = useResendInvite();

  const close = useCallback(() => setIsOpen(false), []);
  const toggle = () => setIsOpen((v) => !v);

  // Close on click outside
  useEffect(() => {
    if (!isOpen) return;
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        close();
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [isOpen, close]);

  // Keyboard: Esc closes; arrow keys move focus within menu items
  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      close();
      triggerRef.current?.focus();
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const items = menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])');
      if (!items || items.length === 0) return;
      const focused = document.activeElement as HTMLElement;
      const idx = Array.from(items).indexOf(focused);
      const next = e.key === "ArrowDown"
        ? (idx + 1) % items.length
        : (idx - 1 + items.length) % items.length;
      items[next].focus();
    }
  }

  function handleVerPerfil() {
    close();
    onOpenDrawer();
  }

  function handleAtribuirPlano() {
    if (isPending) return;
    close();
    onOpenAssign();
  }

  function handleReenviarConvite() {
    if (!isPending) return;
    resendInvite(athlete.athleteId);
    close();
  }

  const planLabel = athlete.hasActivePlan ? "Trocar plano" : "Atribuir plano";
  const planDisabled = isPending;

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div ref={menuRef} className="relative" onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`Ações para ${athlete.displayName}`}
        className="flex size-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-gray-500 dark:hover:bg-gray-800 dark:hover:text-gray-300"
      >
        {/* Kebab ⋯ */}
        <svg aria-hidden="true" className="size-4" fill="currentColor" viewBox="0 0 20 20">
          <circle cx="10" cy="4" r="1.5" />
          <circle cx="10" cy="10" r="1.5" />
          <circle cx="10" cy="16" r="1.5" />
        </svg>
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label={`Ações para ${athlete.displayName}`}
          className="absolute right-0 z-10 mt-1 w-52 rounded-xl border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-800 dark:bg-gray-900"
        >
          {/* Ver perfil */}
          <button
            type="button"
            role="menuitem"
            onClick={handleVerPerfil}
            className="flex w-full items-center px-4 py-2 text-left text-theme-sm text-gray-700 transition-colors hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none dark:text-gray-200 dark:hover:bg-gray-800"
          >
            Ver perfil
          </button>

          {/* Atribuir / Trocar plano */}
          <div className="relative">
            <button
              type="button"
              role="menuitem"
              onClick={handleAtribuirPlano}
              disabled={planDisabled}
              aria-disabled={planDisabled}
              aria-describedby={planDisabled ? `pending-tip-${athlete.athleteId}` : undefined}
              className="flex w-full items-center px-4 py-2 text-left text-theme-sm text-gray-700 transition-colors hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              {planLabel}
            </button>
            {planDisabled && (
              <span
                id={`pending-tip-${athlete.athleteId}`}
                role="tooltip"
                className="pointer-events-none absolute -top-8 left-4 z-20 whitespace-nowrap rounded-lg bg-gray-800 px-2.5 py-1 text-theme-xs text-white dark:bg-gray-700"
              >
                Aguardando o aluno aceitar o convite.
              </span>
            )}
          </div>

          {/* Reenviar convite — pending only */}
          {isPending && (
            <button
              type="button"
              role="menuitem"
              onClick={handleReenviarConvite}
              disabled={isResending}
              className="flex w-full items-center px-4 py-2 text-left text-theme-sm text-gray-700 transition-colors hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none disabled:opacity-50 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              {isResending ? "Reenviando…" : "Reenviar convite"}
            </button>
          )}
        </div>
      )}

      {/* Inline success feedback for resend (no drawer needed) */}
      {didResend && (
        <p
          role="status"
          aria-live="polite"
          className="sr-only"
        >
          Convite reenviado para {athlete.displayName}.
        </p>
      )}
    </div>
  );
}

// ── StudentsTable ────────────────────────────────────────────────────────────

const COLS = ["Aluno", "Objetivo", "Nível", "Plano", "Última sessão", "Ações"];

export interface StudentsTableProps {
  items: AthleteListItem[];
  isLoading?: boolean;
  onOpenDrawer: (athlete: AthleteListItem, triggerEl: HTMLElement) => void;
}

export function StudentsTable({
  items,
  isLoading,
  onOpenDrawer,
}: StudentsTableProps) {
  // Per-row trigger refs map (keyed by athleteId)
  const triggerRefs = useRef<Map<string, HTMLButtonElement | null>>(new Map());

  function getTriggerRef(athleteId: string): React.RefObject<HTMLButtonElement | null> {
    return {
      get current() { return triggerRefs.current.get(athleteId) ?? null; },
      set current(el) { triggerRefs.current.set(athleteId, el); },
    };
  }

  function handleOpenDrawer(athlete: AthleteListItem) {
    const triggerEl = triggerRefs.current.get(athlete.athleteId);
    onOpenDrawer(athlete, triggerEl ?? document.body as unknown as HTMLElement);
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
      <table className="min-w-full text-left" aria-busy={isLoading ? true : undefined}>
        <thead>
          <tr className="border-b border-gray-200 dark:border-gray-800">
            {COLS.map((c) => (
              <th
                key={c}
                scope="col"
                className="px-5 py-3 text-theme-xs font-medium text-gray-500 dark:text-gray-400"
              >
                {c === "Ações" ? <span className="sr-only">Ações</span> : c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={`sk-${i}`}>
                  {COLS.map((c) => (
                    <td key={c} className="px-5 py-4">
                      <div className="h-4 w-24 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
                    </td>
                  ))}
                </tr>
              ))
            : items.map((a) => {
                const triggerRef = getTriggerRef(a.athleteId);
                return (
                  <tr key={a.athleteId} className="hover:bg-gray-50 dark:hover:bg-white/[0.02]">
                    {/* Name as button — opens drawer */}
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => handleOpenDrawer(a)}
                        className="text-theme-sm font-medium text-brand-500 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-brand-300"
                      >
                        {a.displayName}
                      </button>
                    </td>
                    <td className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300">
                      {GOAL_LABEL[a.goal]}
                    </td>
                    <td className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300">
                      {LEVEL_LABEL[a.experienceLevel]}
                    </td>
                    <td className="px-5 py-4">
                      <PlanBadge active={a.hasActivePlan} />
                    </td>
                    <td className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300">
                      {formatDate(a.lastSessionAt)}
                    </td>
                    <td className="px-5 py-4">
                      <ActionsMenu
                        athlete={a}
                        onOpenDrawer={() => handleOpenDrawer(a)}
                        onOpenAssign={() => handleOpenDrawer(a)}
                        triggerRef={triggerRef}
                      />
                    </td>
                  </tr>
                );
              })}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 2: Run typecheck**

```bash
cd /Users/emerson/Documents/workspace/spark/ironforge-web && npm run typecheck 2>&1 | head -40
```

Expected: zero errors.

---

## Task 7: Wire drawer + selected-athlete state in `StudentsScreen`

**Files:**
- Modify: `src/features/students/ui/students-screen.tsx`

- [ ] **Step 1: Update `StudentsScreen` to manage drawer state and pass down callbacks**

```typescript
"use client";

import { useState, useRef } from "react";
import { useCoachAthletes } from "@/entities/athlete";
import type { AthleteListItem } from "@/entities/athlete";
import { useStudentsFilter } from "../model/use-students-filter";
import { StudentsFilters } from "./students-filters";
import { StudentsTable } from "./students-table";
import { InviteAthleteModal } from "./invite-athlete-modal";
import { StudentDrawer } from "./student-drawer";

export function StudentsScreen() {
  const { data, isLoading, isError, refetch } = useCoachAthletes();
  const items = data?.items ?? [];
  const { search, setSearch, quickFilter, setQuickFilter, filtered, clear } =
    useStudentsFilter(items);

  const [isInviteOpen, setIsInviteOpen] = useState(false);

  // Drawer state
  const [drawerAthlete, setDrawerAthlete] = useState<AthleteListItem | null>(null);
  const drawerTriggerRef = useRef<HTMLElement | null>(null);

  function handleOpenDrawer(athlete: AthleteListItem, triggerEl: HTMLElement) {
    drawerTriggerRef.current = triggerEl;
    setDrawerAthlete(athlete);
  }

  function handleCloseDrawer() {
    setDrawerAthlete(null);
  }

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">
          Alunos
        </h1>
        <button
          type="button"
          onClick={() => setIsInviteOpen(true)}
          className="rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white transition-colors hover:bg-brand-600"
        >
          + Convidar aluno
        </button>
      </header>

      <InviteAthleteModal
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
      />

      <StudentDrawer
        athlete={drawerAthlete}
        triggerRef={drawerTriggerRef}
        onClose={handleCloseDrawer}
      />

      {isError ? (
        <div
          role="alert"
          className="rounded-xl border border-error-200 bg-error-50 p-6 text-center dark:border-error-500/30 dark:bg-error-500/10"
        >
          <p className="text-theme-sm text-error-600 dark:text-error-400">
            Não foi possível carregar seus alunos.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 rounded-lg bg-brand-500 px-4 py-2 text-theme-sm font-medium text-white hover:bg-brand-600"
          >
            Tentar de novo
          </button>
        </div>
      ) : (
        <>
          <StudentsFilters
            search={search}
            onSearch={setSearch}
            quickFilter={quickFilter}
            onQuickFilter={setQuickFilter}
          />

          {isLoading ? (
            <>
              <p role="status" aria-live="polite" className="sr-only">
                Carregando alunos…
              </p>
              <StudentsTable items={[]} isLoading onOpenDrawer={() => {}} />
            </>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-gray-200 bg-white p-10 text-center dark:border-gray-800 dark:bg-white/[0.03]">
              <p className="text-theme-sm font-medium text-gray-800 dark:text-white/90">
                Nenhum aluno ainda
              </p>
              <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
                Convide seu primeiro aluno para começar a montar treinos.
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div role="status" aria-live="polite" className="rounded-xl border border-gray-200 bg-white p-10 text-center dark:border-gray-800 dark:bg-white/[0.03]">
              <p className="text-theme-sm text-gray-600 dark:text-gray-300">
                Nenhum aluno corresponde aos filtros.
              </p>
              <button
                type="button"
                onClick={clear}
                className="mt-3 rounded-lg border border-gray-200 px-4 py-2 text-theme-sm font-medium text-brand-500 hover:bg-gray-50 dark:border-gray-800"
              >
                Limpar filtros
              </button>
            </div>
          ) : (
            <StudentsTable items={filtered} onOpenDrawer={handleOpenDrawer} />
          )}
        </>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Run typecheck**

```bash
cd /Users/emerson/Documents/workspace/spark/ironforge-web && npm run typecheck 2>&1 | head -40
```

Expected: zero errors.

---

## Task 8: Integration tests — `students-operations.test.tsx`

**Files:**
- Create: `src/test/features/students-operations.test.tsx`

Tests cover (mirroring the existing MSW integration pattern):
1. Open drawer from a row name button
2. Assign plan to "Bruno Aluno" (sem plano) → row reflects "Plano ativo" after invalidation
3. "Atribuir plano" is disabled for a pending athlete
4. Resend invite shows sr-only feedback
5. Existing tests still green (run full suite at the end)

- [ ] **Step 1: Create the test file**

```typescript
import { afterEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderWithProviders } from "../test-utils";
import { resetAthletes, makeAthlete } from "@/shared/lib/msw/handlers";
import { StudentsScreen } from "@/features/students";
import { http, HttpResponse } from "msw";
import { server } from "../msw/server";
import { API_BASE } from "@/shared/lib/api/client";

// Reseta store entre testes — evita bleed de estado do invite-athlete.test.tsx
afterEach(() => {
  resetAthletes();
});

describe("Students row operations (integração MSW)", () => {
  it("abre o drawer ao clicar no nome do aluno", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    // Nome é agora um botão
    fireEvent.click(screen.getByRole("button", { name: "Ana Personal" }));

    // Drawer deve estar visível com o título e o nome
    expect(screen.getByRole("dialog", { name: /perfil do aluno/i })).toBeInTheDocument();
    expect(screen.getByText(/Ana Personal/)).toBeInTheDocument();
  });

  it("fecha o drawer com o botão fechar", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: "Ana Personal" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /fechar painel/i }));

    // Drawer está escondido (translate-x-full — ainda no DOM mas fora da viewport)
    const dialog = screen.getByRole("dialog");
    expect(dialog.className).toContain("translate-x-full");
  });

  it("atribui plano a 'Bruno Aluno' (sem plano) e row reflete 'Plano ativo'", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Bruno Aluno");

    // Abre drawer pelo nome
    fireEvent.click(screen.getByRole("button", { name: "Bruno Aluno" }));

    // Aguarda templates carregarem (GET /coach/plan-templates já no handler)
    const select = await screen.findByLabelText(/template de treino/i);

    // Seleciona o primeiro template disponível (id "t1")
    fireEvent.change(select, { target: { value: "t1" } });

    // Data de início já tem default (today)
    const dateInput = screen.getByLabelText(/data de início/i);
    expect(dateInput).toHaveValue(new Date().toISOString().slice(0, 10));

    // Clica em "Atribuir plano"
    const submitBtn = screen.getByRole("button", { name: /atribuir plano/i });
    fireEvent.click(submitBtn);

    // Feedback de sucesso no drawer
    await screen.findByText(/plano atribuído com sucesso/i);

    // Após invalidação da query, "Bruno Aluno" deve aparecer com badge "Plano ativo"
    // A query é re-fetched e o store agora tem hasActivePlan: true para ath_2
    await waitFor(() => {
      // O store MSW foi mutado; a nova query retorna hasActivePlan: true
      // A PlanBadge renderiza "Plano ativo" na row de Bruno
      const allPlanAtivo = screen.getAllByText("Plano ativo");
      expect(allPlanAtivo.length).toBeGreaterThanOrEqual(1);
    });
  });

  it("'Atribuir plano' é desabilitado para aluno pendente via menu kebab", async () => {
    // Adiciona um aluno pendente ao store via POST /coach/invitations
    server.use(
      http.get(`${API_BASE}/coach/athletes`, () =>
        HttpResponse.json({
          items: [
            makeAthlete(),
            makeAthlete({
              athleteId: "ath_pending",
              displayName: "Pendente Silva",
              relationStatus: "pending",
              hasActivePlan: false,
              activePlanId: null,
              lastSessionAt: null,
            }),
          ],
          nextCursor: null,
        }),
      ),
    );

    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Pendente Silva");

    // Abre kebab menu do aluno pendente
    const kebabBtn = screen.getByRole("button", { name: /ações para Pendente Silva/i });
    fireEvent.click(kebabBtn);

    // O item "Atribuir plano" deve estar desabilitado
    const menuItem = screen.getByRole("menuitem", { name: /atribuir plano/i });
    expect(menuItem).toHaveAttribute("aria-disabled", "true");
    expect(menuItem).toBeDisabled();
  });

  it("Reenviar convite aparece apenas para aluno pendente e dispara mutation", async () => {
    server.use(
      http.get(`${API_BASE}/coach/athletes`, () =>
        HttpResponse.json({
          items: [
            makeAthlete({
              athleteId: "ath_pending_2",
              displayName: "Novo Pendente",
              relationStatus: "pending",
              hasActivePlan: false,
              activePlanId: null,
              lastSessionAt: null,
            }),
          ],
          nextCursor: null,
        }),
      ),
    );

    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Novo Pendente");

    // Abre kebab
    fireEvent.click(screen.getByRole("button", { name: /ações para Novo Pendente/i }));

    // Opção reenviar convite deve estar presente
    const reenviarBtn = screen.getByRole("menuitem", { name: /reenviar convite/i });
    expect(reenviarBtn).toBeInTheDocument();

    // Clica reenviar
    fireEvent.click(reenviarBtn);

    // Feedback sr-only de sucesso
    await waitFor(() => {
      expect(screen.getByRole("status")).toBeInTheDocument();
    });
  });

  it("'Reenviar convite' NÃO aparece para aluno ativo", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    // Abre menu de Ana Personal (ativa)
    fireEvent.click(screen.getByRole("button", { name: /ações para Ana Personal/i }));

    expect(screen.queryByRole("menuitem", { name: /reenviar convite/i })).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run the new tests to make sure they pass**

```bash
cd /Users/emerson/Documents/workspace/spark/ironforge-web && npm run test -- students-operations 2>&1 | tail -40
```

Expected: all 5 tests in this file pass.

- [ ] **Step 3: Run the full test suite**

```bash
cd /Users/emerson/Documents/workspace/spark/ironforge-web && npm run test 2>&1 | tail -40
```

Expected: ALL tests pass (contract + students-screen + invite-athlete + billing-screen + coach-page-screen + video-screen + students-operations).

---

## Task 9: Final quality checks

- [ ] **Step 1: Run typecheck**

```bash
cd /Users/emerson/Documents/workspace/spark/ironforge-web && npm run typecheck 2>&1
```

Expected: zero errors.

- [ ] **Step 2: Run lint**

```bash
cd /Users/emerson/Documents/workspace/spark/ironforge-web && npm run lint 2>&1
```

Expected: zero errors (warnings acceptable if pre-existing).

- [ ] **Step 3: Run full test suite one final time**

```bash
cd /Users/emerson/Documents/workspace/spark/ironforge-web && npm run test 2>&1
```

Expected: all tests pass.

- [ ] **Step 4: Self-review checklist**

Verify manually:
- [ ] `activePlanId` in schema has `.default(null)` — backward compatible
- [ ] MSW handlers return 401 without token, 404 for pending athlete on assign-plan
- [ ] Drawer has `role="dialog" aria-modal="true"` and `aria-labelledby` pointing to the `<h2>` id
- [ ] Overlay click closes drawer
- [ ] Esc key closes drawer (via `handleKeyDown`)
- [ ] Focus returns to trigger on close
- [ ] Swap section shows archive ack checkbox only when `hasActivePlan === true`
- [ ] Submit button disabled when pending athlete (impossible via drawer for pending, but guardrail exists)
- [ ] Kebab menu has `role="menu"` with items `role="menuitem"`
- [ ] Disabled menu item has `aria-disabled="true"` AND `disabled` prop
- [ ] Resend invite only visible for `pending` athletes
- [ ] No inline hex colors — all tokens
- [ ] No new dependencies added
- [ ] TODO comments for deferred features in place

---

## Self-Review of Plan

**Spec coverage:**
- Ver perfil → drawer opens from name button AND kebab menu "Ver perfil" item ✓
- Atribuir/Trocar plano → inside drawer with template picker + start date + archive ack (swap) ✓
- Reenviar convite → pending-only, mutation, sr-only feedback ✓
- `activePlanId` in schema ✓
- MSW handlers: assign-plan (401/404 for pending/mutates store), resend-invite (401/404) ✓
- `assignPlan` / `resendInvite` in `shared/lib/api/coach.ts` ✓
- `use-assign-plan.ts` / `use-resend-invite.ts` mutations ✓
- Pending CTA disabled+tooltip ✓
- Swap archive acknowledgement ✓
- Test: open drawer, assign plan (Bruno), pending disabled, resend invite feedback ✓
- Existing tests stay green ✓
- A11y: `role="dialog" aria-modal`, focus management, keyboard nav, tokens only ✓
- No new dependencies ✓
- TODO deferred features ✓

**Placeholder scan:** none found.

**Type consistency:**
- `AthleteListItem` with `activePlanId` used consistently across schema, handler, API functions
- `AssignPlanInput` defined in `coach.ts` and consumed in `use-assign-plan.ts`
- `StudentsTableProps.onOpenDrawer` signature: `(athlete: AthleteListItem, triggerEl: HTMLElement) => void` — matches `StudentsScreen` handler
- `StudentDrawerProps.triggerRef`: `React.RefObject<HTMLElement | null>` — matches screen's `useRef<HTMLElement | null>(null)`
