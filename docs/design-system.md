# IronForge Web — Design System (Forest Minimalist sobre TailAdmin)

> **Fonte:** o app mobile `ironforge` (`DESIGN.md` + `tailwind.config.js`). Esta é a adaptação da paleta **Forest Minimalist** para a base **TailAdmin** (Tailwind v4, tokens via `@theme` em `src/app/globals.css`). A marca é **a mesma do app**; o que muda é o *engine* (TailAdmin/Tailwind v4 CSS-vars em vez de NativeWind).

## Princípios herdados do app
- **Marca:** profissional, funcional, disciplinada. Minimalismo moderno, tipografia de qualidade, espaço em branco intencional.
- **Profundidade por contorno, não sombra.** Cards = fundo branco + borda 1px; "wells" = cinza claro. Sombra só em flutuantes (modais).
- **Verde-floresta como identidade.** `#1B4332` (primary) para ações e marca; `#2D6A4F` para sucesso/ênfase; `#D8F3DC` para tints (chips/seleção).
- **Inter exclusivamente.** Sistemático e utilitário. (Trocado de Outfit → Inter em `layout.tsx`.)

## Mapeamento da paleta na base TailAdmin

O TailAdmin usa a escala `--color-brand-*` (era azul) como acento primário. Foi **remapeada para a escala `forest`** do app — então todos os componentes TailAdmin (`bg-brand-500`, `text-brand-500`, `menu-item-active`, focus ring, etc.) já saem na cor da marca, sem refatorar componente por componente.

| Token TailAdmin | Antes (azul) | Agora (forest) | Papel no app |
|---|---|---|---|
| `brand-25` | `#f2f7ff` | `#f3f9f5` | tint mais leve |
| `brand-50` | `#ecf3ff` | `#ebf5ef` | fundo de seleção sutil (`menu-item-active`) |
| `brand-100` | `#dde9ff` | `#d8f3dc` | **tint de destaque** (chips, seleção) |
| `brand-200` | `#c2d6ff` | `#b7e4c7` | — |
| `brand-300` | `#9cb9ff` | `#86af99` | **acento em dark mode** (texto/ícone sobre escuro) |
| `brand-400` | `#7592ff` | `#2d6a4f` | acento sobre claro (contraste AA), sucesso |
| **`brand-500`** | `#465fff` | **`#1b4332`** | **PRIMARY** — botões sólidos, links, marca |
| `brand-600` | `#3641f5` | `#143728` | hover/pressed |
| `brand-700` | `#2a31d8` | `#0e2b1f` | pressed profundo |
| `brand-800`..`950` | azuis | `#08231a`..`#01160e` | extremos escuros |

Outras mudanças em `globals.css`:
- `--font-inter: Inter, sans-serif;` (era `--font-outfit: Outfit`), `body` usa `font-inter`.
- `--shadow-focus-ring` → `rgba(27, 67, 50, 0.12)` (anel de foco verde, era azul).

**Semânticos mantidos do TailAdmin** (`success`/`error`/`warning`/`blue-light`/`orange`): são cores de status convencionais e ficam como estão — no app o sucesso também é verde, então não há conflito de marca. Se quiser purismo total, `success` pode ser alinhado a `#2D6A4F`.

## Dark mode

TailAdmin suporta `.dark` (classe). O primary forest é **escuríssimo** (`#1B4332`), então sem tokens extras ele fica muddy sobre `gray-900`. A solução é um conjunto de **tokens semânticos dark** definidos em `globals.css` e aplicados via utilitários Tailwind.

### Tokens dark (em `@theme` do `globals.css`)

