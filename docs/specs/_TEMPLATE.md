# Spec: <Nome da Feature>

> **Status:** draft · **Agente dono:** <web-platform|backend|cloud|ux|coach|po> · **Prioridade:** P0|P1|P2 · **Lado:** web
> **Branch:** `feat/<escopo>` · **Specs relacionadas:** [[...]]

## Problema / JTBD
Quem precisa, de quê, por quê. (Na web o usuário é o **personal**.) Qual job-to-be-done resolve.

## Decisão
O que vamos fazer — e o que decidimos **NÃO** fazer (e por quê). Cite alternativas descartadas.

## Dados (ref `data-model.md`)
Entidades/campos Zod tocados. Schemas novos? Mudança em existente? Regra de invalidação/soft-delete? Endpoints (contrato OpenAPI) consumidos.

## Telas / fluxo (ref `design-system.md` + `frontend-architecture.md`)
Telas, navegação, estados (loading / erro / empty / offline). Componentes TailAdmin reaproveitados. Wireframe em texto se ajudar.

## Acessibilidade & segurança
Teclado, foco, leitor de tela, contraste. Dados sensíveis? Autorização (tenant) onde é checada?

## Critérios de aceite
- [ ] ...

## Fora de escopo
O que explicitamente **não** entra nesta fatia.

## Perguntas abertas
Decisões que dependem de humano ou de outro agente (handoffs).

## Plano (arquivos / tarefas)
- [ ] `src/entities/<dom>/schema.ts` — ...
- [ ] `src/entities/<dom>/lib/...` (+ teste)
- [ ] `src/features/<feature>/...` (hooks, components, screen)
- [ ] `src/app/.../page.tsx` (wiring de rota)
- [ ] `src/test/...` (integração MSW)
