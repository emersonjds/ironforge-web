# Design — Painel do personal: limpeza, mock MSW e telas completas

> **Data:** 2026-05-26 · **Método:** Superpowers (brainstorming → writing-plans → TDD → executing) · **Status:** aprovado (design), aguardando revisão do spec escrito.
> **Specs relacionadas (a migrar):** [[students-management]] · [[workout-builder]] · [[bulk-assign]] · [[coach-dashboard]] · [[video-library]] · [[billing]] · [[coach-public-page]] · **Slice já entregue:** [[2026-05-26-students-table-slice1-design]]

## Objetivo
Entregar o painel do personal "redondo" para uso/demonstração **sem backend**: (1) remover o conteúdo de exemplo do template TailAdmin, (2) ligar o MSW em desenvolvimento — matando o erro "não foi possível carregar seus alunos" —, (3) completar as 6 telas principais com **dados mockados via MSW** (o mock É o contrato da futura API), e (4) padronizar os specs no formato Superpowers. O trabalho de maior valor (contratos e telas) é conduzido pelos **agentes especialistas** coordenados pelos docs.

## Escopo (YAGNI)
**Entra:**
- **Limpeza:** remover páginas/componentes demo do TailAdmin; relocar a tela de vídeos para fora do grupo de demos; limpar a navegação.
- **MSW em dev:** habilitar o worker no browser (sem mexer em scripts), reusando os handlers canônicos.
- **6 telas** ligadas ao MSW, com estados loading/erro/empty e acessibilidade AA: Dashboard, Alunos, Treinos (+builder), Vídeos, Cobrança, Página pública.
- **Camada de mock:** entities + schemas Zod (espelhando `data-model.md`) e handlers MSW por domínio para vídeo, cobrança e perfil do coach.
- **Padronização de specs:** migrar os 7 specs de `docs/specs/` para o formato datado em `docs/superpowers/specs/` e aposentar `docs/specs/`.
- **Orquestração de agentes** conforme tabela abaixo.

**Fora (slices futuros):** backend real e auth de sessão (o token segue `dev-coach`); telas de Agenda e Relatórios (menu "Others"); upload real de vídeo (transcode/HLS/CDN); paywall funcional (`maxAthletes`); mutações persistentes (writes seguem mock/optimistic sem servidor); paginação/filtragem server-side.

## Abordagem escolhida (A) — fundação primeiro, features em paralelo pelos agentes
Estabelecer a base de baixo risco (MSW on, limpeza, migração de specs), depois fixar os **contratos de mock** (`backend-architect`) e paralelizar a conclusão das telas pelos agentes, com `fitness-market-product-owner` priorizando e `web-platform-specialist` no padrão de qualidade. Mantém o MSW como fonte única do contrato, alinhado a `frontend-architecture.md`.

**Descartadas:** B (fatias verticais sequenciais) — mais lento até "tudo funcionando"; C (mínimo: só ligar MSW + mover hardcode) — não cobre "telas faltantes" nem o pedido de orquestrar agentes.

## Fases de entrega
1. **Fundação (mecânica, baixo risco — orquestrador/general-purpose).** Ligar MSW em dev · remover demos + relocar vídeos + limpar sidebar · migrar os 7 specs e atualizar referências em `CLAUDE.md`/`spec-driven-development.md`. **Critério:** o erro de alunos some; `typecheck`/`lint`/`test` verdes.
2. **Contratos de mock (`backend-architect`).** Definir shapes/handlers de vídeo, cobrança e perfil coerentes com `data-model.md`; cobrança é **net-new** (ver Dados). `bodybuilding-coach` revisa o realismo de domínio dos seeds.
3. **Telas (paralelo, `web-platform-specialist` implementa; `mobile-ui-ux-designer` na UX).** Vídeos, Cobrança e Página pública ligadas ao MSW + completas; Dashboard refatorado para o hook compartilhado; builder de treino completado. Cada feature com teste de integração MSW.
4. **Verificação.** `typecheck`+`lint`+`test` verdes com saída limpa + `npm run dev` exibindo as 6 telas com dados. Evidência antes de "pronto".

