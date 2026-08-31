# Spec: Biblioteca de Vídeo (upload + entrega segmentada por executante)

> **Status:** draft · **Agente dono:** web-platform-specialist (+ cloud-saas-architect no pipeline) · **Prioridade:** P1 · **Lado:** web
> **Branch:** `feat/video-library` · **Specs relacionadas:** [[workout-builder]]

## Problema / JTBD
O personal quer **mostrar a técnica certa** com vídeo de quem o aluno se identifica, sem WhatsApp solto. Precisa subir vídeos, organizá-los por exercício, e que o aluno receba o vídeo certo (executante A/B/universal) com latência baixa.

## Decisão
- **Upload direto e seguro:** `POST /videos` cria `Video{status:pending}` e devolve **pre-signed URL** (resumable) → o browser sobe o binário **direto pro object storage** (a API nunca recebe o arquivo). Transcode assíncrono gera HLS adaptativo + thumbnail/GIF; `status: processing→ready|error`. Entrega via **CDN com signed URL**. Ver [`backend-architecture.md`](../backend-architecture.md) §4.1.
- **Segmentação por executante com rótulo explícito:** `performerGender: male|female|all` apresentado como **Masculino / Feminino / Ambos** (decisão 2026-08-31, feedback de cliente — SPA-248). Preferência do aluno (`same|any`) resolve qual entregar. O rótulo é do vídeo, nunca do exercício.
- **Curadoria:** vídeo entra com checklist técnico (amplitude, ângulo, carga ~60–70%, sem compensação de risco). `verifiedBy`/`verifiedAt`.
- **Ligação ao exercício:** `ExerciseDemo` (exercício ↔ vídeo, `isPrimary`, `coachNote`).
- **NÃO** fazer: categorias "exercício de homem/mulher"; passar o binário pela API.

## Dados (ref `data-model.md`)
`Video`, `ExerciseDemo`, `Exercise`. Upload de vídeo do coach tem prioridade sobre o genérico. `react-dropzone` para a UI de upload (já no projeto). Tenant: `Video.coachId`.

## Telas / fluxo
Rota: `src/app/(admin)/videos/...` (já existe um `components/videos`). Lista por exercício; card de vídeo com status (badge: processing/ready/error). Upload: dropzone → barra de progresso (upload direto) → estado "processando" (poll/SSE) → "pronto". Estados: empty (sem vídeos), erro de transcode (retry), processing (não bloqueia o resto).

## Acessibilidade & segurança
Player com legendas/controles acessíveis; thumbnails com `alt`. Status comunicado por texto+ícone, não só cor. Signed URL com TTL curto; originais privados; só o coach dono gerencia. Validar tipo/tamanho no client e no contrato.

## Critérios de aceite
- [ ] Upload via pre-signed URL (binário não passa pela API).
- [ ] Estados pending→processing→ready/error refletidos na UI (poll/SSE).
- [ ] Vincular vídeo a exercício como demo (primary/secundário) com nota.
- [ ] Seleção de executante como Masculino/Feminino/Ambos (rótulo explícito, decisão 2026-08-31).
- [ ] Teste MSW: criar (recebe URL assinada mockada), listar por status, erro de transcode.

## Fora de escopo
Implementação real do transcode/CDN (infra — `cloud-saas-architect`). Edição de vídeo no browser.

## Perguntas abertas
- Provider de transcode/CDN definido no [ADR 0004](../adr/0004-cloud-provider-gcp.md) (GCP Transcoder + Cloud CDN); confirmar formatos/ladder com `cloud-saas-architect`.

## Plano (arquivos / tarefas)
- [ ] `src/entities/video/{schema}` + `exercise-demo`
- [ ] `src/features/upload-video/{hooks,components,screen}`
- [ ] `src/widgets/video-uploader` (adapta `components/videos`)
- [ ] `src/app/(admin)/videos/page.tsx`
- [ ] `src/test/video-library.test.tsx` (MSW)
