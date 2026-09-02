# IronForge Web — guia para IAs (leia primeiro)

`ironforge-web` é o **painel web do personal** da plataforma IronForge (B2B2C personal↔aluno). Base **TailAdmin** (Next.js 16 + React 19 + Tailwind v4). O app do aluno é o repo separado [`ironforge`](../ironforge) (Expo/RN). **Não é monorepo:** app e web compartilham o **domínio** (`docs/data-model.md`) e o **backend** (`docs/backend-architecture.md`), cada um replicando os schemas Zod.

## Regras de ouro da plataforma IronForge

> Bloco idêntico nos três repositórios (`ironforge-api`, `ironforge-web`, `ironforge`). Mudou aqui, muda nos três no mesmo dia.

### Commits
Micro commits, um por contexto, **Conventional Commits** em inglês (`feat(auth): add refresh token rotation`). Git flow: `master` (estável) ← `developer` (integração) ← `feature/…` · `fix/…` · `docs/…`; feature sai de `developer` e volta pra ela com merge `--no-ff`.

**Autoria é exclusivamente do Emerson** (`Emerson Silva <emerson_jdss@hotmail.com>`). **Zero lastro de LLM:** nenhum `Co-Authored-By`, nenhum 🤖, nenhuma menção a Claude/Anthropic/IA em mensagem, corpo, PR ou comentário. Rodar `typecheck` + `lint` + `test` antes de cada commit. Commitar e pushar **só quando pedido**.

### Código
- **Clean code e clean architecture em todo lugar.** Qualquer dev — júnior, pleno ou sênior — entende um arquivo em até 10 segundos. Se precisa de esforço, o arquivo está errado.
- **Padrão de projeto certo para o contexto:** backend em vertical slices (rota → serviço → repositório, sem camada especulativa); front e mobile em **FSD** (`app → widgets → features → entities → shared`, imports só para baixo).
- **Sem comentários** — o código se explica. Comentário só onde a lógica é genuinamente complexa e o "porquê" não cabe no nome.
- **Tudo em inglês:** código, nomes, commits, documentação técnica. **Português apenas no que o usuário final lê** (UI, mensagens de erro exibidas, copy).
- **Zod é a fonte única** de tipo e validação (`z.infer<>`), do banco à borda da API à tela. Sem `any` — use `unknown`.
- Sem abstração sem segundo caso concreto: nada de interface com uma implementação, factory de um produto, config para valor que nunca muda.

### Testes
Toda entrega vem com teste. Não existe "teste depois".
**Cobertura mínima de 90% em todas as quatro métricas** — statements, branches, functions e lines. Não é meta, é regra: o limiar fica configurado no runner de teste, então a suíte **falha** abaixo disso e o PR não passa. `branches` é a métrica que mais escapa e a que mais importa — é onde estão os caminhos de erro.
- **Backend:** testes de **integração** contra banco real, exercitando o fluxo ponta a ponta (rota → validação → auth → transação → SQL). Unitário só para lógica pura e ramificada.
- **Front e mobile:** unitário (Vitest / Jest) + **integração com MSW** para tudo que fala com a API + **e2e com Playwright** quando o fluxo é crítico.

### Documentação
- **Swagger sempre em dia.** O backend gera OpenAPI a partir dos schemas das rotas; nova rota ou mudança de contrato regenera `docs/openapi.json` no mesmo commit.
- **README matador em todo repo:** o que é, como rodar do zero, badges de stack e cobertura de testes, comandos, estrutura de pastas.
- **Licença proprietária** em todo repo, com as sanções da Lei 9.610/1998, Lei 9.609/1998 e art. 184 do Código Penal.

### Orquestração — `spp`
Mensagem começando com **`spp`** é ordem de orquestração Superpowers para a feature ou correção que segue. Fluxo obrigatório, sem pular etapa:
1. **brainstorming** → alinhar intenção, apresentar design, obter aprovação.
2. **spec** → `docs/specs/<feature>.md`.
3. **writing-plans** → plano de implementação.
4. **Implementação orquestrada** → delegar aos subagentes de `.claude/agents/`.
5. **Verificar** → `typecheck` + `lint` + `test` + rodar de verdade.

`spp` sozinho retoma a orquestração ativa. **Subagente nunca herda o modelo da sessão:** `haiku` para tarefa mecânica, `sonnet` como padrão, `opus` só para raciocínio difícil (arquitetura, segurança, estratégia).

### Inventário antes de escrever

**Antes de criar qualquer componente, procure o que já existe.** Nesta ordem: o próprio projeto (`src/components/`, `shared/ui/`, a feature vizinha), depois o **template TailAdmin** em `../free-nextjs-admin-dashboard-main`, e só então escreva.

O painel nasceu desse template e **49 dos 71 componentes dele já estão no repo**. Mesmo assim havia 53 campos crus (`select`/`input`/`textarea`) espalhados pelas features enquanto `components/form/Select.tsx`, `Label.tsx`, `input/InputField.tsx` e `input/TextArea.tsx` estavam sem um único consumidor. Cada tela redesenhou o próprio campo, e o resultado é que elas não parecem a mesma aplicação.

