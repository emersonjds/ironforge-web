# IronForge Web — guia para IAs (leia primeiro)

`ironforge-web` é o **painel web do personal** da plataforma IronForge (B2B2C personal↔aluno). Base **TailAdmin** (Next.js 16 + React 19 + Tailwind v4). O app do aluno é o repo separado [`ironforge`](../ironforge) (Expo/RN). **Não é monorepo:** app e web compartilham o **domínio** (`docs/data-model.md`) e o **backend** (`docs/backend-architecture.md`), cada um replicando os schemas Zod.

## Trabalhe assim — Spec-Driven Development
**Nenhum código sem spec.** Loop: entender → especificar (`docs/specs/<feature>.md`, copie `_TEMPLATE.md`) → revisar com o agente certo → planejar → implementar → verificar (`typecheck`+`lint`+`test`+rodar) → PR. Detalhes em `docs/spec-driven-development.md`.

### Gatilho `sp` (Superpowers)
Quando a mensagem do usuário começar com **`sp`** (ex.: `sp melhore o dark mode`, `sp bug no login`, `sp nova feature de X`), trate como **ordem de orquestração Superpowers + SDD** para a feature/bug/tarefa que segue. Fluxo obrigatório, sem pular etapas:
1. **brainstorming** (skill) → alinhar intenção e escopo, presentar design, obter aprovação.
2. **spec** → `docs/specs/<feature>.md` (a partir de `_TEMPLATE.md`), revisada pelo agente de domínio certo.
3. **writing-plans** (skill) → plano de implementação.
4. **Implementação orquestrada** → delegar aos subagentes certos (`pixel`/`web` para UI, `dev` para lógica, `guard`/`redteam` para segurança, etc.).
5. **Verificar** → `typecheck`+`lint`+`test`+rodar; revisão `bug`.
`sp` sozinho (sem texto) = retomar/continuar a orquestração SDD ativa.

## Fonte de verdade (`docs/`)
- `platform-vision` (por quê) · `specs/*` (o quê, por feature) · `data-model` (Zod) · `design-system` (paleta Forest sobre TailAdmin) · `frontend-architecture` (FSD-lite) · `backend-architecture` + `adr/*` (backend compartilhado).

## Arquitetura (FSD-lite)
`app → widgets → features → entities → shared`. Imports **só para baixo**; public API por slice (`index.ts`). `entities/*/schema.ts` replica `docs/data-model.md`. Migração incremental a partir da base TailAdmin (`src/components` → `shared/ui` conforme tocar). **Estado:** veio do servidor → TanStack Query; nasce no app → Zustand. Forms → React Hook Form + Zod.

## Regras de ouro
- **Zod é a fonte** (`z.infer<>`); parse na borda (`shared/lib/api/client.ts`). Sem `any` (use `unknown`).
- **Tokens sempre** — `brand-*` já é forest; zero hex/fontSize inline (ver `design-system`).
- **Acessibilidade WCAG 2.2 AA** e **segurança** (sem segredo no bundle, CSP, sem XSS, auth no servidor) são requisitos de merge, não "depois".
- **Optimistic UI** com rollback; estados loading/erro/empty sempre tratados.
- **kebab-case** em arquivos, **PascalCase** em componentes, **`useFoo`** hooks.
- **Teste de integração MSW** para qualquer feature que fala com a API.

## Agentes (`.claude/agents/`) — coordenam-se pelos docs
- web/RSC/segurança/a11y → `web-platform-specialist`
- backend/API/dados/multi-tenant/sync → `backend-architect`
- cloud/escala/custo/infra → `cloud-saas-architect`
- mercado/pricing/prioridade (palavra final) → `fitness-market-product-owner`
- domínio/coaching → `bodybuilding-coach` · UX → `mobile-ui-ux-designer` · contraparte mobile → `mobile-dev-expert`

## Comandos
`npm run dev | build | start` · `npm run typecheck` · `npm run lint` · `npm run test`

## Git
**Git flow:** `master` (estável) ← `develop` (integração) ← `feature/…` (`fix/…`, `docs/…`). Feature sai de `develop` e integra nela (merge `--no-ff`). **Conventional Commits**, micro-commits; rodar `typecheck`+`lint`+`test` antes; **commitar/pushar só quando pedido**.

**Sem rastro de LLM (obrigatório):** nenhum commit ou PR pode conter atribuição de IA — **nunca** `Co-Authored-By: Claude …` nem `🤖 Generated with Claude Code`. Mensagens são puras (autoria humana). Imposto pelo hook `.githooks/commit-msg` — ative uma vez por clone: `git config core.hooksPath .githooks`.
