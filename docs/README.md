# IronForge Web — Documentação (SDD)

Esta pasta é a **fonte de verdade** do painel web do personal. Trabalhamos por **Spec-Driven Development**: nenhuma linha de código sem spec. Leia [`spec-driven-development.md`](./spec-driven-development.md) primeiro.

## Mapa
| Doc | O que é |
|---|---|
| [`platform-vision.md`](./platform-vision.md) | Por quê / posicionamento / princípios (recorte web). |
| [`design-system.md`](./design-system.md) | Paleta **Forest Minimalist** adaptada ao TailAdmin + tokens + a11y. |
| [`data-model.md`](./data-model.md) | Domínio Zod (réplica do canônico do app) que a web consome. |
| [`frontend-architecture.md`](./frontend-architecture.md) | FSD-lite sobre Next App Router; estado, RSC, testes, a11y. |
| [`backend-architecture.md`](./backend-architecture.md) | Arquitetura do backend compartilhado (síntese da pesquisa dos agentes). |
| [`spec-driven-development.md`](./spec-driven-development.md) | Processo, agentes, git flow, Definition of Done. |
| [`adr/`](./adr) | Architecture Decision Records (Fastify, Drizzle, OpenAPI, GCP, RLS, sync). |
| [`specs/`](./specs) | Specs por feature (use [`_TEMPLATE.md`](./specs/_TEMPLATE.md)). |

## ADRs
- [0001 — Framework de API: Fastify](./adr/0001-backend-framework-fastify.md)
- [0002 — ORM: Drizzle](./adr/0002-orm-drizzle.md)
- [0003 — Contrato de API: OpenAPI → SDK](./adr/0003-api-contract-openapi.md)
- [0004 — Cloud/IaC/deploy: GCP](./adr/0004-cloud-provider-gcp.md)
- [0005 — Multi-tenant: shared-schema + RLS](./adr/0005-multi-tenant-rls.md)
- [0006 — Sincronização offline](./adr/0006-offline-sync-contract.md)

## Specs (features web do personal)
- [`coach-dashboard`](./specs/coach-dashboard.md) · P0
- [`students-management`](./specs/students-management.md) · P0
- [`workout-builder`](./specs/workout-builder.md) · P0
- [`bulk-assign`](./specs/bulk-assign.md) · P0
- [`video-library`](./specs/video-library.md) · P1
- [`coach-public-page`](./specs/coach-public-page.md) · P1
- [`billing`](./specs/billing.md) · P1

## Relação com o app mobile
App (`ironforge`, Expo/RN) e web (`ironforge-web`, Next/TailAdmin) são **repos separados** que compartilham o **domínio** (`data-model.md`) e o **backend** (`backend-architecture.md`). Os agentes coordenam as duas superfícies pelos docs.
