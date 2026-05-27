# IronForge Web — Spec-Driven Development

> **Regra central: nenhuma linha de código sem spec.** A spec vive nos docs; o código a implementa; o PR prova que cumpre. Vale igual para humanos e agentes de IA. Espelha `ironforge/docs/09-spec-driven-development.md`, focado na superfície **web (painel do personal)**.

## 1. Por que SDD aqui
Projeto multi-agente e multi-superfície (mobile + web + backend compartilhado). Sem spec, cada agente/dev diverge e o produto vira colcha de retalhos. A spec é o **contrato** que os agentes usam para se coordenar e que protege a simplicidade, a performance, a segurança e a acessibilidade (que são features).

## 2. Hierarquia de specs (fonte de verdade)
```
platform-vision.md       → por quê / posicionamento / princípios (web ⊂ plataforma)
product-spec.md          → o quê + prioridade (P0/P1/P2) do lado personal (web)
data-model.md            → entidades/campos (Zod) — réplica do canônico do app
design-system.md         → paleta Forest sobre TailAdmin + tokens
frontend-architecture.md → como construir o front (FSD-lite, RSC, estado, a11y)
backend-architecture.md  → arquitetura do backend compartilhado (+ adr/)
spec-driven-development.md (este) → processo + git flow
docs/specs/<x>.md        → spec da feature específica (use _TEMPLATE.md)
docs/adr/*               → decisões de arquitetura (imutáveis, supersede explícito)
```
Doc desatualizado é bug: mudou decisão → atualize o doc/spec **no mesmo PR**.

## 3. O loop SDD (toda mudança segue isto)
0. **Entender** — ler visão + a parte relevante do PRD + modelo de dados.
1. **Especificar** — criar/atualizar `docs/specs/<feature>.md` a partir do `_TEMPLATE.md`.
2. **Revisar com o agente certo** (ver §4). Por padrão agentes **analisam/recomendam**, não editam.
3. **Planejar** — quebrar em tarefas + arquivos tocados. Se a spec mudou de direção, confirmar com o humano antes de codar.
4. **Implementar** — seguir `frontend-architecture.md` (camadas, estado, a11y). Lógica pura em `entities/*/lib/` primeiro, com teste.
5. **Verificar** — `npm run typecheck` + `npm run lint` + `npm run test` (Vitest + MSW), e **rodar o app** (`npm run dev`) pra ver funcionando. Critérios de aceite batem?
6. **PR** — pequeno, focado, com link pra spec. Ver §5.

## 4. Os agentes e seus domínios (`.claude/agents/`)
- **Domínio/coaching/método** → `bodybuilding-coach`
- **UX/UI, fluxo, tela** → `mobile-ui-ux-designer` (referência de produto) + especialistas de UI/SaaS quando disponíveis
- **Arquitetura web, RSC, estado, segurança, a11y** → `web-platform-specialist`
- **Backend / API / dados / multi-tenant / sync** → `backend-architect`
- **Cloud / infra / escala / custo / segurança de infra** → `cloud-saas-architect`
- **Mercado / pricing / prioridade (palavra final)** → `fitness-market-product-owner`
- **Mobile (contraparte do contrato compartilhado)** → `mobile-dev-expert`

**Coordenação é pelos docs**, não por suposição. Saída de um agente que afeta outro vira **handoff escrito** → reconciliado pelo PO. Ações difíceis de reverter (criar repo, instalar deps, push, deploy) → confirmar com o humano antes.

## 5. Git flow
- **Trunk-based com branches curtas.** `master` é a verdade. Nunca commitar feature direto em `master` — crie branch.
- **Nomes:** `feat/<escopo>`, `fix/<escopo>`, `docs/<escopo>`, `refactor/`, `chore/`, `test/`, `perf/`.
- **Conventional Commits:** `tipo(escopo): descrição` (imperativo, pode ser PT). 1 commit = 1 ideia coesa.
- **PRs pequenos e focados**, com: o quê, por quê, link pra spec, e como testar. Screenshot/gravação se mexeu em UI.
- **Commitar/pushar só quando o humano pedir.** Rode `typecheck`+`lint`+`test` antes.
- **Review:** todo PR passa por review (humano ou agente — `/code-review`, `/review`, `/security-review`).

## 6. Definition of Done
- [ ] Spec atualizada e **critérios de aceite cumpridos**.
- [ ] Lógica pura testada; sem `any`; **Zod como fonte**; parse na borda.
- [ ] Camadas FSD-lite respeitadas; estado no lugar certo (Query vs Zustand).
- [ ] **Acessibilidade WCAG 2.2 AA** ok; estados loading/erro/empty/offline; mutação optimistic.
- [ ] Tokens de tema (zero hex/fontSize inline); `brand-*` = forest.
- [ ] **Segurança:** sem segredo no bundle, CSP/headers ok, sem XSS, auth verificada no servidor.
- [ ] `typecheck` + `lint` + `test` verdes; **app roda e a feature funciona de verdade**.
- [ ] Teste de integração MSW para qualquer feature que fala com a API.
- [ ] PR pequeno, com link pra spec e como-testar.

## 7. Anti-padrões (não faça)
- Codar sem spec; "documento depois".
- Agente decidir fora do domínio sem handoff escrito.
- PR gigante misturando várias features.
- Duplicar tipo/regra (use Zod / entity compartilhada).
- Commitar direto em `master` ou sem rodar os quality gates.
- Hardcode de hex/cor; ignorar a11y/segurança "pra depois".
