# Spec: Pagamento recorrente (SaaS + personal↔aluno)

> **Status:** draft · **Agente dono:** fitness-market-product-owner (+ backend-architect, microcredito-fintech-br-specialist) · **Prioridade:** P1 · **Lado:** web
> **Branch:** `feat/billing` · **Specs relacionadas:** [[students-management]] [[coach-public-page]]

## Problema / JTBD
Recorrência é a receita. Dois lados: o **IronForge cobra o personal** (SaaS por nº de alunos) e o **personal cobra o aluno** (a plataforma gerencia o cartão recorrente e fica com um take-rate). O personal quer parar de gerenciar gateway e cobrança manual.

## Decisão (modelo dois lados)
- **IronForge → personal:** SaaS por faixa de alunos (ex.: Starter grátis até 3 · Pro até 20 · Elite ilimitado). Trial 14 dias, **paywall proativo** no dia 12, **nunca bloqueia alunos existentes** — só impede adicionar além do limite. Gate via `CoachProfile.maxAthletes`.
- **Personal → aluno:** o personal define planos de serviço (Básico/Premium/Avulso); a plataforma gerencia o cartão recorrente; IronForge cobra take-rate (~10%) sobre transações intermediadas. Aluno que já paga por fora = "cliente offline", sem taxa.
- **Camada de abstração de pagamento** desde o início (Stripe primário com **Pix / Pix Automático** — GA jun/2026 — + cartão; Pagar.me/Mercado Pago como fallback). Ver [`backend-architecture.md`](../backend-architecture.md) §9.
- **NÃO** fazer no MVP: antecipação/crédito, split complexo multi-conta antes de validar.

## Dados (ref `data-model.md` + novos)
Novas entidades (a especificar com fintech): `Subscription` (SaaS coach), `ServicePlan` (planos do coach), `AthleteSubscription`, `Transaction`/`Invoice` (status, take-rate, PSP ref). Webhooks do PSP atualizam status de forma **idempotente** (idempotency key — [ADR 0006](../adr/0006-offline-sync-contract.md)). PCI fica no provider (tokenização — **nunca** armazenar PAN).

## Telas / fluxo
Rotas: `src/app/(admin)/billing/...` — assinatura do coach (plano atual, uso vs limite, upgrade), planos de serviço (CRUD), cobrança dos alunos (status, pendências, retry), e o checkout para o aluno (via [[coach-public-page]] ou convite). Estados: trial/ativo/past_due/canceled; paywall; falha de pagamento com retry.

## Acessibilidade & segurança
Formulários de pagamento acessíveis e via elementos do PSP (PCI no provider). Sem dados de cartão no nosso bundle/log. **LGPD:** consentimento, base legal, export/exclusão; dados financeiros na região SP. Autorização estrita por tenant.

## Critérios de aceite
- [ ] Gate de plano SaaS reflete `maxAthletes`; paywall no dia 12 sem bloquear existentes.
- [ ] Coach cria planos de serviço e vê status de cobrança dos alunos.
- [ ] Webhooks idempotentes atualizam status (sem dupla cobrança).
- [ ] Nenhum dado de cartão toca nosso backend/bundle.
- [ ] Teste MSW: upgrade, paywall, webhook idempotente, falha de pagamento.

## Fora de escopo
Implementação real do PSP/contratos; antecipação de recebíveis; regras regulatórias detalhadas (acionar `microcredito-fintech-br-specialist` na fase).

## Perguntas abertas (handoffs)
- Pricing exato (faixas + take-rate) → `fitness-market-product-owner`.
- PSP definitivo e timing do Pix Automático (GA jun/2026) → `microcredito-fintech-br-specialist` + `backend-architect`.

## Plano (arquivos / tarefas)
- [ ] `src/entities/billing/{schema}` (Subscription, ServicePlan, Transaction)
- [ ] `src/features/billing/{hooks,components,screen}`
- [ ] `src/app/(admin)/billing/page.tsx`
- [ ] `src/test/billing.test.tsx` (MSW: inclui webhook idempotente)
