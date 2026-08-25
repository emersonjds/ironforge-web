# Design — Gestão de Alunos, Slice 1: Tabela + Filtros + Estados

> **Data:** 2026-05-26 · **Método:** Superpowers (brainstorming → writing-plans → TDD → executing) · **Spec-mãe:** [`docs/specs/students-management.md`](../../specs/students-management.md) · **Status:** aprovado (design), aguardando revisão do spec escrito.

## Objetivo
Entregar, via TDD, a **tabela de alunos** do painel do personal: lista vinda de `getCoachAthletes` (mockada por MSW), busca por nome, filtros rápidos e todos os estados de UI. É a primeira fatia funcional e testável de [`students-management`](../../specs/students-management.md).

## Escopo (YAGNI)
**Entra:**
- Tabela de alunos (Client Component, base TailAdmin) com colunas: aluno (avatar+nome), objetivo, nível, plano (status), última sessão.
- **Busca** por nome (case-insensitive, ignora acentos).
- **Filtros rápidos:** `todos`, `sem plano ativo`, `inativos 7d+`, `por objetivo` (hypertrophy/strength/cutting/recomp).
- **Estados:** loading (skeleton), erro (+ retry via refetch), vazio (sem alunos → CTA convite desabilitado), vazio-pós-filtro (+ limpar filtros).
- Filtragem **client-side** sobre a primeira página retornada.

**Fora (slices futuros):** convite/deep link, drawer de perfil, histórico de carga, ações em massa, paywall (`maxAthletes`), filtragem/paginação server-side, suspender/encerrar.

## Abordagem escolhida (A)
TanStack Query (client) + MSW também no browser em desenvolvimento, reusando os mesmos handlers dos testes. Justificativa: único caminho que **roda no browser sem backend** e mantém o contrato MSW como fonte única, alinhado a `frontend-architecture.md` ("server state → TanStack Query"). Alternativas B (RSC) e C (fixture) descartadas — ver `students-management.md` e o histórico do brainstorming.

## Arquitetura (FSD-lite)
```
src/
├── entities/athlete/
│   ├── schema.ts                    (existe)
│   ├── lib/filter.ts                🆕 filterAthletes(items, criteria) — PURA
│   └── index.ts                     ✏️ + export de filterAthletes e tipos
├── features/students/
│   ├── api/use-coach-athletes.ts    🆕 hook TanStack Query (queryKey ["coach","athletes"])
│   ├── model/use-students-filter.ts 🆕 useState {search, quickFilter} + lista derivada
│   ├── ui/students-filters.tsx      🆕 input de busca + chips (role=group, aria-pressed)
│   ├── ui/students-table.tsx        🆕 tabela apresentacional + linhas skeleton
│   ├── ui/students-screen.tsx       🆕 compõe; trata loading/erro/empty
│   └── index.ts                     🆕 public API → StudentsScreen
├── shared/lib/
│   ├── api/{client.ts,coach.ts}     (existem)
│   ├── query/query-client.ts        🆕 makeQueryClient()
│   ├── query/query-provider.tsx     🆕 <QueryProvider> (Client Component)
│   └── msw/
│       ├── handlers.ts              🆕 handlers canônicos + makeAthlete (movidos de test/)
│       ├── browser.ts               🆕 setupWorker(...handlers)
│       └── init.ts                  🆕 startMocksInDev() — só quando mock habilitado
├── app/(admin)/students/page.tsx    🆕 rota → <StudentsScreen/>
└── app/layout.tsx                   ✏️ embrulha children com <QueryProvider> + init MSW (dev)
public/mockServiceWorker.js           🆕 gerado por `npx msw init public`
src/test/msw/server.ts                ✏️ passa a importar handlers de shared/lib/msw/handlers
```

**Tipo de filtro (remove ambiguidade):**
```ts
type QuickFilter =
  | { kind: "all" }
  | { kind: "no_plan" }          // hasActivePlan === false
  | { kind: "inactive" }         // lastSessionAt nulo OU > 7 dias antes de `now`
  | { kind: "goal"; goal: Goal } // "por objetivo": select define o goal
type FilterCriteria = { search: string; quickFilter: QuickFilter; now?: number };
```
Os chips `Todos / Sem plano / Inativos` setam `kind` direto; o controle "Objetivo ▾" (select) seta `{ kind: "goal", goal }`.

**Contrato de cada unidade:**
- `filterAthletes(items, { search, quickFilter, now })` → `AthleteListItem[]`. Pura, sem React, testável isolada. `now` é opcional (default `Date.now()`) e injetável no teste para tornar "inativos 7d+" determinístico. Busca: case-insensitive e ignora acentos (normaliza com `String.normalize("NFD")`).
- `useCoachAthletes()` → wrapper TanStack Query de `getCoachAthletes`; expõe `{ data, isLoading, isError, refetch }`.
- `useStudentsFilter(items)` → `{ search, setSearch, quickFilter, setQuickFilter, filtered }`.
- `StudentsScreen` → orquestra; sem lógica de negócio (delega à lib pura).

## Fluxo de dados
`StudentsScreen` → `useCoachAthletes()` (TanStack Query → `getCoachAthletes` → `apiGet` → MSW [browser em dev / node em teste] → **parse Zod na borda**) → `AthletePage`. `useStudentsFilter(page.items)` mantém `{search, quickFilter}` e devolve `filtered` via `filterAthletes`. A tabela renderiza `filtered` ou o estado atual.

## Erros, estados e acessibilidade
- `isLoading` → 5 linhas skeleton. `isError` → painel de erro + botão "Tentar de novo" (`refetch`). `items.length === 0` → empty com CTA "Convidar aluno" (desabilitado neste slice). `filtered.length === 0 && items.length > 0` → "Nenhum aluno corresponde" + "Limpar filtros".
- Tabela com `<th scope="col">`, navegável por teclado; chips num `role="group"` com `aria-pressed`; busca com `<label>`; status (plano/atividade) por texto + ícone, nunca só cor; contraste AA light/dark (tokens forest).

## Testes (TDD)
- **Unit pura:** `src/test/entities/athlete/filter.test.ts` — busca (com acento), cada filtro rápido, combinação busca+filtro, `now` injetado para "inativos 7d+".
- **Integração (MSW + Testing Library):** `src/test/features/students-screen.test.tsx` — loading→dados, vazio, erro, busca filtra linhas, filtro rápido filtra linhas, "limpar filtros" restaura.
- **Contrato existente** `coach-athletes.contract.test.ts` permanece verde.

## Dependências novas
- `@tanstack/react-query` `^5.100.14`. (MSW já instalado.)

## Verificação de conclusão (verification-before-completion)
`npm run typecheck` + `npm run lint` + `npm run test` verdes **com saída limpa**, e `npm run dev` exibindo a tabela funcionando no browser via MSW. Evidência antes de afirmar "pronto".

## Notas de processo
- Design doc **não será commitado** automaticamente: `CLAUDE.md`/SDD do projeto manda "commitar só quando pedido", e em `using-superpowers` a instrução do usuário tem prioridade sobre a skill.
- Próximo passo após aprovação do spec: skill `writing-plans` (plano em passos TDD de 2–5 min), depois execução.
