# IronForge — Arquitetura de Backend (síntese)

> **Status:** decisão recomendada (no papel) · **Autores:** `backend-architect` + `cloud-saas-architect`, reconciliados pelo `web-platform-specialist` e validados pelo `fitness-market-product-owner` · **Data:** 2026-05-26
>
> Este documento é o resultado da "conversa entre agentes": cada especialista produziu um brief de pesquisa (2026), as perguntas em aberto de um foram respondidas pelo outro, e aqui está a síntese reconciliada. **Não há código de backend nesta fase** — isto é a arquitetura e as decisões que o futuro repo `ironforge-api` vai implementar. As decisões formais estão em [`adr/`](./adr).

---

## 1. Contexto

UM backend (Node.js + TypeScript + PostgreSQL) serve **dois clientes em repos separados**:
- **`ironforge`** — app Expo/React Native do **aluno** (offline-first, otimista, sincroniza deltas).
- **`ironforge-web`** — painel Next.js do **personal** (power-user; monta/copia/periodiza treino, biblioteca de vídeo, cobrança).

O domínio é o modelo Zod em [`data-model.md`](./data-model.md) (replicado de `ironforge/docs/07-data-model-v2.md`). **Zod é a fonte da verdade** de formato; o schema do banco e o I/O da API conformam a ele.

Requisitos: multi-tenant (tenant = coach), offline-first no mobile, vídeo via pre-signed URL + transcode/HLS, pagamentos BR depois, **escalável + seguro + global** (começa no Brasil).

## 2. Decisões (resumo)

| Área | Decisão | ADR |
|---|---|---|
| Framework de API | **Fastify** + `fastify-type-provider-zod` + `@fastify/swagger` | [0001](./adr/0001-backend-framework-fastify.md) |
| ORM / acesso a dados | **Drizzle ORM** (linha 0.44.x estável; plano de migração p/ 1.0) | [0002](./adr/0002-orm-drizzle.md) |
| Contrato de API | **OpenAPI 3.1 gerado do servidor → SDK tipado por cliente** (`oasdiff` no CI) | [0003](./adr/0003-api-contract-openapi.md) |
| Cloud | **GCP** (Cloud Run + Cloud SQL/AlloyDB + GCS + Cloud CDN + Transcoder API), região `southamerica-east1` (SP) | [0004](./adr/0004-cloud-provider-gcp.md) |
| Multi-tenant | **Shared-schema + Postgres RLS** sob guard de app (defesa em profundidade) | [0005](./adr/0005-multi-tenant-rls.md) |
| Sync offline | **Delta/cursor pull + fila de mutações com idempotency key + soft-delete** | [0006](./adr/0006-offline-sync-contract.md) |
| IaC / deploy | **Terraform/OpenTofu** + GitHub Actions → imagem Docker → Cloud Run | [0004](./adr/0004-cloud-provider-gcp.md) |
| Dev local | **docker-compose**: Postgres + Redis + MinIO (S3/GCS-compatível) | — |

## 3. Arquitetura de referência

