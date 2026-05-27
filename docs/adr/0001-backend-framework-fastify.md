# ADR 0001 — Framework de API: Fastify

- **Status:** aceito (no papel) · **Data:** 2026-05-26 · **Decisor:** `backend-architect` · **Contexto:** [`backend-architecture.md`](../backend-architecture.md)

## Contexto
UM backend long-running (sync, fila de transcode, SSE/push, webhooks de pagamento) que serve **dois clientes em repos separados** (Expo + Next.js). O requisito dominante é um **contrato HTTP estável + OpenAPI**, não edge nem RPC mono-TS. Zod é a fonte da verdade do domínio.

## Decisão
**Fastify** + `fastify-type-provider-zod` + `@fastify/swagger`.

## Justificativa
- Os mesmos schemas Zod do domínio validam request/response **e** alimentam a geração de OpenAPI 3.1 → SDK para app e web. Casa com "Zod como source of truth".
- Performático (~62k req/s, serialização por JSON-schema), plugin system maduro, sem cold-start de engine (long-running).
- Estrutura suficiente via plugins/encapsulation sem o boilerplate/curva enterprise do NestJS.

## Alternativas descartadas
- **NestJS** (runner-up): DI/módulos impostos custam boilerplate que o time não precisa nesta fase. Trocar se escalar para microsserviços/time grande.
- **Hono:** brilha em edge/serverless; aqui o workload é long-running com filas e SSE — fora do sweet spot.
- **Express:** legado, sem Zod/OpenAPI nativos.
- **tRPC:** acopla cliente↔servidor no mesmo projeto TS — ruim para Expo em repo separado e para clientes futuros poliglotas.

## Consequências
- Disciplina de arquitetura (módulos por domínio, camadas service/repo) fica por conta do time, não imposta pelo framework.
- Ver [ADR 0003](./0003-api-contract-openapi.md) para como o OpenAPI vira SDK nos clientes.