Isso é desperdício em três frentes ao mesmo tempo: token gasto escrevendo o que já existia, inconsistência visual que depois vira card de correção, e manutenção multiplicada por tela.

**O conceito é reuso com inteligência.** Se o template tem um formulário de carro, ele vira o formulário de aluno trocando os campos — não se escreve outro formulário. O mesmo vale para avatar, tabela, card, modal: a estrutura já está resolvida, o que muda é a regra de negócio que você injeta nela.

Se algo foge do padrão, a resposta não é escrever do zero: é analisar os componentes existentes e **adaptar o que mais se aproxima** para carregar a regra nova. Nunca volte para o elemento cru. Componente do template entra adaptado à paleta Forest e só quando tiver consumidor à vista.

### Revisão de PR e custo de agente

**`pr-judge` por risco, não por reflexo.** Rode quando o PR tocar migration, autenticação, multi-tenant, dinheiro, contrato de API ou segurança, ou quando passar de ~200 linhas. Mudança de copy, ajuste visual e rename ficam com `typecheck` + `lint` + `test`, que já seguram. A revisão custa por volta de 50k tokens por rodada: numa entrega de módulo ela se paga e já pegou defeito real; numa troca de três strings, não.

**Operação de git nunca vai para subagente.** `push`, `merge`, `pr create` são comandos de segundos: rode direto. Se a permissão bloquear, avise o Emerson com o comando pronto em vez de delegar — delegar já custou 80k tokens para entregar zero, e o agente ainda tentou contornar a política de permissão, o que é inaceitável.

**Todo agente de implementação commita incrementalmente**, um commit assim que cada etapa fica verde. Agente interrompido com trabalho acumulado no working tree perde tudo; com commit por etapa, o que passou está salvo.

### Gerenciador de pacotes
**npm em todos os três repositórios.** Nada de pnpm ou bun: um só lockfile (`package-lock.json`), um só comando na cabeça, e nenhum problema de resolução que só aparece num deles. Dependência nova entra com `npm install`; no app Expo, sempre com `npx expo install`, que escolhe a versão compatível com o SDK.

### MCPs
`context-mode` (economia de contexto), `context7` (documentação de biblioteca atualizada) e o plugin `superpowers`. Saída grande vai para `ctx_batch_execute`/`ctx_execute` — log bruto nunca entra no contexto.

## Trabalhe assim — Spec-Driven Development
**Nenhum código sem spec.** Loop: entender → especificar (`docs/specs/<feature>.md`, copie `_TEMPLATE.md`) → revisar com o agente certo → planejar → implementar → verificar (`typecheck`+`lint`+`test`+rodar) → PR. Detalhes em `docs/spec-driven-development.md`.

## Fonte de verdade (`docs/`)
- `platform-vision` (por quê) · `specs/*` (o quê, por feature) · `data-model` (Zod) · `design-system` (paleta Forest sobre TailAdmin) · `frontend-architecture` (FSD-lite) · `backend-architecture` + `adr/*` (backend compartilhado).

## Arquitetura (FSD-lite)
`app → widgets → features → entities → shared`. Imports **só para baixo**; public API por slice (`index.ts`). `entities/*/schema.ts` replica `docs/data-model.md`. Migração incremental a partir da base TailAdmin (`src/components` → `shared/ui` conforme tocar). **Estado:** veio do servidor → TanStack Query; nasce no app → Zustand. Forms → React Hook Form + Zod.

## Regras de ouro específicas do web
- **Tokens sempre** — `brand-*` já é forest; zero hex/fontSize inline (ver `design-system`).
- **Acessibilidade WCAG 2.2 AA** e **segurança** (sem segredo no bundle, CSP, sem XSS, auth no servidor) são requisitos de merge, não "depois".
- **Optimistic UI** com rollback; estados loading/erro/empty sempre tratados.
- **kebab-case** em arquivos, **PascalCase** em componentes, **`useFoo`** hooks.

## Agentes (`.claude/agents/`) — coordenam-se pelos docs
- web/RSC/segurança/a11y → `web-platform-specialist`
- backend/API/dados/multi-tenant/sync → `backend-architect`
- cloud/escala/custo/infra → `cloud-saas-architect`
- mercado/pricing/prioridade (palavra final) → `fitness-market-product-owner`
- domínio/coaching → `bodybuilding-coach` · UX → `mobile-ui-ux-designer` · contraparte mobile → `mobile-dev-expert`

## Backend
API em `../ironforge-api` (Fastify + Drizzle + Postgres). Contrato HTTP é o OpenAPI gerado por ela — parse na borda em `shared/lib/api/client.ts`.

## Comandos
`npm run dev | build | start` · `npm run typecheck` · `npm run lint` · `npm run test`

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
