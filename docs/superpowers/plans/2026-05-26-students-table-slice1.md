# Students Table (Slice 1) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:executing-plans (inline) to implement task-by-task. Steps use checkbox (`- [ ]`).

**Goal:** Entregar a tabela de alunos do painel (lista + busca + filtros rápidos + estados) lendo `getCoachAthletes` via MSW, funcionando no browser e coberta por testes.

**Architecture:** FSD-lite. Lógica de filtro **pura** em `entities/athlete/lib`. Dados via TanStack Query (`features/students/api`). UI em `features/students/ui`. MSW reusado em dev (browser) e testes (node), handlers canônicos em `shared/lib/msw`.

**Tech Stack:** Next 16 (App Router), React 19, TanStack Query 5, Zod 4, MSW 2, Vitest 4 + Testing Library.

**Spec:** `docs/superpowers/specs/2026-05-26-students-table-slice1-design.md`

---

## Task 0: Dependências e infra de mock

**Files:**
- Modify: `package.json` (+ `@tanstack/react-query`)
- Create: `public/mockServiceWorker.js` (via `npx msw init public`)
- Create: `src/shared/lib/msw/handlers.ts`, `src/shared/lib/msw/browser.ts`, `src/shared/lib/msw/init.ts`
- Modify: `src/test/msw/server.ts`, `src/test/msw/handlers.ts` (re-export de shared)

- [ ] Adicionar `@tanstack/react-query@^5.100.14`, `npm install`, `npx msw init public --save`.
- [ ] Mover handlers/`makeAthlete` para `shared/lib/msw/handlers.ts`; `test/msw/handlers.ts` re-exporta; `browser.ts` = `setupWorker(...handlers)`; `init.ts` = `startMocksInDev()` (só quando `NEXT_PUBLIC_API_MOCK === "enabled"`).
- [ ] `npm run test` continua verde (contrato).

## Task 1: `filterAthletes` (lógica pura) — TDD

**Files:**
- Create: `src/entities/athlete/lib/filter.ts`, `src/test/entities/athlete/filter.test.ts`
- Modify: `src/entities/athlete/index.ts`

- [ ] **RED** — escrever `filter.test.ts`: busca ignora acento/caixa; `no_plan` (hasActivePlan=false); `inactive` (lastSessionAt null OU >7d antes de `now`); `goal`; combinação busca+filtro.
- [ ] Rodar `npm run test src/test/entities/athlete/filter.test.ts` → FAIL (módulo inexistente).
- [ ] **GREEN** — implementar:
```ts
import type { AthleteListItem, GoalSchema } from "../schema";
import type { z } from "zod";
type Goal = z.infer<typeof GoalSchema>;
export type QuickFilter =
  | { kind: "all" } | { kind: "no_plan" } | { kind: "inactive" } | { kind: "goal"; goal: Goal };
export type FilterCriteria = { search: string; quickFilter: QuickFilter; now?: number };
const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
export function filterAthletes(items: AthleteListItem[], c: FilterCriteria): AthleteListItem[] {
  const now = c.now ?? Date.now();
  const q = norm(c.search.trim());
  return items.filter((a) => {
    if (q && !norm(a.displayName).includes(q)) return false;
    switch (c.quickFilter.kind) {
      case "no_plan": return !a.hasActivePlan;
      case "inactive": return a.lastSessionAt == null || now - Date.parse(a.lastSessionAt) > SEVEN_DAYS;
      case "goal": return a.goal === c.quickFilter.goal;
      default: return true;
    }
  });
}
```
- [ ] Exportar de `index.ts`. Rodar teste → PASS.

## Task 2: TanStack Query — provider + hook

**Files:**
- Create: `src/shared/lib/query/query-client.ts`, `src/shared/lib/query/query-provider.tsx`
- Create: `src/features/students/api/use-coach-athletes.ts`

