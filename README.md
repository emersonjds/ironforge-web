<div align="center">

# 🏋️ IronForge Web

### Painel web do personal — plataforma de coaching fitness B2B2C

O personal monta e periodiza treinos, sobe vídeos de demonstração, cobra recorrente e acompanha seus alunos — tudo de um lugar. O aluno consome o resultado no app mobile ([`ironforge`](../ironforge)).

<br/>

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

[![TanStack Query](https://img.shields.io/badge/TanStack_Query-5-FF4154?style=for-the-badge&logo=reactquery&logoColor=white)](https://tanstack.com/query)
[![Zod](https://img.shields.io/badge/Zod-4-3E67B1?style=for-the-badge&logo=zod&logoColor=white)](https://zod.dev/)
[![React Hook Form](https://img.shields.io/badge/React_Hook_Form-7-EC5990?style=for-the-badge&logo=reacthookform&logoColor=white)](https://react-hook-form.com/)
[![MSW](https://img.shields.io/badge/MSW-2-FF6A33?style=for-the-badge&logo=mockserviceworker&logoColor=white)](https://mswjs.io/)
[![Vitest](https://img.shields.io/badge/Vitest-4-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)

![Build](https://img.shields.io/badge/build-passing-2D6A4F?style=flat-square)
![Tests](https://img.shields.io/badge/tests-24%20passing-2D6A4F?style=flat-square)
![Theme](https://img.shields.io/badge/theme-Forest%20Minimalist-1B4332?style=flat-square)
[![License: MIT](https://img.shields.io/badge/license-MIT-555?style=flat-square)](./LICENSE)

</div>

---

## ✨ O que é

**IronForge** é uma plataforma de coaching fitness **B2B2C** com duas superfícies separadas que compartilham domínio e backend:

| Superfície | Repo | Usuário | Job-to-be-done |
|---|---|---|---|
| **Painel web** (este repo) | `ironforge-web` | **Personal** (comprador, power-user) | Escalar para N alunos sem a hora administrativa crescer junto |
| **App mobile** | [`ironforge`](../ironforge) (Expo/RN) | **Aluno** (consumidor diário) | Saber o que fazer hoje, fazer certo, registrar rápido, sentir progresso |

> O trabalho cognitivo pesado mora **aqui**, no painel do personal — por isso a web é densa em dados (tabelas, builders, ações em massa) e o app é minimalista.

### Telas (com dados mockados via MSW)

`Dashboard` · `Alunos` · `Treinos` (+ builder) · `Vídeos` · `Cobrança` · `Página pública`

O backend ainda é arquitetura no papel; em desenvolvimento a aplicação roda **100% sem backend** — o [MSW](https://mswjs.io/) intercepta as requisições e serve dados de exemplo que respeitam o contrato (validado por Zod na borda).

## 🚀 Começando

**Pré-requisitos:** Node.js 20.9+ (recomendado 24 LTS) e [pnpm](https://pnpm.io/).

```bash
pnpm install      # instala dependências
pnpm dev          # sobe em http://localhost:3000 (com mock MSW habilitado)
```

O mock é ligado em desenvolvimento pelo arquivo [`.env.development`](./.env.development) (`NEXT_PUBLIC_API_MOCK=enabled`). Os builds de produção (`pnpm build` / `pnpm start`) **não** carregam esse flag — quando o backend existir, basta apontar `NEXT_PUBLIC_API_URL`.

### Scripts

| Comando | O que faz |
|---|---|
| `pnpm dev` | Servidor de desenvolvimento (mock MSW ligado) |
| `pnpm build` | Build de produção |
| `pnpm start` | Sobe o build de produção |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm test` | Vitest (integração MSW + unit) |
| `pnpm test:watch` | Vitest em watch |

## 🧱 Stack

| Camada | Escolha |
|---|---|
| Framework | **Next.js 16** (App Router, React Server Components) + **React 19** |
| Linguagem | **TypeScript** (strict) |
| Estilo | **Tailwind CSS v4** — tokens da marca via `@theme` em `globals.css` |
| Domínio | **Zod 4** como fonte da verdade (`z.infer<>`, parse na borda) |
| Estado | **TanStack Query** (servidor) · Zustand (cliente) |
| Forms | **React Hook Form** + resolver Zod |
| Testes | **Vitest 4** + **MSW 2** (integração/contrato) + Testing Library |
| Fonte | **Inter** (igual ao app) |

## 🎨 Design — "Forest Minimalist"

A paleta segue o **app mobile**: a escala `brand-*` é o **verde-floresta** (`brand-500 = #1B4332`), o focus-ring é verde e a fonte é **Inter**. O logo é o mesmo do app (hexágono + halter). Mapa completo de tokens em [`docs/design-system.md`](./docs/design-system.md).

| Papel | Cor |
|---|---|
| Primary (ações/marca) | `#1B4332` |
| Sucesso/ênfase | `#2D6A4F` |
| Tint (chips/seleção) | `#D8F3DC` |

Suporte completo a **dark mode** (estratégia de classe `.dark`, alternável no header) e acessibilidade **WCAG 2.2 AA**.

## 🗂️ Estrutura (FSD-lite)

```
src/
├── app/                 # rotas (Next App Router) — só wiring
│   ├── (admin)/         # dashboard, students, plans, videos, billing, me
│   └── (full-width-pages)/  # auth, error
├── features/            # casos de uso: dashboard, students, plans, videos, billing, coach-page
├── entities/            # domínio: athlete, plan, video, coach-profile, billing (schema Zod + lógica pura)
├── shared/
│   ├── lib/api/         # client HTTP tipado (parse Zod na borda)
│   ├── lib/query/       # TanStack Query provider
│   ├── lib/msw/         # handlers do mock (= contrato da API)
│   └── ui/              # design system (ex.: logo)
├── layout/ context/ icons/   # shell e infra de UI
└── test/                # Vitest + MSW (handlers, server, setup, specs)
docs/                    # SDD: visão, data-model, arquitetura, ADRs, design, specs
.claude/                 # agents + skills do projeto
```

> Arquitetura **FSD-lite**: `app → features → entities → shared`, imports só para baixo, public API por slice. Ver [`docs/frontend-architecture.md`](./docs/frontend-architecture.md).

## 🧪 Testes — contrato de API com MSW

Como o backend ainda é arquitetura no papel, os testes de integração validam o **contrato dos endpoints pelo lado do cliente**: handlers MSW mockam a API, o cliente busca e o **Zod faz parse na borda** — pegando qualquer quebra de contrato (shape inválido, 401 de tenant, lista vazia). Toda feature que fala com a API tem teste de integração.

```bash
pnpm test
# Test Files  7 passed (7)
#      Tests  24 passed (24)
```

## 🏛️ Backend (no papel)

Um **único backend** (Node.js + TypeScript + PostgreSQL) servirá app e web:

- **API:** Fastify + Zod + OpenAPI · **ORM:** Drizzle · **Contrato:** OpenAPI → SDK tipado
- **Cloud:** GCP (Cloud Run + Cloud SQL/AlloyDB + GCS + Cloud CDN + Transcoder API), região São Paulo
- **Multi-tenant:** shared-schema + Postgres RLS · **Sync offline:** delta/cursor + idempotency + soft-delete

📖 Síntese em [`docs/backend-architecture.md`](./docs/backend-architecture.md) · decisões em [`docs/adr/`](./docs/adr).

## 📚 Documentação (Spec-Driven Development)

Trabalhamos por **SDD**: nenhuma linha de código sem spec. Comece por [`docs/README.md`](./docs/README.md) e [`docs/spec-driven-development.md`](./docs/spec-driven-development.md). Specs e planos vivem em [`docs/superpowers/`](./docs/superpowers).

## 📄 Licença

Distribuído sob a licença **MIT** — ver [`LICENSE`](./LICENSE). Construído sobre a base [TailAdmin](https://tailadmin.com) (também MIT).
