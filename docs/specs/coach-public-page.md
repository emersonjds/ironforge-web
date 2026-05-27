# Spec: Página pública "Quem sou eu" (`/p/<slug>`)

> **Status:** draft · **Agente dono:** web-platform-specialist (+ fitness-pwa-ux-specialist no layout) · **Prioridade:** P1 · **Lado:** web
> **Branch:** `feat/coach-public-page` · **Specs relacionadas:** [[students-management]] [[billing]]

## Problema / JTBD
O aluno paga por um **humano**, não por um app. Uma página profissional do personal (foto, CREF, especialidade, bio, resultados, planos de trabalho) **reduz churn** e vira porta de entrada/conversão. O personal quer editá-la sozinho.

## Decisão
- **Página pública SSR** em `/p/<slug>` (boa para SEO e compartilhamento), renderizada como **Server Component**: hero (foto, nome, CREF, especialidades), bio, experiência, resultados/depoimentos, planos de trabalho (CTA → convite/checkout), e prova social.
- **Editor por blocos** (rich text simples) no painel, com preview.
- No app do aluno aparece em Perfil → "Treinando com [Nome]" + vínculo emocional ("treina com X há 3 meses, 24 sessões juntos").
- **NÃO** fazer: page builder complexo; domínio próprio no MVP.

## Dados (ref `data-model.md`)
`CoachProfile` (`slug`, `bio`, `cref`, `specialties`) + blocos de conteúdo (novo campo/entidade leve `coachPage` — proposta: JSON de blocos validado por Zod). `GET /p/:slug` público (sem auth, sem dados de outro tenant); edição autenticada (`PUT /coach/page`).

## Telas / fluxo
Rotas: pública `src/app/(full-width-pages)/p/[slug]/page.tsx` (SSR, fora do admin); editor `src/app/(admin)/public-page/page.tsx`. Estados: público — loading/erro/404 (slug inexistente); editor — autosave, preview, publicar/despublicar.

## Acessibilidade & segurança
HTML semântico (landmarks, headings em ordem), imagens com `alt`, contraste AA, foco visível. Conteúdo do editor **sanitizado** (sem XSS via rich text). Página pública expõe só dados que o coach marcou como públicos; nada de PII de alunos. Metadados Open Graph para compartilhamento.

## Critérios de aceite
- [ ] `/p/<slug>` renderiza via SSR com SEO/OG e trata 404.
- [ ] Editor por blocos com preview e publish/unpublish.
- [ ] Conteúdo rich text sanitizado (sem XSS).
- [ ] CTA de plano leva a convite/checkout ([[billing]]).
- [ ] Teste MSW + render: página pública (ok/404) e editor (salvar).

## Fora de escopo
Domínio customizado; analytics avançado; multi-idioma.

## Perguntas abertas
- Modelo exato dos blocos de conteúdo (schema) → handoff `web-platform-specialist` + `fitness-pwa-ux-specialist`.

## Plano (arquivos / tarefas)
- [ ] `src/entities/coach/{schema}` (+ blocos de página)
- [ ] `src/features/coach-public-page/{editor,public-view}`
- [ ] `src/app/(full-width-pages)/p/[slug]/page.tsx` (SSR) + editor no admin
- [ ] `src/test/coach-public-page.test.tsx`
