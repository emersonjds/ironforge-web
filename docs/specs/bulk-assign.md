# Spec: Cópia em massa de treino ("Enviar para a turma")

> **Status:** draft · **Agente dono:** web-platform-specialist (+ backend-architect na transação) · **Prioridade:** P0 · **Lado:** web
> **Branch:** `feat/bulk-assign` · **Specs relacionadas:** [[workout-builder]] [[students-management]]

## Problema / JTBD
Copiar um treino 1-a-1 para 20+ alunos é inaceitável — é **a dor operacional central** do personal com muitos clientes. Ele quer montar um template e **enviar para uma turma inteira em uma ação**, com ajuste rápido por aluno quando necessário.

## Decisão
- **Ação "Enviar para turma":** a partir de um `PlanTemplate`, selecionar alunos (checkbox + **filtros rápidos**: "intermediários em hipertrofia", "sem plano ativo", turma X) → `startDate` + `coachNotes?` → confirmar.
- **Backend:** `POST /plan-templates/:id/bulk-assign { athleteIds[], startDate, coachNotes? }` numa **transação** cria N `AssignedPlan` como **snapshots congelados** do template (editar o template depois não afeta os atribuídos). Reporta progresso/falhas parciais.
- **Adaptação opcional por aluno:** "ajustar por aluno" abre edição multi-coluna (nível/objetivo/restrições → sugestão de ajustes globais de volume/reps/RIR), registrada em `AdaptationLog`.
- **NÃO** fazer: mutar planos já atribuídos ao editar o template; atribuir sem snapshot.

## Dados (ref `data-model.md`)
`PlanTemplate` → N × `AssignedPlan` (snapshot: copia `days`, define `weekConfigs`, `weekVisibility`, `version=1`). `AdaptationLog` quando há ajuste. Idempotência: a operação carrega idempotency key (re-tentativa não duplica — [ADR 0006](../adr/0006-offline-sync-contract.md)). Tenant-scoped.

## Telas / fluxo
Entrada: do [[workout-builder]] ("Enviar para turma") ou da [[students-management]] (seleção → "atribuir plano"). Fluxo: seletor de alunos (filtros) → data/nota → (opcional) ajuste multi-coluna → confirmação com resumo (N alunos) → progresso. Estados: loading com progresso por aluno, **sucesso parcial** (mostra quem falhou e por quê), erro, empty (nenhum aluno elegível).

## Acessibilidade & segurança
Seleção em massa anunciada (ex.: "12 selecionados"); progresso via ARIA live. Confirmação explícita antes de enviar para muitos. Autorização: só alunos do tenant; valida `maxAthletes`/relação `active`.

## Critérios de aceite
- [ ] Selecionar alunos por checkbox e por filtro rápido.
- [ ] Enviar cria N `AssignedPlan` como snapshots (template imutável depois).
- [ ] Sucesso parcial reportado item a item.
- [ ] Ajuste por aluno registra `AdaptationLog`.
- [ ] Reenvio idempotente não duplica.
- [ ] Teste MSW: envio para turma, sucesso parcial, filtro, idempotência.

## Fora de escopo
Construção do template (é [[workout-builder]]). Periodização automática.

## Perguntas abertas
- Limite prático de N por transação / estratégia de chunking → handoff `backend-architect` + `cloud-saas-architect`.

## Plano (arquivos / tarefas)
- [ ] `src/entities/plan/lib/snapshot.ts` (template→assigned) + teste
- [ ] `src/features/bulk-assign/{hooks,components,screen}`
- [ ] `src/widgets/athlete-multiselect`
- [ ] wiring nas rotas de plans/students
- [ ] `src/test/bulk-assign.test.tsx` (MSW: inclui sucesso parcial)