## Dados (ref `data-model.md`)
- **Vídeo** → replica `VideoSchema` (id, coachId, title, status `pending|processing|ready|error`, durationSeconds, thumbnailUrl, hlsUrl, gifUrl, **`performerGender` `male|female|all`**, verifiedBy/At, createdAt). ⚠️ O componente atual usa "A/B/todos" hardcoded — **migrar para `performerGender`** do modelo canônico. Catálogo via `ExerciseSchema`/`ExerciseDemoSchema` se necessário para agrupar por exercício.
- **Perfil do coach** → replica `CoachProfileSchema` (userId, slug, bio≤500, cref, specialties[`Muscle`], maxAthletes, createdAt). A Página pública passa a **carregar** o perfil via MSW (`GET /coach/profile`) e o editor produz esse shape.
- **Cobrança** → **não existe no `data-model.md`** (é camada SaaS/billing, não domínio de treino). Schemas net-new (`ServicePlan`, `Charge`/`Subscription`, uso vs `maxAthletes`) a definir pelo `backend-architect` + `fitness-market-product-owner`; decidir se entram no doc canônico ou ficam só no contrato web. Até decidir, mock isolado em `entities/billing`.
- **Planos/Alunos** → já consomem `PlanTemplateSchema`/`AthleteListItem`; sem mudança de contrato.
- **Invariante mantida:** todo dado que entra é validado pelo schema Zod na borda (`shared/lib/api/client.ts`); writes sem backend são optimistic/no-op mockados.

## Arquitetura (FSD-lite) — arquivos
```
src/
├── entities/
│   ├── video/{schema.ts,index.ts}            🆕 replica VideoSchema (+ labels performerGender)
│   ├── coach-profile/{schema.ts,index.ts}    🆕 replica CoachProfileSchema
│   └── billing/{schema.ts,index.ts}          🆕 net-new (ServicePlan, Charge/Subscription)
├── features/
│   ├── dashboard/                            ✏️ usar useCoachAthletes (remover useQuery duplicado)
│   ├── videos/{api,ui}                       ✏️ trocar array local por hook MSW; performer A/B → gender
│   ├── billing/{api,ui}                      ✏️ trocar consts locais por hooks MSW
│   ├── coach-page/{api,ui}                   ✏️ carregar/salvar perfil via MSW (RHF + Zod)
│   └── plans/ui/plan-builder.tsx             ✏️ completar (estados/persistência mock)
├── shared/lib/
│   ├── api/{video.ts,billing.ts,coach.ts}    🆕/✏️ funções tipadas (apiGet/apiPost + schema)
│   └── msw/{video-handlers.ts,billing-handlers.ts,coach-profile-handlers.ts}  🆕
│       └── handlers.ts                       ✏️ compõe os handlers por domínio (padrão plan-handlers)
├── app/(admin)/
│   ├── videos/page.tsx                        🆕 relocado de (ui-elements)/videos
│   └── (ui-elements)/, (others-pages)/        🗑️ removidos (demos)
├── layout/AppSidebar.tsx                      ✏️ remover seção "Others" demo (Agenda/Relatórios); auth sai do menu
└── test/features/{video,billing,coach-page}-screen.test.tsx  🆕 integração MSW
```
**Contrato de cada unidade nova:** hook `useFoo()` (TanStack Query) → função `getFoo()` (`apiGet` + parse Zod) → handler MSW. Telas apresentacionais; lógica de domínio em `entities/*/lib` (pura, testável isolada).

