# IronForge Web — Arquitetura de Frontend (FSD-lite sobre Next + TailAdmin)

> **ADR de frontend.** Espelha `ironforge/docs/10-frontend-architecture.md` — app e web seguem a **mesma arquitetura** (FSD-lite) para consistência entre as duas superfícies. Aqui é a aplicação no `ironforge-web` (Next.js App Router + React 19 + Tailwind v4 + base TailAdmin).

## Decisão: FSD adaptado ("FSD-lite")
Adota o que é valioso do Feature-Sliced Design — camada **`entities`**, **regra de import unidirecional**, **public API por slice** — e descarta o que briga com o App Router (a camada `pages` do FSD vira o próprio `app/`).

### Camadas
```
src/app/              → ROTEAMENTO (Next App Router) = camada "pages". Só wiring: importa um screen e renderiza.
src/
├── widgets/          → blocos de UI compostos, cross-feature (ex.: StudentsTable, PlanBuilderCanvas, VideoUploader)
├── features/         → CASOS DE USO / fluxos (ex.: assign-plan, bulk-assign, build-plan, upload-video, invite-athlete, billing)
├── entities/         → DOMÍNIO reutilizável. Por entidade: schema Zod (replicado de data-model.md) + lógica pura + UI "burra"
│   ├── athlete/  coach/  plan/  exercise/  video/  session/  load-history/
└── shared/           → design system (ui/ ← TailAdmin adaptado), infra (lib/: api, query, msw), theme/, types
```

> **Estado atual:** o repo veio do template TailAdmin com `src/components`, `src/layout`, `src/context`, `src/hooks`. A migração para FSD-lite é **incremental** (boy-scout rule): componentes TailAdmin viram `shared/ui` conforme forem tocados; cada feature nova já nasce na estrutura nova. Não há big-bang.

### Regra de import (a alma do FSD — obrigatória)
- Import só **"para baixo"**: `app → widgets → features → entities → shared`. Nunca para cima.
- **Sem import lateral** entre slices da mesma camada. Comunicação por uma camada acima ou via `shared`/`entities`.
- Cada slice expõe **public API** (`index.ts`); o interior é privado.
- **Enforço:** `eslint-plugin-boundaries` (ou Steiger) no CI quando a migração começar.
- **Aliases:** `@app/*`, `@widgets/*`, `@features/*`, `@entities/*`, `@shared/*` (configurar em `tsconfig.json`).

## Server vs Client Components (Next 16, RSC)
- **Default: Server Component.** `"use client"` só quando precisa de interatividade, browser API ou estado de cliente.
- Data fetching perto de onde é usado, paralelizado, com streaming via Suspense.
- **Server Actions** para mutações onde encaixam; senão, o **SDK tipado** gerado do OpenAPI ([ADR 0003](./adr/0003-api-contract-openapi.md)).
- Auth de rota protegida é verificada **no servidor**; o gate de UI no cliente é conveniência, não segurança.

## Estado: a regra de uma frase
> **Veio do servidor → TanStack Query. Nasce e vive no app → Zustand.**

| | TanStack Query | Zustand |
|---|---|---|
| Estado | server state (remoto, assíncrono) | client state (local, síncrono) |
| Exemplos | lista de alunos, planos, histórico, vídeos | filtros da tabela, rascunho do builder, sidebar aberta |

**Invariante:** nenhum dado mora em dois lugares. Forms = **React Hook Form + resolver Zod**. **Parsing na borda:** todo dado que entra (rede) é validado com o schema Zod da entity antes de virar estado.

## Convenções (o reviewer cobra)
- **Zod é a fonte.** Tipo via `z.infer<>`. Parse na borda (`shared/lib/api/client.ts`).
- **Sem `any`** (use `unknown` + type guard). Sem default export exceto rotas em `app/`.
- **kebab-case** em arquivos; **PascalCase** em componentes; **`useFoo`** em hooks; **`useFooStore`** em stores.
- **Tokens sempre** (ver [`design-system.md`](./design-system.md)); zero hex/fontSize inline. `brand-*` já é forest.
- **Seletores Zustand atômicos** (`useStore(s => s.campo)`).
- **Tabelas/listas longas virtualizadas**; `loading/erro/empty/offline` sempre tratados; mutação **optimistic** com rollback.
- **Acessibilidade (crítico):** WCAG 2.2 AA — HTML semântico, ARIA só quando necessário, teclado completo, foco visível, contraste em light **e** dark, `prefers-reduced-motion`. Tabelas/forms/modais operáveis por leitor de tela.
- **Performance:** Core Web Vitals (LCP/INP/CLS) como meta; dynamic-import de libs pesadas (ApexCharts, FullCalendar); controle de re-render.

## Testes
- **Integração com MSW** é a espinha dorsal da camada de dados: handlers MSW mockam o **contrato da API** (mesmo contrato do `backend-architect`), renderiza a feature e asserta o comportamento visível em success/erro/empty. Valida os endpoints pelo lado do cliente **mesmo sem backend**.
- **Unit** para lógica pura em `entities/*/lib/`.
- Ver setup em `docs/spec-driven-development.md` §verificar e os arquivos `src/test/`.

## Por que isto
- App Router já **é** a camada de roteamento — não duplicar com `pages` do FSD.
- Mesma mental model do app mobile → os dois projetos separados ficam consistentes sem serem monorepo.
- Formaliza a fronteira entity↔feature e as regras de import — onde feature-folder apodrece.
