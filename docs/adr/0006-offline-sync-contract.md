# ADR 0006 — Contrato de sincronização offline

- **Status:** aceito (no papel) · **Data:** 2026-05-26 · **Decisor:** `backend-architect` + `mobile-dev-expert` · **Contexto:** [`backend-architecture.md`](../backend-architecture.md)

## Contexto
O app do aluno é **offline-first** (academia sem sinal, rede instável → retry storms). Otimista nas escritas, sincroniza deltas. As entidades de log são *append-mostly* e raramente concorrem.

## Decisão
**Delta/cursor pull + fila de mutações com idempotency key + soft-delete**, sem engine de sync de terceiros.

### Colunas obrigatórias em toda entidade sincronizável
- `updatedAt timestamptz` — base do delta.
- `version int` — bump no update; detecta conflito.
- `deletedAt timestamptz null` — soft-delete; vira *tombstone* no sync.

### Pull (download)
`GET /sync?cursor=...` retorna **só o que mudou** desde o cursor (incluindo tombstones), paginado por **cursor monotônico** (nunca offset). Cliente faz rebase-on-pull.

### Push (writes otimistas)
Fila persistente no device; cada mutação carrega um **idempotency key** (UUID do cliente). O servidor guarda `key → resultado`; re-envio devolve o mesmo resultado em vez de duplicar. TTL/limpeza das keys definidos.

### Conflitos
Last-write-wins por `version`/`updatedAt` para a maioria (`SetLog` raramente concorre). Conflito sensível (edição simultânea coach↔aluno de um plano) é **sinalizado ao usuário**. CRDT é overkill.

## Justificativa
- Protocolo maduro (2026), retries seguros, reconciliação de deletes; casa com as entidades de log.
- `AssignedPlan` já é **snapshot imutável** → o treino do dia não muda sob o pé do aluno, simplificando o sync.

## Consequências
- Soft-delete + tombstones exigem job de GC e `WHERE deletedAt IS NULL` + índices nas leituras.
- A **web** (`ironforge-web`) não precisa de offline-first, mas **consome o mesmo contrato** — e os testes de integração MSW validam esse contrato pelo lado do cliente.

## Alternativa descartada
- **PowerSync/ElectricSQL/WatermelonDB-sync:** adotar só se o protocolo custom custar manutenção demais; hoje o domínio é simples o bastante.