- [ ] `makeQueryClient()` (defaults: `retry: 1`, `staleTime: 30_000`). `QueryProvider` Client Component com `useState(makeQueryClient)`.
- [ ] `useCoachAthletes()`:
```ts
"use client";
import { useQuery } from "@tanstack/react-query";
import { getCoachAthletes } from "@/shared/lib/api/coach";
export function useCoachAthletes() {
  return useQuery({ queryKey: ["coach", "athletes"], queryFn: () => getCoachAthletes({ token: "dev-coach" }) });
}
```

## Task 3: `useStudentsFilter` (model)

**Files:** Create `src/features/students/model/use-students-filter.ts`

- [ ] Hook com `useState` de `search` e `quickFilter` + `useMemo` chamando `filterAthletes`. Retorna `{ search, setSearch, quickFilter, setQuickFilter, filtered, clear }`.

## Task 4: Componentes apresentacionais

**Files:** Create `src/features/students/ui/students-filters.tsx`, `src/features/students/ui/students-table.tsx`

- [ ] `StudentsFilters`: `<label>` + input de busca; chips num `role="group"` com `aria-pressed`; select de objetivo. Tokens forest.
- [ ] `StudentsTable`: `<table>` com `<th scope="col">`; props `{ items, isLoading }`; quando `isLoading` → 5 linhas skeleton. Status por texto+ícone.

## Task 5: `StudentsScreen` + teste de integração — TDD

**Files:**
- Create: `src/features/students/ui/students-screen.tsx`, `src/features/students/index.ts`
- Create: `src/test/features/students-screen.test.tsx`
- Create: `src/test/test-utils.tsx` (render com QueryProvider)

- [ ] **RED** — `students-screen.test.tsx`: loading→dados (2 linhas), vazio (CTA), erro (override 500 → "Tentar de novo"), busca filtra, filtro rápido filtra, limpar filtros restaura. `render` envolve com `QueryProvider`.
- [ ] Rodar → FAIL.
- [ ] **GREEN** — `StudentsScreen` (client): usa `useCoachAthletes` + `useStudentsFilter(data.items ?? [])`; ramos `isLoading`/`isError`(+refetch)/empty(items 0)/empty-pós-filtro/lista. `index.ts` exporta `StudentsScreen`.
- [ ] Rodar → PASS. Suite inteira verde.

## Task 6: Rota + wiring de providers + MSW dev

**Files:**
- Create: `src/app/(admin)/students/page.tsx`
- Modify: `src/app/layout.tsx` (envolver com `QueryProvider` + iniciar MSW em dev)

- [ ] `students/page.tsx` → `export default function Page(){ return <StudentsScreen/> }`.
- [ ] `layout.tsx`: `<QueryProvider>` ao redor de `ThemeProvider/SidebarProvider`; iniciar worker MSW quando mock habilitado (componente client `MswGate` ou efeito).
- [ ] (Opcional) adicionar item "Alunos" no `AppSidebar` apontando `/students`.

## Task 7: Verificação (verification-before-completion)

- [ ] `npm run typecheck` → exit 0.
- [ ] `npm run lint` → 0 erros.
- [ ] `npm run test` → tudo verde, saída limpa.
- [ ] `npm run build` → sucesso, `/students` na lista de rotas.
- [ ] `NEXT_PUBLIC_API_MOCK=enabled npm run dev` → abrir `/students`, ver tabela com 2 alunos, testar busca/filtros.
- [ ] Acionar `web-platform-specialist` (requesting-code-review) para revisão.

---

## Self-Review
- **Spec coverage:** tabela (T4/T5), busca+filtros (T1/T3/T4), estados (T5), MSW dev (T0/T6), testes (T1/T5), a11y (T4). ✔
- **Placeholders:** nenhum; código-chave inline. Componentes de UI (T4) e wiring (T6) têm contrato claro; código completo sai na execução.
- **Type consistency:** `QuickFilter`/`FilterCriteria` usados igual em T1↔T3↔T5; `useCoachAthletes` retorna `{data,isLoading,isError,refetch}` consumidos em T5. ✔
