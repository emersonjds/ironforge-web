# Spec: Vitrine pública do personal (`/p/[slug]`)

> **Status:** draft · **Agente dono:** web + ux (`pixel`) · **Prioridade:** P1 · **Lado:** web
> **Branch:** `feat/public-coach-page` · **Specs relacionadas:** [[dark-theme-refinement]]

## Problema / JTBD
O editor da **Página pública** (`coach-page-editor`) anuncia ao personal que sua vitrine vive em `/p/{slug}` — mas a rota **não existe**: visitar `/p/emerson-coach` cai num **404**. O personal não tem o que compartilhar; o aluno potencial não tem onde "conhecer o profissional e decidir treinar com ele".

**JTBD (visitante / aluno potencial):** ao abrir o link público de um personal, **ver quem ele é (nome, foto, CREF, especialidades, bio) e ter uma ação clara para começar a treinar com ele** — uma landing de conversão simples, sem login, com a identidade Forest.

**JTBD (personal):** ter um link público real e apresentável para divulgar (bio, social, WhatsApp), fechando o loop que o editor já promete.

## Decisão
Criar a **rota pública `/p/[slug]`** que renderiza a vitrine do personal a partir do `CoachProfile`, reaproveitando o layout do **preview que já existe no editor**. Promovê-lo de "preview" a página real, em tela cheia, **sem o chrome do admin** (sem sidebar/header).

**Rendering — Client Component + TanStack Query (decisão travada pela arquitetura):** o mock do projeto é **MSW client-side** (`<MswGate>` no root layout; browser worker no dev/e2e, node server no vitest). Um RSC com fetch no servidor **não passaria pelo mock** (nem há backend real ainda). Portanto a tela é **`"use client"` + `useQuery`**, igual ao resto do app. O `page.tsx` é um Server Component fino que exporta `metadata` **estática** (`title: "Personal | IronForge"`) e renderiza a client screen passando o `slug`.

**O que faremos:**
1. **Rota** `src/app/p/[slug]/page.tsx` (raiz, fora do `(admin)` → sem sidebar). Server Component → metadata estática → `<PublicCoachScreen slug={slug} />`.
2. **Feature slice** `src/features/public-coach/` — `ui/public-coach-screen.tsx` (vitrine + estados) e `api/use-public-coach.ts` (query hook).
3. **Contrato público** — `PublicCoachProfileSchema` (subset **sem** `userId`/`maxAthletes`, que são privados) em `entities/coach-profile/schema.ts`; `getPublicCoachProfile(slug)` → `GET /public/coaches/:slug` (**sem auth**) em `shared/lib/api/coach.ts`.
4. **MSW** `public-coach-handlers.ts` — diretório por slug (seed `emerson-coach`, espelhando o `coach-profile-handlers` + 1 extra), **404** para slug desconhecido. Wire em `handlers.ts`.
5. **Estados** — loading (skeleton), **not-found branded** (slug inexistente → página forest "Personal não encontrado", não o 404 genérico), success (vitrine).
6. **CTA** "Treinar com {primeiro nome}" → `/signup?coach={slug}` (página de signup já existe; query param para atribuição futura).
7. **Padrão dark mode** fiel ao [[dark-theme-refinement]] — `Card`/superfícies `dark:bg-gray-800`+`dark:border-stroke-dark`, CTA `btn-primary` (primário invertido), acento `dark:text-brand-accent`.

**O que decidimos NÃO fazer (e por quê):**
- **Não** fazer SSR/SEO por-coach agora (metadata dinâmica, OG image): exige dado alcançável no servidor (backend real ou mock server-side) que não existe. Metadata **estática** + nota de follow-up. Evita inventar infra.
- **Não** construir captura de lead/onboarding do aluno no web (não existe fluxo de aluno aqui): CTA encaminha ao `/signup` existente. Lead capture real = fatia futura.
- **Não** expor campos privados (`userId`, `maxAthletes`) no contrato público.
- **Não** reescrever o editor; só **promover** o markup do preview a componente de página.

## Dados (ref `data-model.md`)
- **Schema novo (derivado):** `PublicCoachProfileSchema = CoachProfileSchema.omit({ userId: true, maxAthletes: true })` → `PublicCoachProfile`. Sem entidade nova; é uma **view pública** do `CoachProfile`.
- **Endpoint novo (consumido):** `GET /public/coaches/:slug` → `200` `PublicCoachProfile` | `404` slug inexistente. **Sem `Authorization`** (público). Parse na borda (`apiGet` + schema).
- Sem mutation. Sem soft-delete. Sem multi-tenant (recurso público, não escapa tenant pois só expõe o que o personal escolheu publicar).

## Telas / fluxo (ref `design-system.md` + `frontend-architecture.md`)
Rota pública única, full-width, **3 estados**:

```
/p/[slug]
├─ loading  → skeleton (avatar circle + linhas) centrado, Card surface
├─ 404      → página forest: ícone marca + "Personal não encontrado" +
│             "O link pode estar errado ou o personal saiu do ar." + link "IronForge"
└─ success  → VITRINE (centrada, max-w-lg):
              ┌───────────────────────────────────────┐
              │  (•E)  Emerson Coach                   │
              │        Hipertrofia · Força  [chips]    │
              │        CREF 012345-G/SP                │
              │                                        │
              │  «bio multi-linha…»                    │
              │                                        │
              │  [ Treinar com Emerson ]  → /signup    │
              └───────────────────────────────────────┘
              + rodapé "Feito com IronForge"
```
- **Componentes reaproveitados:** `Card` (`shared/ui`), `btn-primary` (globals), `Logo` (`shared/ui/logo`) no header/404, chips de especialidade no padrão `dark:text-brand-accent`.
- **Avatar:** inicial do nome em círculo `bg-brand-500 dark:bg-brand-on-dark` (igual ao preview do editor) ou `<img>` se `avatarUrl`.
- **Tema:** respeita o toggle (ThemeProvider já no root). Sem chrome admin.

