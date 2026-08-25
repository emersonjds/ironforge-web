# Spec: Gestão de Alunos + Convite por deep link

> **Status:** draft · **Agente dono:** web-platform-specialist (+ backend-architect no convite) · **Prioridade:** P0 · **Lado:** web
> **Branch:** `feat/students-management` · **Specs relacionadas:** [[coach-dashboard]] [[bulk-assign]] [[billing]]

## Problema / JTBD
O personal precisa **ver, buscar, filtrar e agir** sobre sua base de alunos, e **adicionar novos** com o mínimo de fricção. Vincular um aluno hoje envolve trocar mensagens; queremos convite por **deep link** (`ironforge://invite/:token`, TTL 48h) que o aluno aceita no app.

## Decisão
- **Tabela de alunos** (TailAdmin table) com: nome/avatar, objetivo, nível, plano atual (status), adesão (7d), pagamento, última sessão. Busca + filtros rápidos ("sem plano ativo", "intermediários em hipertrofia", "inativos 7d+", "pagamento pendente"). Seleção múltipla → ações em massa (atribuir plano via [[bulk-assign]], suspender).
- **Convite:** botão "Convidar aluno" → gera token + deep link + QR + link copiável. Estado `pending` até o aluno aceitar (vira `active`). Reenvio/expiração visíveis.
- **Perfil do aluno** (drawer/página): dados, plano atual, histórico de carga (lê `LoadHistoryEntry` por `exerciseId`), sessões, notas, billing. Ações: atribuir/trocar plano, suspender, encerrar.
- **NÃO** fazer: o personal não escolhe senha do aluno nem edita a sessão ativa em tempo real (P2, regra de precedência pendente).

## Dados (ref `data-model.md`)
- `CoachAthleteRelation` (status `pending|active|suspended|terminated`), `AthleteProfile`, `User`.
- Convite: endpoint `POST /coach/invites` → `{ token, deepLink, expiresAt }`; `GET /coach/athletes?cursor=&filter=` (cursor pagination, tenant-scoped).
- Limite de alunos respeita `CoachProfile.maxAthletes` (gate do plano SaaS — ver [[billing]]).

## Telas / fluxo
Rota: `src/app/(admin)/students/...`. Lista → drawer de perfil; modal de convite. Estados: loading (skeleton de linhas), empty ("convide seu primeiro aluno"), erro, **paywall** se atingiu `maxAthletes` (CTA upgrade, nunca bloqueia os existentes).

## Acessibilidade & segurança
Tabela navegável por teclado, headers `<th scope>`, seleção múltipla anunciada; filtros como controles rotulados. Token de convite é opaco, TTL curto, uso único; aluno só entra na base do coach que convidou. Tenant isolation (RLS + guard).

## Critérios de aceite
- [ ] Listar/buscar/filtrar alunos do tenant com cursor pagination.
- [ ] Gerar convite (link + QR), com expiração e reenvio.
- [ ] Perfil mostra plano, adesão e histórico de carga por exercício.
- [ ] Paywall ao exceder `maxAthletes`, sem bloquear existentes.
- [ ] Ações em massa selecionam e disparam atribuição/suspensão.
- [ ] Teste MSW: lista, filtro, convite, paywall, erro.

## Fora de escopo
Edição em tempo real da sessão do aluno (P2). Mensageria/chat (depois).

## Perguntas abertas
- Regra de precedência se coach edita plano enquanto aluno treina → handoff `mobile-dev-expert` + `web-platform-specialist`.

## Plano (arquivos / tarefas)
- [ ] `src/entities/athlete|coach/...`
- [ ] `src/features/students/{hooks,components,screen}` + `src/features/invite-athlete/...`
- [ ] `src/widgets/students-table`
- [ ] `src/app/(admin)/students/page.tsx` (+ rota de perfil)
- [ ] `src/test/students-management.test.tsx` (MSW)