| Token CSS | Hex | Utilitário Tailwind | Contraste | Uso |
|---|---|---|---|---|
| `--color-brand-accent` | `#74c69d` | `text-brand-accent` / `border-brand-accent` | 7.76:1 vs gray-900 ✓ | Texto de chip, link, ícone de acento, sidebar ativa |
| `--color-brand-accent-hover` | `#95d5b2` | `text-brand-accent-hover` | — | Hover de link/texto de acento |
| `--color-brand-on-dark` | `#52b788` | `bg-brand-on-dark` | — | Fill do botão PRIMARY em dark |
| `--color-brand-on-dark-hover` | `#74c69d` | `bg-brand-on-dark-hover` | — | Hover do fill em dark |
| `--color-brand-on-dark-text` | `#0e2b1f` | `text-brand-on-dark-text` | 6.14:1 ✓ | Texto sobre o fill claro (PRIMARY dark) |
| `--color-stroke-dark` | `#5c6a5d` | `border-stroke-dark` | 3.23:1 vs gray-900 ✓ | Borda de card / input / separadores em dark |
| `--color-placeholder-dark` | `#98a2b3` | `placeholder:text-placeholder-dark` | 6.14:1 ✓ | Placeholder de inputs em dark |
| `--shadow-focus-ring-dark` | glow accent 3px | `shadow-focus-ring-dark` | — | Anel de foco em dark |
| `--shadow-modal-dark` | 0 8px 32px black/70% | `shadow-modal-dark` | — | Sombra de modal em dark |

### Ladder de superfície (dark)

A separação vem da **borda**, não da diferença de fundo (gray-800 vs gray-900 é quase invisível):

| Camada | Token / classe | Hex | Borda |
|---|---|---|---|
| Fundo de tela | `dark:bg-gray-900` | `#11150f` | — |
| Card / input / well | `dark:bg-gray-800` | `#1e241f` | `dark:border-stroke-dark` (`#5c6a5d`, 3.23:1 ✓) |
| Hover de clicável | `dark:hover:bg-white/[0.04]` | — | — |

### Regras de uso em dark

- **PRIMARY invertido:** botão primário usa fill claro (`bg-brand-on-dark` `#52b788`) + texto forest escuro (`text-brand-on-dark-text` `#0e2b1f`). Nunca `text-white` sobre verde médio (reprova AA).
- **Acento:** chips, links, ícones de destaque → `dark:text-brand-accent`.
- **Sidebar ativa:** usa `menu-item-active` (utility em `globals.css`) → `dark:bg-brand-500/[0.12] dark:text-brand-accent`.
- **Borda:** substituir `dark:border-gray-800` por `dark:border-stroke-dark` em cards e inputs.
- **Disabled:** opacity-50 via JS sobre o estado enabled — visualmente distinto em ambos os temas.
- **Semânticas (error/warning):** `dark:text-error-400` (não `error-500` — reprova AA sobre gray-800); warning-orange-400 passa (6.55:1).

## Tipografia (escala TailAdmin, fonte Inter)
TailAdmin define `--text-title-*` e `--text-theme-*`. Mantidos; a fonte agora é Inter (igual ao app). Equivalência aproximada com a escala do app:

| App (`DESIGN.md`) | TailAdmin | Uso |
|---|---|---|
| display-lg / headline-lg | `text-title-lg` / `text-title-md` | títulos de página |
| headline-md | `text-title-sm` / `text-theme-xl` | títulos de seção |
| body-md / body-sm | base / `text-theme-sm` | corpo |
| label-md / label-sm | `text-theme-sm`/`xs` (medium) | rótulos, headers de card |
| metric (números) | `text-title-*` + `font-mono` p/ dados tabulares | carga/reps/KPIs |

## Forma, espaço, elevação (do app)
- **Raio:** 4px (inputs/botões — estética "ferramenta") · 8px (cards/containers). TailAdmin usa `rounded-lg`/`xl`; manter o lado menor para inputs.
- **Grid 8px**, ritmo no múltiplo de 4px; padding interno padrão 12–16px.
- **Bordas:** 1px `#E5E7EB` (`gray-200`) em cards/inputs; estado ativo = borda 2px na cor primária ou shift sutil de fundo. Sombra só em modais (difusa, baixa opacidade).
- **Chips:** fundo `brand-100` (`#D8F3DC`) + texto `brand-500` (`#1B4332`).

## Como aplicar (regra prática)
1. Use os utilitários do TailAdmin/Tailwind normalmente — `brand-*` já é forest.
2. **Nunca** hardcode hex em componente; use os tokens (`brand-*`, `gray-*`, `success-*`...).
3. Para superfícies: fundo de tela `gray-50`, cards `white` + `border-gray-200`, "wells" `gray-100`.
4. Ações primárias: `bg-brand-500 text-white` (hover `bg-brand-600`); secundárias: `border-gray-200 text-brand-500`.
5. Acessibilidade: contraste AA em light **e** dark; foco visível (anel verde); ver [`frontend-architecture.md`](./frontend-architecture.md) e o agente `web-platform-specialist`.