## Acessibilidade & segurança
- **A11y:** `<main>` com `<h1>` = nome do personal; chips com texto (não só cor); CTA é `<a>`/`<Link>` focável com foco visível (`btn-primary` já tem ring accent); skeleton com `aria-busy`/`role="status"`; 404 com `role="status"`. Contraste **WCAG 2.2 AA** em light e dark (herda tokens validados do [[dark-theme-refinement]]).
- **Segurança:** endpoint público expõe **apenas** o subset (sem `userId`/`maxAthletes`); sem dados de aluno; sem auth/tenant tocados; sem segredo no bundle. Slug é só lookup (sem injeção — parse Zod na borda). Não renderizar HTML do `bio` (texto puro, sem `dangerouslySetInnerHTML`) → sem XSS.

## Critérios de aceite
- [x] `/p/emerson-coach` renderiza a vitrine (nome, especialidades, CREF, bio, CTA) — **sem** sidebar/header do admin. _(e2e: sidebar "Treinos" tem count 0)_
- [x] CTA "Treinar com {primeiro nome}" aponta para `/signup?coach=emerson-coach`. _(e2e click navega; vitest assert href)_
- [x] Slug inexistente (`/p/nao-existe`) → **not-found branded** (forest), não o 404 genérico nem crash; estado de erro tratado.
- [x] Loading tratado (skeleton/`role=status`).
- [x] Contrato público **não** vaza `userId`/`maxAthletes`. _(schema `.omit` + teste runtime `not.toHaveProperty`)_
- [x] Padrão dark mode fiel: superfícies `dark:bg-gray-800`+`dark:border-stroke-dark`, CTA primário invertido, acento `dark:text-brand-accent`; **AA** em light e dark. _(evidência visual dark confirmada)_
- [x] **Teste de integração MSW** (vitest): vitrine válido, not-found inválido, href do CTA (+ edge specialties/bio + não-vazamento). 6 casos.
- [x] **Teste e2e (Playwright)**: slug válido (screenshot light **e** dark), slug inválido → not-found, CTA navega para `/signup`. **4/4 passando**; evidências em `e2e/evidencias/public-coach-page/`.
- [x] `typecheck`+`lint`+`test` verdes (75/75 vitest, 4/4 e2e); revisão `bug` (D-1/D-2 + nits aplicados); verificação visual.
- [x] **(b)** SVGs de erro irmãos (`500`/`503`/`maintenance`/`success`, light+dark) recoloridos forest, consistentes com o 404 já corrigido.

## Fora de escopo
- SSR/SEO dinâmico por coach (metadata/OG por slug), sitemap.
- Captura de lead / onboarding de aluno no web (CTA só encaminha ao signup).
- Upload/render de `avatarUrl` real (usa inicial; `<img>` só se a URL existir).
- Edição/preview novos no editor; i18n da vitrine; analytics de conversão.
- Backend real do endpoint público (só contrato + mock MSW nesta fatia).

## Perguntas abertas
- **Destino do CTA:** `/signup?coach={slug}` (decisão atual, página existente). Se o PO quiser WhatsApp/lead-form, vira fatia própria. → confirmar com `fitness-market-product-owner` depois.
- **SEO:** quando houver backend server-side, promover `page.tsx` a RSC com `generateMetadata` por slug (OG image). Anotado como follow-up.

## Plano (arquivos / tarefas)
- [ ] `src/entities/coach-profile/schema.ts` — `PublicCoachProfileSchema`/`PublicCoachProfile` (+ export no `index.ts`).
- [ ] `src/shared/lib/api/coach.ts` — `getPublicCoachProfile(slug)` (sem token).
- [ ] `src/shared/lib/msw/public-coach-handlers.ts` — diretório por slug + 404; wire em `handlers.ts`.
- [ ] `src/features/public-coach/api/use-public-coach.ts` — `useQuery` (`["public-coach", slug]`).
- [ ] `src/features/public-coach/ui/public-coach-screen.tsx` — vitrine + loading + not-found.
- [ ] `src/features/public-coach/index.ts` — public API do slice.
- [ ] `src/app/p/[slug]/page.tsx` — Server shell + metadata estática + client screen.
- [ ] `src/test/features/public-coach.test.tsx` — integração MSW (válido / inválido / CTA href).
- [ ] `e2e/public-coach-page.spec.ts` — happy/404/CTA + screenshots light+dark → `e2e/evidencias/public-coach-page/`.
- [ ] `public/images/error/{500,503,maintenance,success}{,-dark}.svg` — recolor forest (b).
- [ ] `docs/design-system.md` / este spec — marcar critérios ao concluir.

## Update 2026-12-27 (IRON-3)

With the API in production, `/p/[slug]` builds its title, description and Open Graph tags from `GET /coaches/by-slug/{slug}`. An unknown slug or an unreachable API falls back to the static title. This replaces the static metadata decision above.
