# IronForge Web — Visão (o painel do personal)

> Recorte web da visão da plataforma. Fonte canônica: `ironforge/docs/05-platform-vision.md`. Aqui foca no **lado do personal (web)**.

## A tese
**Um único produto, organizado, rápido e escalável, que substitui MFit + Fitfolio.** Hoje o personal usa um app pra montar treino, outra ferramenta pra cobrar, WhatsApp pra mandar vídeo, e planilha pra acompanhar. O IronForge unifica isso. O **`ironforge-web` é o lugar onde o personal faz tudo**: monta treino, copia em massa, periodiza, sobe vídeo, cobra recorrente e acompanha alunos. O aluno consome o resultado no app mobile.

## Os dois clientes (e por que a web importa)
| | **Personal (comprador / power-user)** | **Aluno (consumidor diário)** |
|---|---|---|
| Superfície | **Painel web (`ironforge-web`, TailAdmin)** | App mobile (Expo/RN) |
| JTBD | "Escalar para N alunos sem minha hora administrativa crescer junto" | "Saber o que fazer hoje, fazer certo, registrar rápido, sentir progresso" |
| Paga | Assinatura SaaS do IronForge (por nº de alunos) | Assinatura ao personal (gerida na plataforma) |
| Sucesso | Nº de alunos gerenciados (north-star), adesão, pagamentos em dia | Logou 1ª sessão logo após receber a ficha; sessões/semana |

> **O trabalho cognitivo pesado mora aqui, no painel do personal.** O app do aluno só mostra o resultado. Por isso a web é densa em dados e otimizada para produtividade (tabelas, builders, ações em massa), enquanto o app é minimalista.

## Princípios de produto (aplicados à web)
1. **Simplicidade é feature** — mas no painel "simples" = *eficiente para o power-user*: ações em massa, atalhos, edição multi-coluna. Uma decisão clara por tela.
2. **Velocidade é feature** — UI optimistic, paginação por cursor, dynamic import de libs pesadas, sem telas que travam esperando a rede.
3. **Escala global** — arquitetura multi-tenant segura ([`backend-architecture.md`](./backend-architecture.md)).
4. **O dado é do aluno** — histórico de carga/progresso pertence ao aluno (portável entre coaches).
5. **Rigor metodológico** — sem pseudociência; representatividade sim, desinformação não.
6. **Preço competitivo** — igual/abaixo do mercado.

## O que a web entrega (mapa de features → specs)
| Feature | Prioridade | Spec |
|---|---|---|
| Dashboard de alunos | P0 | [`coach-dashboard`](./specs/coach-dashboard.md) |
| Gestão de alunos + convite por deep link | P0 | [`students-management`](./specs/students-management.md) |
| Editor de treino (template builder) | P0 | [`workout-builder`](./specs/workout-builder.md) |
| **Cópia em massa** ("enviar para turma") | P0 | [`bulk-assign`](./specs/bulk-assign.md) |
| Biblioteca de vídeo (upload + entrega segmentada) | P1 | [`video-library`](./specs/video-library.md) |
| Página pública "Quem sou eu" (`/p/<slug>`) | P1 | [`coach-public-page`](./specs/coach-public-page.md) |
| Pagamento recorrente (SaaS + personal↔aluno) | P1 | [`billing`](./specs/billing.md) |

## Anti-escopo (web)
- WODs/AMRAP/EMOM, nutrição/macros nativos, gamificação cringe, comparação social.
- Catálogo segmentado por gênero do exercício (é por **executante do vídeo**).
- Periodização 100% automática por IA no MVP (o personal decide; o sistema dá visibilidade/cálculo).
