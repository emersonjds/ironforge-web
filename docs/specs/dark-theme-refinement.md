# Spec: Refino do Dark Mode (tokens forest legíveis + elevação)

> **Status:** draft · **Agente dono:** ux (`pixel`) + web · **Prioridade:** P1 · **Lado:** web
> **Branch:** `feat/dark-theme-refinement` · **Specs relacionadas:** [[workout-builder]]

## Problema / JTBD
O **personal**, ao usar o painel em **dark mode**, enxerga uma interface "lavada" e plana (ver tela de Treinos): cards e search bar quase invisíveis, verde da marca sumindo no fundo, botão secundário ("Editar") parecendo desabilitado, hierarquia fraca. Job-to-be-done: **operar o painel no escuro com a mesma clareza, contraste e identidade forest do light mode** — ler cards, distinguir ações primárias/secundárias e confiar no que está clicável.

A causa é **sistêmica nos tokens**, não da página de Treinos:
- O primary forest é escuríssimo (`brand-500 #1B4332`, `brand-400 #2D6A4F`) e, sobre fundo quase preto (`gray-900 #11150f`), fica muddy/baixo contraste — afeta botões, chips e textos de acento em todo o app.
- Superfícies dark usam `bg-white/[0.03]` + `border-gray-800` (#1e241f) — diferença mínima do fundo, então cards e inputs "flutuam" sem separação.

## Decisão
Corrigir o **tema dark no nível dos tokens + componentes shared**, com a tela de **Treinos como validação**. Direção aprovada no brainstorm: **Forest refinado/minimalista** (accent ~`#74C69D`), fiel ao "Forest Minimalist".

**O que faremos:**
1. **Accent forest legível para dark** — adicionar um degrau forest mais claro (que já existe na escala forest do app mobile) como **token de acento de dark mode**, usado em texto de chips, links, ícones de acento e focus ring. Verde passa a "saltar".
2. **Primário legível no escuro** — em dark, o preenchimento do botão primário usa um forest médio-vivo (não o `#1B4332` muddy), mantendo texto branco e contraste AA.
3. **Ladder de superfície real** — dark: fundo de tela `gray-900` → card/input `gray-800` → borda `gray-700` (visível) → hover sutil. Cards e search bar voltam a ter corpo e separação.
4. **Estados/hierarquia** — secundário ("Editar") legível e distinto do primário; título/subtítulo com contraste maior.
5. **Atualizar `design-system.md`** (seção Dark mode) para refletir os novos tokens/regras.

**O que decidimos NÃO fazer (e por quê):**
- **Não** renumerar a escala `brand-*` (quebraria o mapeamento TailAdmin→forest de todos os componentes). Em vez disso, **adicionamos tokens semânticos** novos.
- **Não** mexer no **light mode** (não há problema lá; regressão zero é critério de aceite).
- **Não** introduzir sombras como linguagem de elevação no dark (o DS é "profundidade por contorno"); elevação vem de superfície + borda.
- **Não** limitar a correção à página de Treinos (anti-padrão: overrides locais brigando com tokens).

## Dados (ref `data-model.md`)
Nenhum. Mudança puramente de apresentação (tokens CSS + classes Tailwind). Sem schema Zod, sem endpoint, sem entidade tocada.

## Telas / fluxo (ref `design-system.md` + `frontend-architecture.md`)
Sem novas telas/rotas/estados. Refino visual aplicado a **tokens** e **componentes shared**, herdado por todas as telas. Componentes TailAdmin/shared afetados:

- **Tokens** — `src/app/globals.css` (`@theme`): novos tokens de acento dark + ajuste do anel de foco; ladder de superfície documentado.
- **Card / superfícies** — padrão dark `bg-white/[0.03]`+`border-gray-800` → `bg-gray-800`+`border-gray-700` (aplicado onde cards/wells/inputs são compostos: `plans-screen.tsx` e equivalentes; idealmente um `shared/ui` de Card).
- **Button** (`src/components/ui/button/Button.tsx`) — variante primária ganha tratamento dark legível; variante outline/secundária deixa de parecer desabilitada no escuro.
- **Badge/Chip** (`src/components/ui/badge/Badge.tsx`) — acento dark usa o novo token (em vez de `dark:text-brand-400`).
- **Input/Search** (`src/layout/AppHeader.tsx`) — search bar com superfície e borda visíveis em dark.
- **Header/Sidebar** (`AppHeader.tsx`, `AppSidebar.tsx`) — conferir bordas/superfícies no novo ladder.

**Tokens — valores validados pelo `pixel` com contraste AA medido** (ratios calculados; ✓ = passa):

```
/* dark-mode forest accents — degraus claros da escala forest do app mobile */
--color-brand-accent:       #74c69d;  /* texto/ícone/link/chip de acento sobre card escuro — 7.76:1 ✓ */
--color-brand-accent-hover: #95d5b2;  /* hover do acento (texto/link) */

/* PRIMARY em dark = INVERTIDO (fill claro + texto forest escuro) — ver nota abaixo */
--color-brand-on-dark:        #52b788;  /* fill do botão primário em dark */
--color-brand-on-dark-hover:  #74c69d;  /* hover do fill */
--color-brand-on-dark-text:   #0e2b1f;  /* texto/ícone sobre o fill (brand-700) — 6.14:1 ✓ */

/* superfície/foco em dark */
--color-border-dark:    #5c6a5d;  /* borda forest-tinted visível — 3.23:1 vs gray-900 ✓ */
--color-placeholder-dark: #98a2b3;  /* placeholder de input em dark (gray-400) — 6.14:1 ✓ */
--shadow-focus-ring-dark: 0 0 0 3px rgba(116,198,157,0.50);  /* glow claro do accent */
--shadow-modal-dark: 0 8px 32px rgba(0,0,0,0.70);  /* sombra de modal legível em dark */
```

> **Nota — primário invertido em dark (decisão do review):** branco sobre qualquer forest médio-vivo **falha AA** (branco/#40916c = 3.83:1; branco/#52b788 = 2.47:1). Solução adotada: em dark o botão primário usa **fill claro + texto forest escuro** (`bg-brand-on-dark` `#52b788` + `text-brand-on-dark-text` `#0e2b1f` = 6.14:1; hover clareia para `#74c69d` + texto `brand-500` = 5.43:1). Isso muda a semântica do `Button` em dark: `text-white` → `dark:text-[brand-on-dark-text]`. Light mode permanece `bg-brand-500 text-white`.

**Ladder de superfície (dark) — separação vem da BORDA, não da diferença de fundo:**

| Camada | Token | Hex | Contraste |
|---|---|---|---|
| Fundo de tela | `gray-900` | `#11150f` | — |
| Card / input / well | `gray-800` | `#1e241f` | 1.17:1 vs fundo → **invisível sozinho; depende da borda** |
| Borda | `--color-border-dark` | `#5c6a5d` | 3.23:1 vs fundo ✓ (gray-700 reprovou: 1.41:1) |
| Hover de superfície clicável | `white/[0.04]` | — | + cursor + foco |

## Acessibilidade & segurança
- **Contraste WCAG 2.2 AA** (requisito de merge): texto ≥ 4.5:1; texto grande/ícone/UI ≥ 3:1 — verificado em **light e dark** para: texto sobre card, acento sobre card, texto branco sobre primary dark, chip, placeholder da search, borda de foco.
- **Foco visível** — anel verde legível no escuro (revisar `--shadow-focus-ring` para dark).
- **Estado != só cor** — primário/secundário/desabilitado distinguíveis por forma+contraste, não só matiz.
- **Segurança/tenant:** N/A (sem dados, sem autorização tocada).

## Critérios de aceite
- [ ] Em dark, cards e search bar têm superfície + **borda visível** (`border-dark` ≥3:1 vs fundo) — separação clara.
- [ ] Acento (chips/links/ícones `#74c69d`) e botão primário (fill claro + texto forest escuro) **legíveis** em dark, com **contraste AA medido** (texto ≥4.5:1; UI/grande ≥3:1).
- [ ] **Anel de foco dark** visível (glow claro do accent), não o verde-escuro atual.
- [ ] **Placeholder** da search em dark passa AA (`#98a2b3`).
- [ ] "Editar" (secundário) legível e **distinto** tanto do primário quanto do estado **disabled** (disabled tem token próprio, visualmente diferente).
- [ ] **Sombra de modal** legível em dark.
- [ ] **Sidebar — item ativo** correto em dark (não tint claro de light).
- [ ] **Semânticas** error/warning conferidas sobre `gray-800` em dark (ajustar se reprovarem AA).
- [ ] Mudanças vivem em **tokens + componentes shared**; Treinos melhora **por herança**, sem override local.
- [ ] **Light mode inalterado** (sem regressão visual).
- [ ] Pelo menos +1 outra tela (ex.: Dashboard ou Alunos) confirmada melhorando junto, em dark.
- [ ] `design-system.md` (Dark mode) atualizado com os novos tokens/regras.
- [ ] `typecheck` + `lint` + `test` verdes; revisão `bug` aprovada; verificação visual via `/run` em dark.

## Fora de escopo
- Redesenho de layout/IA da página de Treinos (só tema/contraste).
- Mudanças no light mode.
- Novos componentes de produto, dados, rotas ou conteúdo.
- Migração ampla de `src/components` → `shared/ui` (só o necessário para Card/Button/Badge/Input desta fatia).
- **Known-gaps (polish, não bloqueiam):** `::-webkit-scrollbar` em dark e `::selection` forest — anotados pelo review; ficam para fatia futura se incomodarem.

## Perguntas abertas
- ~~Os hex propostos passam AA?~~ **Resolvido pelo `pixel`** (review 2026-06-22): valores corrigidos acima — primário invertido em dark, borda `#5c6a5d`, placeholder `gray-400`, foco glow claro. Restam medições finais de error/warning sobre `gray-800` durante a implementação.
- ~~Existe um `shared/ui/card` canônico ou cada tela compõe card à mão?~~ **Resolvido (2026-06-22):** cada tela compunha à mão → o refino não herdou e as demais telas destoaram. **Decisão:** extrair `shared/ui/card` + utilities `.btn-primary`/`.btn-outline` (ver Slice 2).
- Borda `#5c6a5d` (forest-tinted, novo token) vs `gray-500 #667085` (existente, levemente azulado): preferir o forest para não destoar do cinza esverdeado da escala. Confirmar visualmente no `/run`.

## Slice 2 — Propagação (Card shared/ui + utilities + sweep)
> **Disparo:** após o Slice 1, Treinos (`plans-screen`) ficou refinado, mas **Dashboard, Alunos, Vídeos, Cobrança e Página pública destoaram** — verde não orna, superfícies lavadas. **Causa raiz:** `Button.tsx`/`Badge.tsx` foram corrigidos no Slice 1, mas as telas **não os usam** — compõem `<button className="bg-brand-500 text-white">`, cards e chips na mão, com o padrão dark **antigo** (`dark:bg-white/[0.03]` + `dark:border-gray-800`).

**Decisão (brainstorm 2026-06-22):** extrair primitivas compartilhadas e migrar as telas (em vez de propagar classe a classe), matando a divergência na origem.

1. **`src/shared/ui/card/Card.tsx`** (+ `index.ts`) — primitiva de superfície polimórfica (`as="div"|"section"|"article"`), variante `alert` (erro). Base: `rounded-2xl border border-gray-200 bg-white dark:border-stroke-dark dark:bg-gray-800`. Substitui ~12 superfícies hand-rolled com `dark:bg-white/[0.03]`.
2. **`src/app/globals.css` — utilities `.btn-primary` e `.btn-outline`** — encapsulam light+dark (primário invertido em dark via `brand-on-dark`). Aplicam em `<button>` **e** `<Link>` (as telas misturam ambos, com paddings variados). Convivem com o componente `Button` (mesmos tokens).
3. **Sweep de token (chips/acentos data-driven):** `dark:text-brand-400`/`brand-500` → `dark:text-brand-accent` nos `STATUS_CLS` de `billing-screen.tsx` e `video-library.tsx`, no botão outline "Cobrar via PIX" e nos links de acento (`UpgradeCta`).

**Telas migradas (todas em dark, sem regressão no light):** `dashboard/ui/coach-dashboard.tsx`, `students/ui/students-screen.tsx`, `videos/ui/video-library.tsx`, `billing/ui/billing-screen.tsx`, `coach-page/ui/coach-page-editor.tsx` — incluindo cards de erro/empty.

**Critérios de aceite (Slice 2):**
- [ ] As 5 telas em dark com superfície + **borda visível** e verde que orna (paridade visual com Treinos). _(falta confirmação visual `/run`)_
- [x] Toda superfície hand-rolled `dark:bg-white/[0.03]`/`dark:border-gray-800` dessas telas + sub-componentes migrada para `<Card>` (sem override local remanescente).
- [x] Todo primário/outline cru migrado para `.btn-primary`/`.btn-outline`; nenhum `bg-brand-500 text-white` sem tratamento dark sobrando.
- [x] Chips/acentos com `dark:text-brand-accent` (nenhum `dark:text-brand-400`/`brand-300` de acento forest restante, inclusive em `students-table`, `students-filters`, `student-drawer`, `pix-charge-modal`, `bulk-assign-modal`).
- [x] Token canônico de borda dark = `--color-stroke-dark` (classe `dark:border-stroke-dark`) consistente entre Card, Button e globals.
- [x] Foco visível nas utilities (`focus-visible:ring` accent em dark); `btn-outline` com estado disabled próprio.
- [x] Favicon trocado: `src/app/icon.svg` (marca IronForge) substitui `src/app/favicon.ico`.
- [x] `typecheck`+`lint`+`test` verdes (69/69); revisão `bug` (achados aplicados).
- [ ] Verificação visual `/run` em dark nas 5 telas.

## Plano (arquivos / tarefas)
- [ ] `src/app/globals.css` — tokens `--color-brand-accent*`, `--color-brand-on-dark*`, `--color-border-dark`, `--color-placeholder-dark`, `--shadow-focus-ring-dark`, `--shadow-modal-dark`.
- [ ] `src/components/ui/button/Button.tsx` — primário **invertido em dark** (fill claro + texto forest escuro); secundário e disabled distintos (+ teste/visual).
- [ ] `src/components/ui/badge/Badge.tsx` — acento dark via `brand-accent`.
- [ ] Superfícies dark (Card/well/input) — `bg-gray-800` + `border-dark` onde aplicável (`plans-screen.tsx`, search do `AppHeader`).
- [ ] `src/layout/AppHeader.tsx` — search com superfície/borda/placeholder visíveis em dark.
- [ ] `src/components/ui/modal/index.tsx` — `shadow-modal-dark` em dark.
- [ ] `src/layout/AppSidebar.tsx` + `globals.css` — item ativo correto em dark.
- [ ] Conferir semânticas `error`/`warning` sobre `gray-800` (ajuste se reprovar AA).
- [ ] `docs/design-system.md` — atualizar seção "Dark mode".
- [ ] Verificação visual em dark (Treinos + 1 tela) e checagem de contraste AA.