## Limpeza — demos a remover (decisão B do esclarecimento: só os demos do TailAdmin)
- `src/app/(admin)/(ui-elements)/{alerts,avatars,badge,buttons,images,modals}` — **manter e relocar** `videos` → `(admin)/videos`.
- `src/app/(admin)/(others-pages)/{(chart),(forms),(tables),blank,calendar,profile}`.
- Componentes/ícones órfãos referenciados só pelos demos (remover após confirmar zero referências).
- **Sidebar:** remover a seção "Others" (Agenda/Relatórios/Auth como navegação demo). Páginas de auth (`signin`/`signup`) em `(full-width-pages)` **permanecem** (são reais), só saem do menu lateral.
- **Tailwind v4 + tokens `brand-*` forest permanecem intactos** — não é remoção de framework.

## Padronização de specs
Migrar os 7 specs de `docs/specs/{students-management,workout-builder,bulk-assign,coach-dashboard,video-library,billing,coach-public-page}.md` para `docs/superpowers/specs/2026-05-26-<topic>-design.md`, preservando o conteúdo e linkando com `[[...]]`. Aposentar `docs/specs/` (e seu `_TEMPLATE.md`). Atualizar referências em `CLAUDE.md` e `docs/spec-driven-development.md` para o caminho Superpowers. ⚠️ **Isto altera o `CLAUDE.md`** (esperado e aprovado).

## Orquestração de agentes (coordenam-se pelos docs)
| Agente | Papel nesta entrega | Handoff |
|---|---|---|
| `fitness-market-product-owner` | prioriza as 6 telas, define "melhor para o personal" e critérios de aceite; palavra final | → todos |
| `backend-architect` | contratos/shapes de mock (vídeo, perfil, **cobrança net-new**) coerentes com `data-model.md` | → web-platform |
| `web-platform-specialist` | implementa/revisa telas, MSW, RSC×client, a11y AA, segurança | consome contrato |
| `bodybuilding-coach` | realismo de domínio nos seeds (exercícios, taxonomia de vídeo, estrutura de treino) | → backend/web |
| `mobile-ui-ux-designer` | UX de cada tela (estados, hierarquia, microinteração) | → web-platform |

## Erros, estados e acessibilidade
Toda tela trata **loading** (skeleton), **erro** (+ "Tentar de novo" via `refetch`) e **empty** (CTA contextual). Acessibilidade WCAG 2.2 AA: HTML semântico, teclado completo, foco visível (anel forest), status por texto+ícone (nunca só cor), contraste AA em light **e** dark. Forms (Página pública) com `<label>`, React Hook Form + resolver Zod.

## Testes (TDD)
- **Integração MSW** por feature nova (`video`, `billing`, `coach-page`) no padrão de `students-screen.test.tsx`: loading→dados, vazio, erro.
- **Unit pura** para qualquer lógica em `entities/*/lib`.
- Testes existentes (`coach-athletes.contract`, `filter`, `students-screen`) permanecem verdes.

## Verificação de conclusão (verification-before-completion)
`npm run typecheck` + `npm run lint` + `npm run test` verdes **com saída limpa**, e `npm run dev` exibindo as 6 telas com dados via MSW (incl. erro de alunos resolvido). Evidência (saída de comando) antes de afirmar "pronto".

## Perguntas abertas (handoffs)
1. **Cobrança:** os schemas de billing entram no `data-model.md` canônico ou ficam só no contrato web? → `backend-architect` + `fitness-market-product-owner`.
2. **Habilitar MSW em dev:** `.env.development` com `NEXT_PUBLIC_API_MOCK=enabled` (recomendado, não afeta build/start) vs. script `dev:mock`. Decisão de implementação na Fase 1.
3. **Builder de treino:** profundidade nesta entrega (CRUD de dias/exercícios com persistência mock) vs. apenas visual — `fitness-market-product-owner` define o mínimo viável.

## Notas de processo
- **Design doc não será commitado automaticamente:** `CLAUDE.md`/SDD do projeto manda "commitar só quando pedido"; em `using-superpowers` a instrução do usuário tem prioridade sobre a skill.
- Próximo passo após aprovação do spec escrito: skill `writing-plans` (plano em passos curtos, com checkpoints de revisão), depois execução com dispatch dos agentes por fase.