```
                        ┌───────────────────────────────────────────────┐
   Coach (Next.js SSR)  │                 Cloud CDN (signed URLs)        │
   Cloud Run / Vercel   │        HLS .m3u8/.ts + thumbnails/GIF          │
        │               └───────────────▲───────────────────────────────┘
        │ HTTPS                          │ origin
        │                        ┌───────┴────────┐
        ▼                        │  GCS bucket     │  raw-uploads / transcoded / public
 ┌──────────────┐  signed PUT    │  prefixo por    │
 │  Node API    │───────────────▶│  tenant (coach) │
 │  (Fastify,   │                └───────┬─────────┘
 │   Cloud Run) │                        │ Eventarc / Pub-Sub (object.finalize)
 │  RLS + JWT   │                        ▼
 └──┬────────┬──┘                ┌──────────────────┐    ┌──────────────────┐
    │        │  publica evento   │ Transcode worker │───▶│ Transcoder API   │
    │        └──────────────────▶│ (Cloud Run Job)  │    │ HLS + thumbnails │
    │  conexão pooled (Auth Proxy + PgBouncer tx-mode)   └──────────────────┘
    ▼
 ┌──────────────┐   read replicas   ┌──────────────┐     ┌──────────────┐
 │ Cloud SQL /  │◀─────────────────▶│  Upstash /   │     │ Secret Mgr   │
 │ AlloyDB (PG) │   pub/sub p/       │  Memorystore │     │ (chaves,     │
 │ RLS, VPC,    │   invalidação      │  Redis       │     │  credenciais)│
 │ crypto@rest  │   de cache         └──────┬───────┘     └──────────────┘
 └──────────────┘                          │ eventos
                                           ▼
 Aluno (Expo/RN)  ◀── Expo Push (FCM/APNs) ──┐
   cache offline  ◀── SSE (web) ─────────────┘   invalida cache ao atribuir/editar plano
                  ◀── HLS via CDN (signed) ──     stream de vídeo

  Borda: Cloud Armor (WAF) na frente do Load Balancer + Cloud Run; tudo em VPC;
         Cloud SQL/Redis sem IP público (Private Service Connect / VPC connector).
```

## 4. Fluxos-chave

### 4.1 Upload e entrega de vídeo (assíncrono)
1. Personal pede um signed URL no painel web → `POST /videos` cria `Video{status:pending}` e devolve URL de upload **resumable** para o GCS.
2. Browser sobe o binário **direto para o GCS** (a API nunca recebe o arquivo).
3. `object.finalize` dispara via **Eventarc/Pub-Sub** um **Cloud Run Job** que chama a **Transcoder API** (gera ladder HLS adaptativo + thumbnail/GIF).
4. Job atualiza `Video.status: processing→ready|error`, grava `hlsUrl`/`thumbnailUrl`/`gifUrl`, e **publica evento no Redis** → SSE/push invalida o cache dos clientes.
5. Entrega via **Cloud CDN com signed URL** (TTL curto); originais ficam privados.

### 4.2 Cópia em massa de treino (`bulk-assign`)
`POST /plan-templates/:id/bulk-assign { athleteIds[], startDate, coachNotes? }` roda em **uma transação**: cria N `AssignedPlan` como **snapshots congelados** do template, reporta progresso, e publica eventos de invalidação por aluno. Ver spec [`bulk-assign`](./specs/bulk-assign.md).

### 4.3 Sincronização offline (mobile)
- **Pull:** `GET /sync?cursor=...` retorna só o que mudou desde o cursor (incluindo *tombstones* via `deletedAt`), paginado por cursor monotônico.
- **Push de writes:** fila de mutações persistente no device; cada mutação carrega um **idempotency key** (UUID do cliente). Re-envio retorna o mesmo resultado (sem duplicar) — protege contra *retry storms* em rede de academia.
- **Conflitos:** last-write-wins por `version`/`updatedAt`; conflito sensível (ex.: edição simultânea coach↔aluno do plano) é sinalizado ao usuário. CRDT é overkill aqui.
- Colunas obrigatórias em entidade sincronizável: `updatedAt timestamptz`, `version int`, `deletedAt timestamptz null`. Ver [ADR 0006](./adr/0006-offline-sync-contract.md).

## 5. Multi-tenant, auth e o pitfall do pooler (decisão reconciliada)

**Defesa em profundidade:**
- **App-layer guard (primário):** middleware deriva o tenant do JWT `{ userId, role, coachId?, athleteId? }` e aplica em todo repositório Drizzle. JWT nunca lê tenant de header/query.
- **Postgres RLS (safety-net):** policies por `coach_id`; a app conecta com role **não-owner** com grants explícitos.
- **⚠️ Pitfall load-bearing (backend ↔ cloud):** com **PgBouncer em transaction mode** (escolha do cloud-architect), o contexto de tenant **precisa** ser setado com `SET LOCAL app.current_coach_id = $1` **dentro da mesma transação** — nunca `SET` de sessão (vazaria para a próxima request no pool). Isto é condição de corretude do isolamento.
- RLS **não** aparece no tipo inferido do Drizzle — por isso o guard de app continua sendo o caminho primário tipado/testado; RLS é a rede de segurança contra bug.

