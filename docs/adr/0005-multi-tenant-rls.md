# ADR 0005 — Multi-tenant: shared-schema + Postgres RLS

- **Status:** aceito (no papel) · **Data:** 2026-05-26 · **Decisor:** `backend-architect` + `cloud-saas-architect` · **Contexto:** [`backend-architecture.md`](../backend-architecture.md)

## Contexto
Tenant = **coach**. Um coach **nunca** pode ler dados de outro. Dados de saúde/treino de múltiplos clientes exigem isolamento confiável. Early-stage → custo/operação importam.

## Decisão
**Shared DB, shared schema** com **`tenant_id` (coach) + PostgreSQL Row-Level Security**, em **defesa em profundidade**:

1. **App-layer guard (primário):** middleware deriva o tenant do JWT `{ userId, role, coachId?, athleteId? }` e aplica em todo repositório Drizzle. Tenant **nunca** vem de header/query.
2. **RLS (safety-net):** policies por `coach_id`; a app conecta com role **não-owner** com grants explícitos (RLS não se aplica a owner/superuser).
3. **Storage:** isolamento por **prefixo de bucket por tenant** + signed URLs com escopo.

## ⚠️ Invariante de corretude (pitfall load-bearing)
Com **PgBouncer em transaction mode** (escolha do [ADR 0004](./0004-cloud-provider-gcp.md)), o contexto de tenant **deve** ser setado com `SET LOCAL app.current_coach_id = $1` **dentro da mesma transação** — **nunca** `SET` de sessão (vazaria para a próxima request no pool). Toda operação tenant-scoped abre transação, seta o contexto, executa, commita.

## Justificativa
- App filtra (tipado, testado) **e** o banco recusa cross-tenant em caso de bug → elimina classes inteiras de vazamento entre coaches (OWASP BOLA/BFLA).
- Shared-schema é o mais barato/operável no MVP.

## Consequências / evolução
- RLS adiciona ~2–4% de overhead em coluna indexada e exige role/policy bem configurados.
- **Caminho de promoção:** *schema-per-tenant* apenas para tenants enterprise que exijam isolamento mais forte. **DB-per-tenant evitado** no MVP (custo/operação explodem).
- Confirmar com o PO que não há requisito de isolamento **físico** já no MVP.
