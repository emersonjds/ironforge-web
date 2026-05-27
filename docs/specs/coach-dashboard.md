# Spec: Dashboard de Alunos (visão geral do personal)

> **Status:** draft · **Agente dono:** web-platform-specialist · **Prioridade:** P0 · **Lado:** web
> **Branch:** `feat/coach-dashboard` · **Specs relacionadas:** [[students-management]] [[bulk-assign]] [[workout-builder]]

## Problema / JTBD
O personal precisa, ao abrir o painel, **entender em segundos a saúde da sua operação**: quantos alunos ativos, quem está aderindo, quem sumiu, quem está sem plano, quem está com pagamento pendente. É a tela-casa que direciona a ação do dia. North-star = nº de alunos gerenciados; o dashboard expõe os sinais que protegem esse número (churn, adesão, pagamento).

## Decisão
Dashboard com **KPIs no topo** + **listas acionáveis** ("precisa de atenção"), reaproveitando os cards/charts do TailAdmin.
- **KPIs (cards):** alunos ativos, sessões registradas (7d), adesão média (%), pagamentos em dia (%), e uso do plano SaaS (ex.: "12/20 alunos — Pro").
- **Charts:** sessões/semana (line) e distribuição por objetivo/nível (bar/donut) — via ApexCharts (dynamic import).
- **Filas de ação:** "Sem plano ativo", "Inativos há 7+ dias", "Pagamento pendente" — cada item leva à ação (atribuir plano, mandar mensagem, ver cobrança).
- **NÃO** fazer: feed social, gamificação, métricas vaidosas sem ação atrelada.

## Dados (ref `data-model.md`)
Leitura agregada (server state, TanStack Query / RSC):
- `CoachAthleteRelation` (status `active`), `AthleteProfile` (goal/level), `AssignedPlan` (status), `Session`/`SetLog` (adesão últimos 7/30d), billing (pendências — ver [[billing]]).
- Endpoint contrato: `GET /coach/dashboard` → payload agregado (KPIs + filas), paginação por cursor nas listas. Tenant derivado do JWT (coach) — [ADR 0005](../adr/0005-multi-tenant-rls.md).

## Telas / fluxo
Rota: `src/app/(admin)/page.tsx` (home do admin). Layout: grid de KPIs → 2 charts → 3 filas de ação.
Estados: **loading** (skeletons dos cards), **empty** (coach novo sem alunos → CTA "convidar primeiro aluno" → [[students-management]]), **erro** (retry), sem offline (web).

## Acessibilidade & segurança
KPIs com texto além de cor (não comunicar só por cor); charts com tabela/resumo textual alternativo; navegação por teclado nas filas. Autorização: só dados do tenant do coach (RLS + guard).

## Critérios de aceite
- [ ] KPIs carregam com skeleton e refletem o tenant correto.
- [ ] Filas de ação navegam para a ação certa.
- [ ] Charts via dynamic import (não bloqueiam o LCP).
- [ ] Empty state guia o coach novo.
- [ ] Teste de integração MSW: dashboard com dados, vazio e erro.

## Fora de escopo
Supervisão em tempo real da sessão (P2, exige SSE). Relatórios exportáveis (depois).

## Perguntas abertas
- Definição exata de "adesão" (sessões realizadas / planejadas na semana?) → handoff `bodybuilding-coach` + `fitness-market-product-owner`.

## Plano (arquivos / tarefas)
- [ ] `src/entities/athlete|coach/...` (schemas já em data-model)
- [ ] `src/features/coach-dashboard/{hooks,components,screen}`
- [ ] `src/widgets/kpi-cards`, reaproveitar `components/charts`
- [ ] `src/app/(admin)/page.tsx` (wiring)
- [ ] `src/test/coach-dashboard.test.tsx` (MSW)
