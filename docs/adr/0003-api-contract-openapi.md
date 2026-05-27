# ADR 0003 — Contrato de API: OpenAPI gerado → SDK por cliente

- **Status:** aceito (no papel) · **Data:** 2026-05-26 · **Decisor:** `backend-architect` + `web-platform-specialist` · **Contexto:** [`backend-architecture.md`](../backend-architecture.md)

## Contexto
**Repos separados, sem monorepo:** um cliente Expo (RN) e um Next.js. Ambos precisam de tipos de request/response estáveis e sincronizados, sem hand-rolling. O app mobile tem ciclo de deploy próprio (app stores) — uma quebra de contrato silenciosa é cara.

## Decisão
Schemas Zod do domínio → Fastify emite **OpenAPI 3.1** (`@fastify/swagger`) → cada repo de cliente **gera seu SDK tipado** (ex.: Hey API / `openapi-typescript`) no build/CI. O spec versionado é o artefato de fronteira. **`oasdiff` roda no CI** para barrar breaking changes antes do release.

## Justificativa
- Contrato versionável e **idioma-agnóstico** (não acopla TS↔TS como o tRPC).
- Clientes nunca escrevem tipos de I/O à mão — derivam do contrato.
- `oasdiff` gera changelog e protege o app mobile de quebras inadvertidas.

## Alternativas descartadas
- **tRPC:** acoplamento alto e mesmo projeto TS — inviável para Expo em repo separado.
- **Pacote npm de "Zod compartilhado":** reintroduz acoplamento de versão entre repos; preferir OpenAPI como fronteira.

## Item rastreado (open question)
- **oRPC 1.0** (dez/2025): DX estilo tRPC **com** OpenAPI 3.1 nativo e Standard Schema (Zod). É o melhor meio-termo se quisermos inferência ponta-a-ponta no web e ainda exportar OpenAPI para o Expo. **Avaliar** antes de implementar o backend; não adotado ainda.
