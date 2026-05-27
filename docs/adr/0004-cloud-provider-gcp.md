# ADR 0004 — Cloud, IaC e deploy: GCP

- **Status:** aceito (no papel) · **Data:** 2026-05-26 · **Decisor:** `cloud-saas-architect` · **Contexto:** [`backend-architecture.md`](../backend-architecture.md)

## Contexto
SaaS multi-tenant, offline-first, com pipeline de vídeo (upload → transcode → HLS → CDN) e pagamentos BR depois. Começa no Brasil (latência/LGPD → região São Paulo), cresce global. Cost matters (early-stage).

## Decisão
**GCP** como provider primário, tudo em `southamerica-east1` (SP):

| Camada | Serviço |
|---|---|
| Compute (Node API) | **Cloud Run** (scale-to-zero no MVP, `min-instances` no growth) |
| Postgres | **Cloud SQL** (MVP) → **AlloyDB** (growth) |
| Pooling | **Cloud SQL Auth Proxy + PgBouncer (transaction mode)** |
| Object storage | **GCS** (signed URL resumable; prefixo por tenant) |
| CDN / vídeo | **Cloud CDN + signed URLs** |
| Transcode | **GCP Transcoder API** (~33% mais barato que MediaConvert) |
| Cache / broker | **Upstash Redis** (MVP) → **Memorystore** (growth) |
| Push / realtime | **Expo Push** (mobile) + **SSE** (web) sobre pub/sub no Redis |
| Secrets | **Secret Manager** |
| WAF | **Cloud Armor** |
| IaC | **Terraform / OpenTofu** (state remoto em GCS + locking) |
| CI/CD | **GitHub Actions** → build Docker (multi-stage) → Artifact Registry → `gcloud run deploy`; migrations em passo gated |
| Dev local | **docker-compose**: Postgres + Redis + **MinIO** (S3/GCS-compatível) |

## Justificativa
- Cloud Run + Transcoder API mais baratos/simples para este workload; scale-to-zero é ideal no MVP.
- Região SP cobre latência e LGPD.
- Cada peça do MVP é a versão barata da topologia final → crescer é **trocar serviço, não reescrever**.

## Alternativas / cuidados
- **AWS (runner-up coerente):** ECS Express Mode/Fargate + RDS/Aurora + S3+CloudFront + MediaConvert. Trocar se houver expertise/contrato AWS. **⚠️ App Runner entrou em maintenance mode (abr/2026)** — não usar. **⚠️ Azure Media Services foi descontinuado** — sem transcode gerenciado direto, Azure cai.
- **Vendor lock-in:** Terraform/OpenTofu mitiga; portar GCP↔AWS fica viável.
- **Pooler vs RLS:** `SET LOCAL` por transação é obrigatório com PgBouncer transaction-mode (ver [ADR 0005](./0005-multi-tenant-rls.md)).

## Custo (sketch)
MVP ~$50–120/mês · Growth ~$1k–3k+/mês (CDN egress domina no growth).
