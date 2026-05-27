<div align="center">

# 🏋️ IronForge Web

### Painel web do personal — a plataforma de coaching B2B2C que substitui MFit + Fitfolio

O personal monta, copia e periodiza treinos, sobe vídeos, cobra recorrente e acompanha seus alunos — tudo de um lugar. O aluno consome o resultado no app mobile ([`ironforge`](../ironforge)).

<br/>

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

[![Zod](https://img.shields.io/badge/Zod-4-3E67B1?style=for-the-badge&logo=zod&logoColor=white)](https://zod.dev/)
[![Vitest](https://img.shields.io/badge/Vitest-4-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)
[![MSW](https://img.shields.io/badge/MSW-2-FF6A33?style=for-the-badge&logo=mockserviceworker&logoColor=white)](https://mswjs.io/)
[![ESLint](https://img.shields.io/badge/ESLint-9-4B32C3?style=for-the-badge&logo=eslint&logoColor=white)](https://eslint.org/)

![Build](https://img.shields.io/badge/build-passing-2D6A4F?style=flat-square)
![Typecheck](https://img.shields.io/badge/typecheck-passing-2D6A4F?style=flat-square)
![Tests](https://img.shields.io/badge/tests-5%20passing-2D6A4F?style=flat-square)
![Theme](https://img.shields.io/badge/theme-Forest%20Minimalist-1B4332?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-555?style=flat-square)

</div>

---

## ✨ O que é

**IronForge** é uma plataforma de coaching fitness **B2B2C** com duas superfícies separadas que compartilham domínio e backend:

| Superfície | Repo | Usuário | Job-to-be-done |
|---|---|---|---|
| **Painel web** (este repo) | `ironforge-web` (Next.js + TailAdmin) | **Personal** (comprador, power-user) | Escalar para N alunos sem a hora administrativa crescer junto |
| **App mobile** | [`ironforge`](../ironforge) (Expo/RN) | **Aluno** (consumidor diário) | Saber o que fazer hoje, fazer certo, registrar rápido, sentir progresso |

> O trabalho cognitivo pesado mora **aqui**, no painel do personal. O app do aluno só mostra o resultado — por isso a web é densa em dados (tabelas, builders, ações em massa) e o app é minimalista.

## 🧱 Stack

| Camada | Escolha |
|---|---|
| Framework | **Next.js 16** (App Router, React Server Components) + **React 19** |
| Linguagem | **TypeScript 6** (strict) |
| Estilo | **Tailwind CSS v4** + base **TailAdmin** (remapeada para a marca) |
| Domínio | **Zod 4** como fonte da verdade (`z.infer<>`) |
| Estado | TanStack Query (servidor) · Zustand (cliente) — *regra: veio do servidor → Query; nasce no app → Zustand* |
| Testes | **Vitest 4** + **MSW 2** (integração/contrato) + Testing Library |
| Qualidade | ESLint 9 + TypeScript strict |
| Fonte | **Inter** (marca, igual ao app) |

## 🚀 Começando

**Pré-requisitos:** Node.js 20.9+ (recomendado 24 LTS).

```bash
npm install        # instala dependências
npm run dev        # sobe em http://localhost:3000
```

### Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento (Turbopack) |
| `npm run build` | Build de produção |
| `npm run start` | Sobe o build de produção |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test` | Vitest (integração MSW) |
| `npm run test:watch` | Vitest em watch |

## 🎨 Design — "Forest Minimalist"

A paleta segue o **app mobile**, adaptada à base TailAdmin: a escala `brand-*` foi remapeada para o **verde-floresta** (`brand-500 = #1B4332`), o focus-ring virou verde e a fonte passou a ser **Inter**. Detalhes e o mapa completo de tokens em [`docs/design-system.md`](./docs/design-system.md).

| Papel | Cor |
|---|---|
| Primary (ações/marca) | `#1B4332` |
| Sucesso/ênfase | `#2D6A4F` |
| Tint (chips/seleção) | `#D8F3DC` |

## 🗂️ Estrutura

```
ironforge-web/
├── src/
│   ├── app/                 # rotas (Next App Router) — base TailAdmin
│   ├── components/          # componentes TailAdmin (→ migram p/ shared/ui)
│   ├── layout/ context/ hooks/ icons/
│   ├── entities/            # 🆕 domínio FSD-lite (schema Zod + lógica pura)
│   │   └── athlete/
│   ├── shared/              # 🆕 infra (lib/api: client tipado + parse Zod)
│   │   └── lib/api/
│   └── test/                # 🆕 Vitest + MSW (handlers, server, setup, specs)
├── docs/                    # 📚 SDD: visão, specs, arquitetura, ADRs, design
│   ├── specs/  adr/
└── .claude/                 # 🤖 agents + skills do projeto
    ├── agents/  skills/
```

> A arquitetura é **FSD-lite** (mesma mental model do app): `app → widgets → features → entities → shared`, imports só para baixo. Migração incremental a partir da base TailAdmin — ver [`docs/frontend-architecture.md`](./docs/frontend-architecture.md).

## 🧪 Testes — contrato de API com MSW

O backend ainda é **arquitetura no papel** (ver abaixo), então os testes de integração validam o **contrato dos endpoints pelo lado do cliente**: handlers MSW mockam a API, o cliente busca, e o **Zod faz parse na borda** — pegando qualquer quebra de contrato (shape inválido, 401 de tenant, paginação por cursor, lista vazia). É o padrão que todas as specs referenciam.

```bash
npm run test
# ✓ GET /coach/athletes (contrato)  — 5 passed
```

## 🏛️ Arquitetura & backend (no papel)

Um **único backend** (Node.js + TypeScript + PostgreSQL) servirá app e web. As escolhas foram pesquisadas e decididas por agentes especialistas e estão documentadas:

- **API:** Fastify + Zod + OpenAPI · **ORM:** Drizzle · **Contrato:** OpenAPI → SDK tipado
- **Cloud:** GCP (Cloud Run + Cloud SQL/AlloyDB + GCS + Cloud CDN + Transcoder API), região São Paulo
- **Multi-tenant:** shared-schema + Postgres RLS (defesa em profundidade) · **Sync offline:** delta/cursor + idempotency + soft-delete

📖 Síntese em [`docs/backend-architecture.md`](./docs/backend-architecture.md) · decisões em [`docs/adr/`](./docs/adr).

## 📚 Documentação (Spec-Driven Development)

Trabalhamos por **SDD**: nenhuma linha de código sem spec. Comece por [`docs/README.md`](./docs/README.md) e [`docs/spec-driven-development.md`](./docs/spec-driven-development.md).

| Doc | |
|---|---|
| [Visão](./docs/platform-vision.md) | por quê / posicionamento (recorte web) |
| [Modelo de dados](./docs/data-model.md) | domínio Zod compartilhado |
| [Design System](./docs/design-system.md) | paleta Forest sobre TailAdmin |
| [Arquitetura Frontend](./docs/frontend-architecture.md) | FSD-lite, RSC, estado, a11y |
| [Arquitetura Backend](./docs/backend-architecture.md) | síntese + ADRs |
| [Specs](./docs/specs) | dashboard, alunos, builder, cópia em massa, vídeo, página pública, billing |

## 🤖 Agents do projeto (`.claude/agents`)

Especialistas que coordenam o projeto **pelos docs** (handoffs escritos, reconciliados pelo PO):

- `web-platform-specialist` — arquitetura web, RSC, segurança, acessibilidade
- `backend-architect` — API, dados, multi-tenant, sync (backend compartilhado)
- `cloud-saas-architect` — cloud (AWS/GCP/Azure), escala, custo, segurança de infra
- `fitness-market-product-owner` — mercado, pricing, prioridade (palavra final)
- `bodybuilding-coach` · `mobile-ui-ux-designer` · `mobile-dev-expert` — domínio, UX e a contraparte mobile do contrato

## 📄 Licença

MIT. Base inicial: [TailAdmin](https://tailadmin.com) (MIT).
