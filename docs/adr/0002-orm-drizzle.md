# ADR 0002 — ORM / acesso a dados: Drizzle ORM

- **Status:** aceito (no papel) · **Data:** 2026-05-26 · **Decisor:** `backend-architect` · **Contexto:** [`backend-architecture.md`](../backend-architecture.md)

## Contexto
Postgres com domínio rico, multi-tenant via **RLS**, relatórios de histórico de carga (window functions/CTEs), e Zod como fonte da verdade de formato.

## Decisão
**Drizzle ORM**, usando a **linha 0.44.x estável** (não a 1.0-beta ainda).

## Justificativa
- **SQL-first + type-safe:** queries com cara de SQL e inferência de resultado; escape-hatch para SQL cru é de primeira classe (essencial para `LoadHistoryEntry`/relatórios).
- **RLS natural:** integra limpo com Row-Level Security e `SET LOCAL` por transação — central para o multi-tenant ([ADR 0005](./0005-multi-tenant-rls.md)).
- **Zod a partir do schema** (`drizzle-zod`) → um source-of-truth para validação e contrato.
- Sem engine binary (sem cold-start de 50–100ms do Prisma); maior adoção em projetos TS novos em 2026.

## Cuidados / consequências
- **RLS não aparece no tipo inferido** — Drizzle "acha" que a query pode retornar qualquer tenant. Logo RLS é safety-net; o guard de app continua sendo o caminho primário tipado/testado.
- **`drizzle-zod` está deprecado** rumo a geração de schema **first-class** no Drizzle 1.0 — desenhar a camada de schemas já pensando em migrar.
- Transição 0.44→1.0 (Relational Queries v2) trará alguma churn de API — migração planejada, não imediata.

## Alternativas descartadas
- **Kysely** (runner-up): query-builder puro com inferência ainda mais estrita; trocar se quisermos controle total de SQL e migration próprio.
- **Prisma:** DX/abstração máxima, mas mais opaco, historicamente mais fraco em RLS, adiciona engine/cold-start.
- **TypeORM:** legado, decorators, DX inferior em 2026.
