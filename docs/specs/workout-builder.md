# Spec: Editor de Treino (template builder + periodização)

> **Status:** draft · **Agente dono:** web-platform-specialist (+ bodybuilding-coach no método) · **Prioridade:** P0 · **Lado:** web
> **Branch:** `feat/workout-builder` · **Specs relacionadas:** [[bulk-assign]] [[video-library]]

## Problema / JTBD
O personal precisa **montar um treino bem estruturado uma vez** (pasta ABCD, séries/reps/RIR/descanso, notas, vídeo de referência) e **reaproveitar** — é o ativo que ele copia para muitos alunos. Quanto melhor o builder, mais o personal escala.

## Decisão
Editor de **`PlanTemplate`** com:
- **Dias (slots ABCD):** `slotLabel` + `slotIndex` (ordem de rotação) + `targetDaysOfWeek` (sugestão). Adicionar/reordenar dias (drag, via `react-dnd` já no projeto).
- **Exercícios por dia:** buscar no catálogo (`Exercise`, base + variações por `baseExerciseId`), definir `targetSets`, `repRangeMin/Max`, `restSeconds`, `targetRir`, superset (`isSupersetWith`), `coachNote`, e vídeo de referência (`ExerciseDemo` — ver [[video-library]]).
- **Periodização multi-semana:** `weeks` (1–16) + `weekConfigs` (volumeMultiplier, rir, intensityNote; `0.8` = deload) numa timeline de blocos (Acumulação/Intensificação/Pico/Deload).
- **`riskFlags`** do exercício **alertam** (nunca bloqueiam) contra restrições.
- **NÃO** fazer no MVP: periodização 100% automática por IA; programas genéricos de prateleira.

## Dados (ref `data-model.md`)
`PlanTemplate`, `PlanDay`, `PlanExercise`, `WeekConfig`, `Exercise`, `ExerciseDemo`. Rascunho = **Zustand** (client state) até salvar; salvo = **TanStack Query** (`POST/PUT /plan-templates`). Validação com os schemas Zod na borda. Soft-delete (`deletedAt`) em template.

## Telas / fluxo
Rota: `src/app/(admin)/plans/builder/[[...id]]/page.tsx`. Layout: coluna de dias (slots) + canvas do dia (exercícios) + painel de periodização. Estados: loading (carregar template existente), empty (novo), erro, **autosave de rascunho** (optimistic). Pré-visualização "como o aluno vê".

## Acessibilidade & segurança
Drag-and-drop com **alternativa por teclado** (mover para cima/baixo via botões + anúncio ARIA live). Inputs numéricos rotulados, com unidades. Tenant: template pertence ao coach (RLS + guard). Catálogo global é read-only; custom do coach tem `ownerCoachId`.

## Critérios de aceite
- [ ] Criar/editar template com N dias e exercícios; reordenar por drag E por teclado.
- [ ] Configurar séries/reps/RIR/descanso/superset/nota por exercício.
- [ ] Periodização: definir `weeks` + `weekConfigs` (incl. deload) numa timeline.
- [ ] `riskFlags` mostram alerta, não bloqueiam.
- [ ] Autosave de rascunho optimistic; salvar persiste via API.
- [ ] Teste MSW: criar, editar, carregar, erro de validação.

## Fora de escopo
Atribuição a alunos (é [[bulk-assign]]). Upload de vídeo (é [[video-library]]). Substituição inteligente de exercício no app do aluno.

## Perguntas abertas
- Deload automático (por nº de semanas / fadiga) vs label manual → handoff `bodybuilding-coach` + `fitness-market-product-owner`.

## Plano (arquivos / tarefas)
- [ ] `src/entities/plan/{schema,lib}` (resolver de rotação, validação de superset) + testes
- [ ] `src/entities/exercise/...` (catálogo, busca, variações)
- [ ] `src/features/build-plan/{store(zustand),hooks,components,screen}`
- [ ] `src/widgets/plan-builder-canvas`
- [ ] `src/app/(admin)/plans/builder/[[...id]]/page.tsx`
- [ ] `src/test/workout-builder.test.tsx` (MSW)