## 6. Validação e segurança

- **Zod na borda:** parse de todo input no handler Fastify (via type-provider); 4xx = violação de contrato, não surpresa. Sem PII em logs.
- **OWASP API Top 10** como checklist: BOLA/BFLA mitigados por RLS + checagem de ownership; sem mass-assignment; rate limiting (token bucket no Redis por tenant + por IP, Cloud Armor como 1ª linha); JWT curto + refresh rotativo (SecureStore no Expo).
- **LGPD:** dados na região SP; export e exclusão (right to erasure) desenhados desde o início; o dado de treino/carga **é do aluno** (portável entre coaches).
- **Vídeo:** HLS protegido por signed URL/cookie com TTL curto; chave privada no Secret Manager.

## 7. Custo e escala (sketch)

| Tier | Compute | DB | Cache | Storage+CDN | Transcode | Total aprox. (USD/mês) |
|---|---|---|---|---|---|---|
| **MVP** | Cloud Run scale-to-zero | Cloud SQL menor | Upstash pay-per-req | GCS+CDN | pay-per-min | **~$50–120** |
| **Growth** | Cloud Run `min≥2` | AlloyDB + replica | Memorystore | CDN domina | escala c/ uso | **~$1k–3k+** |

Gatilho MVP→Growth: latência de cold start começa a doer (sobe `min-instances`) e/ou conexões/leitura saturam o Cloud SQL (migra para AlloyDB + read replicas). Cada peça do MVP é a versão barata da topologia final — crescer é trocar serviço, **não reescrever**.

## 8. Runners-up registrados (quando trocar)

- **NestJS** no lugar do Fastify: se o time crescer muito e quiser DI/módulos impostos ou for para microsserviços.
- **oRPC 1.0** como camada de contrato (DX tRPC-like **com** OpenAPI nativo): avaliar se quisermos inferência ponta-a-ponta no web mantendo OpenAPI para o Expo. **Item rastreado**, não adotado ainda.
- **Kysely** no lugar do Drizzle: se quiserem query-builder puro com controle total de SQL.
- **AWS** no lugar do GCP: se houver expertise/contrato AWS. Atenção: **App Runner entrou em maintenance mode (abr/2026)** → usar ECS Express Mode/Fargate + RDS/Aurora + S3+CloudFront + MediaConvert (~33% mais caro no transcode, sem scale-to-zero). **Azure Media Services foi descontinuado** — sem substituto gerenciado direto.
- **PowerSync/ElectricSQL** no lugar do sync custom: se o protocolo próprio custar manutenção demais.

## 9. Perguntas em aberto (handoffs para o dono/PO)

1. **Hosting do Next.js:** Cloud Run (uma cloud só) vs Vercel (melhor DX, +1 vendor + egress). *Decisão de time/custo.*
2. **Pagamentos:** Pix Automático recorrente entra em **GA jun/2026** — confirmar timing do roadmap de billing; desenhar **payment-abstraction layer** desde já (Stripe primário, Pagar.me/Mercado Pago fallback). PCI fica no provider (tokenização). Acionar `microcredito-fintech-br-specialist` na fase.
3. **Apetite por churn do Drizzle 0.44→1.0** (Relational Queries v2 + schema-gen que aposenta `drizzle-zod`).
4. **Isolamento enterprise:** confirmar que não há requisito de isolamento físico já no MVP (senão, schema-per-tenant antes).
5. **CMEK / retenção de auditoria:** jurídico/PO definem requisitos LGPD concretos.

---

*Fontes completas dos briefs nos transcripts dos agents `backend-architect` e `cloud-saas-architect` (pesquisa 2026-05-26). Principais: comparativos de framework/ORM (Encore, PkgPulse, Bytebase), RLS multi-tenant (Permit.io, techbuddies.io), pricing/serviços cloud (GCP/AWS docs, Sliplane, Cloud Burn), oRPC 1.0 (InfoQ), Pix Automático (Stripe/Rebill).*
