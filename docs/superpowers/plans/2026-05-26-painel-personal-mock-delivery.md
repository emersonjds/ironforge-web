# Painel do personal — limpeza, mock MSW e telas completas (Implementation Plan)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar o painel do personal usável sem backend — remover os demos do TailAdmin, ligar o MSW em dev, e completar as 6 telas principais com dados mockados via MSW — além de padronizar os specs no formato Superpowers.

**Architecture:** FSD-lite (`app → features → entities → shared`). Estado de servidor via TanStack Query consumindo funções tipadas (`shared/lib/api/*`) que validam com Zod na borda; o mock (MSW) **é o contrato** da futura API. Telas apresentacionais; lógica pura em `entities/*/lib`. Tailwind v4 + tokens `brand-*` (forest) permanecem.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind v4 (TailAdmin), TanStack Query v5, Zod v4, MSW v2, React Hook Form, Vitest + Testing Library.

> **Spec:** [`docs/superpowers/specs/2026-05-26-painel-personal-mock-delivery-design.md`](../specs/2026-05-26-painel-personal-mock-delivery-design.md)
>
> **Commits & branch (CLAUDE.md manda):** trabalhar em branch `feat/painel-mock-delivery`. **NÃO commitar nem fazer push até o usuário pedir.** Cada task termina em verificação (rodar testes/typecheck). O commit/push final é a Task 15, gated na autorização do usuário. Isso sobrepõe o "frequent commits" da skill (prioridade da instrução do usuário).
>
> **Orquestração de agentes (do spec):** Fase 1–2 (Tasks 1–6) são mecânicas → `general-purpose`. Tasks 7/9/11 (contratos/handlers) → `backend-architect` com revisão de seeds por `bodybuilding-coach`. Tasks 8/10/12/13 (telas) → `web-platform-specialist`, UX revisada por `mobile-ui-ux-designer`. `fitness-market-product-owner` valida aceite ao fim de cada fase.

---

## File Structure

**Criar:**
- `.env.development` — flag `NEXT_PUBLIC_API_MOCK=enabled` (liga o MSW só em dev).
- `src/app/(admin)/videos/page.tsx` — rota `/videos` (relocada do grupo de demos).
- `src/entities/video/{schema.ts,index.ts}` — replica `VideoSchema` (data-model) + labels.
- `src/entities/coach-profile/{schema.ts,index.ts}` — view de `CoachProfileSchema` para o editor.
- `src/entities/billing/{schema.ts,lib/format.ts,index.ts}` — schemas net-new + `formatBRL`.
- `src/shared/lib/api/{video.ts,billing.ts}` — funções tipadas (`apiGet` + parse Zod).
- `src/shared/lib/msw/{video-handlers.ts,coach-profile-handlers.ts,billing-handlers.ts}`.
- `src/features/videos/api/use-videos.ts`, `src/features/billing/api/use-billing-overview.ts`, `src/features/coach-page/api/{use-coach-profile.ts,use-update-coach-profile.ts}`.
- `src/entities/athlete/api/use-coach-athletes.ts` — hook realocado (cross-feature, FSD-legal).
- Testes: `src/test/features/{video,billing,coach-page}-screen.test.tsx`, `src/test/entities/billing/format.test.ts`.
- `docs/superpowers/specs/2026-05-26-*-design.md` — 7 specs migrados.

**Modificar:**
- `src/shared/lib/msw/handlers.ts` — compor os novos handlers.
- `src/shared/lib/api/coach.ts` — adicionar `getCoachProfile`/`updateCoachProfile`.
- `src/features/videos/ui/video-library.tsx`, `src/features/billing/ui/billing-screen.tsx`, `src/features/coach-page/ui/coach-page-editor.tsx` — trocar dados hardcoded por hooks MSW.
- `src/features/dashboard/ui/coach-dashboard.tsx`, `src/features/students/ui/students-screen.tsx` — usar o hook realocado.
- `src/entities/athlete/index.ts` — exportar `useCoachAthletes`.
- `src/layout/AppSidebar.tsx` — limpar navegação demo.
- `CLAUDE.md`, `docs/spec-driven-development.md`, `docs/README.md` — referências de specs.

**Remover:**
- `src/app/(admin)/(ui-elements)/{alerts,avatars,badge,buttons,images,modals}/` e a pasta-grupo `(ui-elements)/` (após relocar `videos`).
- `src/app/(admin)/(others-pages)/` inteiro (charts/forms/tables/blank/calendar/profile demos).
- `src/features/students/api/use-coach-athletes.ts` (realocado).
- `docs/specs/` (após migração).
- Componentes demo-only órfãos (confirmados por grep).

---

## Fase 1 — Fundação

### Task 1: Branch de trabalho

- [ ] **Step 1: Criar branch a partir de master**

Run: `git checkout -b feat/painel-mock-delivery`
Expected: `Switched to a new branch 'feat/painel-mock-delivery'`

### Task 2: Ligar o MSW em desenvolvimento

**Files:**
- Create: `.env.development`

- [ ] **Step 1: Criar o arquivo de env de dev**

Conteúdo exato de `.env.development`:
```
# Liga o mock MSW no browser apenas em desenvolvimento (next dev).
# build/start de produção não carregam este arquivo → sem mock.
NEXT_PUBLIC_API_MOCK=enabled
```

- [ ] **Step 2: Subir o dev server e verificar os alunos**

Run: `npm run dev` (em background) e abrir `http://localhost:3000/students`.
Expected: a tabela de alunos carrega (Ana Personal, Bruno Aluno, Carla Inácio); **o erro "não foi possível carregar seus alunos" não aparece**. No console do browser: `[MSW] Mocking enabled`.

- [ ] **Step 3: Verificar que typecheck/lint seguem limpos**

Run: `npm run typecheck && npm run lint`
Expected: sem erros.

### Task 3: Remover os demos do TailAdmin e relocar `/videos`

**Files:**
- Move: `src/app/(admin)/(ui-elements)/videos/` → `src/app/(admin)/videos/`
- Delete: `src/app/(admin)/(ui-elements)/`, `src/app/(admin)/(others-pages)/`

- [ ] **Step 1: Relocar a rota de vídeos para fora do grupo de demos**

Run: `git mv "src/app/(admin)/(ui-elements)/videos" "src/app/(admin)/videos"`
(O conteúdo de `page.tsx` não muda — já renderiza `<VideoLibrary />`.)

- [ ] **Step 2: Remover as páginas demo restantes**

Run:
```bash
rm -rf "src/app/(admin)/(ui-elements)"
rm -rf "src/app/(admin)/(others-pages)"
```
Expected: as pastas somem; `(admin)/videos`, `students`, `plans`, `billing`, `me`, `page.tsx`, `layout.tsx` permanecem.

- [ ] **Step 3: Detectar componentes demo-only órfãos**

Run: `npm run build`
Expected: o build aponta imports quebrados de componentes que só os demos usavam. Para cada componente órfão sob `src/components/`, confirmar zero referências e remover:
Run (exemplo de verificação por componente): `grep -rn "from .*components/<Componente>" src/ | grep -v "components/<Componente>/"`
Se o resultado for vazio (nenhum consumidor fora do próprio diretório do componente), remover o diretório do componente. **Não remover** o que `src/app/(admin)/layout.tsx` e `src/layout/` usam (AppHeader, AppSidebar, Backdrop etc.).

- [ ] **Step 4: Build limpo após a limpeza**

Run: `npm run build`
Expected: build conclui sem erros de import.

### Task 4: Limpar a navegação da sidebar

**Files:**
- Modify: `src/layout/AppSidebar.tsx`

- [ ] **Step 1: Remover a seção "Others" (Agenda/Relatórios/Auth demo) e os imports de ícones agora não usados**

Substituir o array `othersItems` e sua renderização. Trocar o bloco que define `othersItems` por (remoção completa do array):
```tsx
// (removido) Agenda/Relatórios/Auth eram navegação de exemplo do TailAdmin.
```
Remover a renderização da segunda seção no JSX (o `<div>` cuja `<h2>` mostra `"Others"` e chama `renderMenuItems(othersItems, "others")`). Manter apenas o bloco `"Menu"` com `renderMenuItems(navItems, "main")`.

- [ ] **Step 2: Ajustar tipos/ícones**

Como não há mais submenus, é aceitável manter a infra de submenu (não causa erro). Remover apenas imports de ícones que ficaram sem uso (`CalenderIcon`, `PieChartIcon`, `PlugInIcon`, `ListIcon`/`TableIcon`/`PageIcon` se não usados pelos itens de `navItems`). Conferir: `navItems` usa `GridIcon`, `UserCircleIcon`, `ListIcon`, `BoxCubeIcon`, `TableIcon`, `PageIcon` — manter esses.

- [ ] **Step 3: Verificar**

Run: `npm run typecheck && npm run lint`
Expected: sem erros (sem variáveis/imports não usados). A sidebar mostra só: Dashboard, Alunos, Treinos, Vídeos, Cobrança, Página pública.

### Task 5: Checkpoint de verificação da fundação

- [ ] **Step 1: Suíte completa verde**

Run: `npm run typecheck && npm run lint && npm run test`
Expected: typecheck/lint sem erros; testes existentes (`coach-athletes.contract`, `filter`, `students-screen`) verdes.

---

## Fase 2 — Padronização de specs

### Task 6: Migrar os 7 specs para o formato Superpowers e atualizar referências

**Files:**
- Move/Create: `docs/superpowers/specs/2026-05-26-<topic>-design.md` (×7)
- Delete: `docs/specs/`
- Modify: `CLAUDE.md`, `docs/spec-driven-development.md`, `docs/README.md`

- [ ] **Step 1: Mover cada spec preservando o conteúdo**

Run:
```bash
git mv docs/specs/coach-dashboard.md    "docs/superpowers/specs/2026-05-26-coach-dashboard-design.md"
git mv docs/specs/students-management.md "docs/superpowers/specs/2026-05-26-students-management-design.md"
git mv docs/specs/workout-builder.md    "docs/superpowers/specs/2026-05-26-workout-builder-design.md"
git mv docs/specs/bulk-assign.md        "docs/superpowers/specs/2026-05-26-bulk-assign-design.md"
git mv docs/specs/video-library.md      "docs/superpowers/specs/2026-05-26-video-library-design.md"
git mv docs/specs/coach-public-page.md  "docs/superpowers/specs/2026-05-26-coach-public-page-design.md"
git mv docs/specs/billing.md            "docs/superpowers/specs/2026-05-26-billing-design.md"
rm docs/specs/_TEMPLATE.md
rmdir docs/specs
```

- [ ] **Step 2: Prefixar cada arquivo migrado com o header Superpowers**

No topo de cada um dos 7 arquivos, inserir (preservando o título e o corpo originais logo abaixo):
```markdown
> **Migrado de `docs/specs/`** para o formato Superpowers (padronização — ver [[2026-05-26-painel-personal-mock-delivery-design]]). · **Data:** 2026-05-26 · **Método:** Superpowers.
```

- [ ] **Step 3: Atualizar `CLAUDE.md`**

Trocar (linha ~6):
`especificar (\`docs/specs/<feature>.md\`, copie \`_TEMPLATE.md\`)`
por:
`especificar (\`docs/superpowers/specs/YYYY-MM-DD-<feature>-design.md\`)`

Trocar (linha ~9): `\`specs/*\` (o quê, por feature)` por `\`superpowers/specs/*\` (o quê, por feature)`.

- [ ] **Step 4: Atualizar `docs/spec-driven-development.md`**

Run: `grep -n "docs/specs\|_TEMPLATE" docs/spec-driven-development.md`
Para cada ocorrência, trocar `docs/specs/<x>.md` por `docs/superpowers/specs/YYYY-MM-DD-<x>-design.md` e remover a menção a `_TEMPLATE.md` (o método Superpowers usa o fluxo brainstorming→writing-plans).

- [ ] **Step 5: Atualizar `docs/README.md`**

Atualizar a tabela e a lista de specs (linhas ~15 e ~26–32) para apontar `./superpowers/specs/2026-05-26-<x>-design.md`.

- [ ] **Step 6: Verificar que nada referencia mais `docs/specs/`**

Run: `grep -rn "docs/specs/\|specs/_TEMPLATE" CLAUDE.md docs/ src/ --include=*.md --include=*.ts --include=*.tsx`
Expected: sem ocorrências (exceto, se houver, dentro dos próprios specs migrados apontando para irmãos — ajustar para os novos nomes).

---

## Fase 3 — Contratos de mock + telas

### Task 7: Entity + API + handler de vídeo

**Files:**
- Create: `src/entities/video/schema.ts`, `src/entities/video/index.ts`, `src/shared/lib/api/video.ts`, `src/shared/lib/msw/video-handlers.ts`
- Modify: `src/shared/lib/msw/handlers.ts`

- [ ] **Step 1: Schema (replica `VideoSchema` de data-model.md)**

`src/entities/video/schema.ts`:
```ts
import { z } from "zod";

// Réplica de docs/data-model.md (VideoSchema). performerGender substitui o
// "A/B/todos" hardcoded antigo. Zod é a fonte; tipos via z.infer<>.
export const PerformerGenderSchema = z.enum(["male", "female", "all"]);
export const VideoStatusSchema = z.enum(["pending", "processing", "ready", "error"]);

export const VideoSchema = z.object({
  id: z.string(),
  coachId: z.string(),
  title: z.string(),
  status: VideoStatusSchema,
  durationSeconds: z.number().int().positive().nullable(),
  thumbnailUrl: z.string().url().nullable(),
  hlsUrl: z.string().url().nullable(),
  gifUrl: z.string().url().nullable(),
  performerGender: PerformerGenderSchema.default("all"),
  verifiedBy: z.string().nullable().default(null),
  verifiedAt: z.string().datetime().nullable().default(null),
  createdAt: z.string().datetime(),
});
export type Video = z.infer<typeof VideoSchema>;

export const VideoListSchema = z.object({ items: z.array(VideoSchema) });
export type VideoList = z.infer<typeof VideoListSchema>;

export const PERFORMER_LABEL: Record<z.infer<typeof PerformerGenderSchema>, string> = {
  male: "Masculino",
  female: "Feminino",
  all: "Universal",
};
export const VIDEO_STATUS_LABEL: Record<z.infer<typeof VideoStatusSchema>, string> = {
  pending: "Na fila",
  processing: "Processando",
  ready: "Pronto",
  error: "Erro",
};
```

- [ ] **Step 2: Public API da entity**

`src/entities/video/index.ts`:
```ts
export {
  VideoSchema,
  VideoListSchema,
  PerformerGenderSchema,
  VideoStatusSchema,
  PERFORMER_LABEL,
  VIDEO_STATUS_LABEL,
} from "./schema";
export type { Video, VideoList } from "./schema";
```

- [ ] **Step 3: Função tipada de API**

`src/shared/lib/api/video.ts`:
```ts
import { VideoListSchema, type VideoList } from "@/entities/video";
import { apiGet } from "./client";

// TODO(auth): token virá da sessão do coach quando o backend existir.
const TOKEN = "dev-coach";

/** GET /coach/videos — biblioteca de vídeos do coach (escopada ao tenant). */
export function getVideos(): Promise<VideoList> {
  return apiGet("/coach/videos", VideoListSchema, { token: TOKEN });
}
```

- [ ] **Step 4: Handler MSW (seed de domínio — revisar realismo com bodybuilding-coach)**

`src/shared/lib/msw/video-handlers.ts`:
```ts
import { http, HttpResponse } from "msw";
import { API_BASE } from "@/shared/lib/api/client";
import type { Video } from "@/entities/video";

const unauthorized = (request: Request) => !request.headers.get("Authorization");

export function devVideos(): Video[] {
  const base = { coachId: "coach_1", thumbnailUrl: null, hlsUrl: null, gifUrl: null, verifiedBy: null, verifiedAt: null };
  return [
    { id: "vid_1", title: "Agachamento livre — técnica", status: "ready", durationSeconds: 48, performerGender: "male", createdAt: "2026-05-18T09:00:00.000Z", ...base },
    { id: "vid_2", title: "Levantamento terra — setup", status: "ready", durationSeconds: 72, performerGender: "female", createdAt: "2026-05-17T09:00:00.000Z", ...base },
    { id: "vid_3", title: "Supino reto — pegada", status: "processing", durationSeconds: null, performerGender: "all", createdAt: "2026-05-19T09:00:00.000Z", ...base },
    { id: "vid_4", title: "Remada curvada — dorsal", status: "ready", durationSeconds: 55, performerGender: "male", createdAt: "2026-05-16T09:00:00.000Z", ...base },
    { id: "vid_5", title: "Desenvolvimento militar", status: "error", durationSeconds: null, performerGender: "female", createdAt: "2026-05-15T09:00:00.000Z", ...base },
  ];
}

export const videoHandlers = [
  http.get(`${API_BASE}/coach/videos`, ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    return HttpResponse.json({ items: devVideos() });
  }),
];
```

- [ ] **Step 5: Compor no handlers.ts**

Em `src/shared/lib/msw/handlers.ts`, adicionar o import e o spread:
```ts
import { videoHandlers } from "./video-handlers";
```
e dentro do array `handlers`, após `...planHandlers,` acrescentar `...videoHandlers,`.

- [ ] **Step 6: Verificar typecheck**

Run: `npm run typecheck`
Expected: sem erros.

### Task 8: Tela de Vídeos consumindo MSW (TDD)

**Files:**
- Create: `src/features/videos/api/use-videos.ts`, `src/test/features/video-screen.test.tsx`
- Modify: `src/features/videos/ui/video-library.tsx`

- [ ] **Step 1: Hook TanStack Query**

`src/features/videos/api/use-videos.ts`:
```ts
"use client";

import { useQuery } from "@tanstack/react-query";
import { getVideos } from "@/shared/lib/api/video";

export function useVideos() {
  return useQuery({ queryKey: ["coach", "videos"], queryFn: getVideos });
}
```

- [ ] **Step 2: Teste de integração (falha primeiro)**

`src/test/features/video-screen.test.tsx`:
```tsx
import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";
import { API_BASE } from "@/shared/lib/api/client";
import { VideoLibrary } from "@/features/videos";

const PATH = `${API_BASE}/coach/videos`;

describe("VideoLibrary (integração MSW)", () => {
  it("mostra loading e depois os vídeos", async () => {
    renderWithProviders(<VideoLibrary />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(await screen.findByText("Agachamento livre — técnica")).toBeInTheDocument();
  });

  it("mostra estado vazio quando não há vídeos", async () => {
    server.use(http.get(PATH, () => HttpResponse.json({ items: [] })));
    renderWithProviders(<VideoLibrary />);
    expect(await screen.findByText(/nenhum vídeo ainda/i)).toBeInTheDocument();
  });

  it("mostra erro com retry quando a API falha", async () => {
    server.use(http.get(PATH, () => new HttpResponse(null, { status: 500 })));
    renderWithProviders(<VideoLibrary />);
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /tentar de novo/i })).toBeInTheDocument();
  });
});
```

- [ ] **Step 3: Rodar o teste e ver falhar**

Run: `npm run test -- video-screen`
Expected: FAIL (a tela ainda usa array local; sem `role="status"`/`role="alert"`).

- [ ] **Step 4: Reescrever a tela consumindo o hook**

Substituir todo o conteúdo de `src/features/videos/ui/video-library.tsx`:
```tsx
"use client";

import { useState } from "react";
import { useVideos } from "../api/use-videos";
import { PERFORMER_LABEL, VIDEO_STATUS_LABEL, type Video } from "@/entities/video";

const STATUS_CLS: Record<Video["status"], string> = {
  ready: "bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-400",
  processing: "bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-400",
  pending: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
  error: "bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-400",
};

function duration(seconds: number | null): string {
  if (seconds === null) return "—";
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

type Filter = "todos" | Video["performerGender"];
const FILTERS: { key: Filter; label: string }[] = [
  { key: "todos", label: "Todos os vídeos" },
  { key: "male", label: "Masculino" },
  { key: "female", label: "Feminino" },
  { key: "all", label: "Universal" },
];

export function VideoLibrary() {
  const { data, isLoading, isError, refetch } = useVideos();
  const [filter, setFilter] = useState<Filter>("todos");
  const items = data?.items ?? [];
  const list = filter === "todos" ? items : items.filter((v) => v.performerGender === filter);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">Biblioteca de vídeos</h1>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
            Suba demonstrações por exercício; entrega por executante (masculino/feminino/universal).
          </p>
        </div>
        <button type="button" className="rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white hover:bg-brand-600">
          + Enviar vídeo
        </button>
      </header>

      <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center dark:border-gray-700 dark:bg-white/[0.02]">
        <p className="text-theme-sm font-medium text-gray-700 dark:text-gray-200">Arraste um vídeo aqui para enviar</p>
        <p className="mt-1 text-theme-xs text-gray-500">Upload direto e seguro (pre-signed URL) · transcodificação automática para HLS</p>
      </div>

      {isError ? (
        <div role="alert" className="rounded-xl border border-error-200 bg-error-50 p-6 text-center dark:border-error-500/30 dark:bg-error-500/10">
          <p className="text-theme-sm text-error-600 dark:text-error-400">Não foi possível carregar seus vídeos.</p>
          <button type="button" onClick={() => refetch()} className="mt-3 rounded-lg bg-brand-500 px-4 py-2 text-theme-sm font-medium text-white hover:bg-brand-600">
            Tentar de novo
          </button>
        </div>
      ) : isLoading ? (
        <div role="status" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <span className="sr-only">Carregando vídeos…</span>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-56 animate-pulse rounded-2xl border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/[0.03]" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center dark:border-gray-800 dark:bg-white/[0.03]">
          <p className="text-theme-sm font-medium text-gray-800 dark:text-white/90">Nenhum vídeo ainda</p>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">Envie sua primeira demonstração de exercício.</p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar por executante">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                aria-pressed={filter === f.key}
                onClick={() => setFilter(f.key)}
                className={filter === f.key
                  ? "rounded-full bg-brand-500 px-3 py-1.5 text-theme-sm font-medium text-white"
                  : "rounded-full border border-gray-200 bg-white px-3 py-1.5 text-theme-sm font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((v) => (
              <article key={v.id} className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
                <div className="flex aspect-video items-center justify-center bg-gray-100 dark:bg-gray-800">
                  <span aria-hidden className="text-3xl text-gray-300">▶</span>
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-theme-sm font-medium text-gray-800 dark:text-white/90">{v.title}</h2>
                    <span className="text-theme-xs text-gray-400">{duration(v.durationSeconds)}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-theme-xs font-medium ${STATUS_CLS[v.status]}`}>
                      {VIDEO_STATUS_LABEL[v.status]}
                    </span>
                    <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-theme-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                      {PERFORMER_LABEL[v.performerGender]}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
```

- [ ] **Step 5: Rodar o teste e ver passar**

Run: `npm run test -- video-screen`
Expected: PASS (3 testes).

### Task 9: Entity + API + handlers do perfil do coach

**Files:**
- Create: `src/entities/coach-profile/schema.ts`, `src/entities/coach-profile/index.ts`, `src/shared/lib/msw/coach-profile-handlers.ts`
- Modify: `src/shared/lib/api/coach.ts`, `src/shared/lib/msw/handlers.ts`

- [ ] **Step 1: Schema (view de CoachProfile + User para o editor)**

`src/entities/coach-profile/schema.ts`:
```ts
import { z } from "zod";

// View do editor da página pública: combina campos de CoachProfile (data-model)
// com displayName/avatarUrl (que no canônico vivem em User). specialties é
// simplificado para string[] no mock (canônico usa MuscleSchema).
export const CoachProfileSchema = z.object({
  userId: z.string(),
  displayName: z.string().min(1),
  avatarUrl: z.string().url().nullable().default(null),
  slug: z.string().min(1),
  bio: z.string().max(500).nullable(),
  cref: z.string().nullable(),
  specialties: z.array(z.string()).default([]),
  maxAthletes: z.number().int().positive().nullable(),
});
export type CoachProfile = z.infer<typeof CoachProfileSchema>;

export const CoachProfileInputSchema = CoachProfileSchema.omit({ userId: true });
export type CoachProfileInput = z.infer<typeof CoachProfileInputSchema>;
```

- [ ] **Step 2: Public API da entity**

`src/entities/coach-profile/index.ts`:
```ts
export { CoachProfileSchema, CoachProfileInputSchema } from "./schema";
export type { CoachProfile, CoachProfileInput } from "./schema";
```

- [ ] **Step 3: Adicionar funções de API em coach.ts**

Em `src/shared/lib/api/coach.ts`, trocar o import do client e adicionar as funções:
```ts
import { CoachProfileSchema, type CoachProfile, type CoachProfileInput } from "@/entities/coach-profile";
import { apiGet, apiPut } from "./client";
```
(Manter os imports/funções existentes de athletes.) Ao final do arquivo:
```ts
const PROFILE_TOKEN = "dev-coach";

/** GET /coach/profile — perfil público do coach. */
export function getCoachProfile(): Promise<CoachProfile> {
  return apiGet("/coach/profile", CoachProfileSchema, { token: PROFILE_TOKEN });
}

/** PUT /coach/profile — atualiza o perfil (mock ecoa o input). */
export function updateCoachProfile(input: CoachProfileInput): Promise<CoachProfile> {
  return apiPut("/coach/profile", input, CoachProfileSchema, { token: PROFILE_TOKEN });
}
```

- [ ] **Step 4: Handler MSW (store in-memory, get + put)**

`src/shared/lib/msw/coach-profile-handlers.ts`:
```ts
import { http, HttpResponse } from "msw";
import { API_BASE } from "@/shared/lib/api/client";
import { CoachProfileInputSchema, type CoachProfile } from "@/entities/coach-profile";

const unauthorized = (request: Request) => !request.headers.get("Authorization");

let profile: CoachProfile = {
  userId: "coach_1",
  displayName: "Emerson Coach",
  avatarUrl: null,
  slug: "emerson-coach",
  bio: "Treino musculação há 10 anos. Foco em progressão de carga consistente e técnica segura. Acompanhamento próximo, sem enrolação.",
  cref: "012345-G/SP",
  specialties: ["Hipertrofia", "Força"],
  maxAthletes: 50,
};

export const coachProfileHandlers = [
  http.get(`${API_BASE}/coach/profile`, ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    return HttpResponse.json(profile);
  }),
  http.put(`${API_BASE}/coach/profile`, async ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    const parsed = CoachProfileInputSchema.safeParse(await request.json());
    if (!parsed.success) return new HttpResponse(null, { status: 400 });
    profile = { userId: profile.userId, ...parsed.data };
    return HttpResponse.json(profile);
  }),
];
```

- [ ] **Step 5: Compor no handlers.ts**

Adicionar `import { coachProfileHandlers } from "./coach-profile-handlers";` e `...coachProfileHandlers,` no array.

- [ ] **Step 6: Verificar typecheck**

Run: `npm run typecheck`
Expected: sem erros.

### Task 10: Tela Página pública com RHF consumindo MSW (TDD)

**Files:**
- Create: `src/features/coach-page/api/use-coach-profile.ts`, `src/features/coach-page/api/use-update-coach-profile.ts`, `src/test/features/coach-page-screen.test.tsx`
- Modify: `src/features/coach-page/ui/coach-page-editor.tsx`, `package.json` (deps)

- [ ] **Step 1: Instalar React Hook Form (regra de ouro: forms = RHF + Zod)**

Run: `npm install react-hook-form @hookform/resolvers`
Expected: ambos adicionados a `dependencies`.

- [ ] **Step 2: Hooks de query e mutation**

`src/features/coach-page/api/use-coach-profile.ts`:
```ts
"use client";

import { useQuery } from "@tanstack/react-query";
import { getCoachProfile } from "@/shared/lib/api/coach";

export function useCoachProfile() {
  return useQuery({ queryKey: ["coach", "profile"], queryFn: getCoachProfile });
}
```

`src/features/coach-page/api/use-update-coach-profile.ts`:
```ts
"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateCoachProfile } from "@/shared/lib/api/coach";
import type { CoachProfileInput } from "@/entities/coach-profile";

export function useUpdateCoachProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CoachProfileInput) => updateCoachProfile(input),
    onSuccess: (data) => qc.setQueryData(["coach", "profile"], data),
  });
}
```

- [ ] **Step 3: Teste de integração (falha primeiro)**

`src/test/features/coach-page-screen.test.tsx`:
```tsx
import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";
import { API_BASE } from "@/shared/lib/api/client";
import { CoachPageEditor } from "@/features/coach-page";

describe("CoachPageEditor (integração MSW)", () => {
  it("carrega o perfil do coach no formulário", async () => {
    renderWithProviders(<CoachPageEditor />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(await screen.findByDisplayValue("Emerson Coach")).toBeInTheDocument();
  });

  it("mostra erro com retry quando a API falha", async () => {
    server.use(http.get(`${API_BASE}/coach/profile`, () => new HttpResponse(null, { status: 500 })));
    renderWithProviders(<CoachPageEditor />);
    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });
});
```

- [ ] **Step 4: Rodar e ver falhar**

Run: `npm run test -- coach-page-screen`
Expected: FAIL (tela ainda usa useState fixo; sem role status/alert; sem fetch).

- [ ] **Step 5: Reescrever o editor com RHF + MSW**

Substituir todo o conteúdo de `src/features/coach-page/ui/coach-page-editor.tsx`:
```tsx
"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCoachProfile } from "../api/use-coach-profile";
import { useUpdateCoachProfile } from "../api/use-update-coach-profile";

const FormSchema = z.object({
  displayName: z.string().min(1, "Informe o nome"),
  slug: z.string().min(1, "Informe o slug"),
  cref: z.string(),
  specialties: z.string(),
  bio: z.string().max(500, "Máx. 500 caracteres"),
});
type FormValues = z.infer<typeof FormSchema>;

export function CoachPageEditor() {
  const { data, isLoading, isError, refetch } = useCoachProfile();
  const update = useUpdateCoachProfile();
  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: { displayName: "", slug: "", cref: "", specialties: "", bio: "" },
  });

  useEffect(() => {
    if (data) {
      reset({
        displayName: data.displayName,
        slug: data.slug,
        cref: data.cref ?? "",
        specialties: data.specialties.join(", "),
        bio: data.bio ?? "",
      });
    }
  }, [data, reset]);

  const onSubmit = (values: FormValues) => {
    update.mutate({
      displayName: values.displayName,
      avatarUrl: data?.avatarUrl ?? null,
      slug: values.slug,
      cref: values.cref || null,
      specialties: values.specialties.split(",").map((s) => s.trim()).filter(Boolean),
      bio: values.bio || null,
      maxAthletes: data?.maxAthletes ?? null,
    });
  };

  const field = "w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-theme-sm text-gray-800 focus:border-brand-500 focus:outline-hidden dark:border-gray-800 dark:bg-gray-900 dark:text-white/90";
  const label = "text-theme-sm font-medium text-gray-700 dark:text-gray-200";

  if (isError) {
    return (
      <div role="alert" className="rounded-xl border border-error-200 bg-error-50 p-6 text-center dark:border-error-500/30 dark:bg-error-500/10">
        <p className="text-theme-sm text-error-600 dark:text-error-400">Não foi possível carregar seu perfil.</p>
        <button type="button" onClick={() => refetch()} className="mt-3 rounded-lg bg-brand-500 px-4 py-2 text-theme-sm font-medium text-white hover:bg-brand-600">
          Tentar de novo
        </button>
      </div>
    );
  }
  if (isLoading || !data) {
    return <p role="status" className="text-theme-sm text-gray-400">Carregando perfil…</p>;
  }

  const name = watch("displayName");
  const specialty = watch("specialties");
  const bio = watch("bio");
  const cref = watch("cref");
  const slug = watch("slug");

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">Página pública</h1>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
            Sua vitrine em <code className="text-brand-500">/p/{slug || "seu-slug"}</code> — o aluno paga por um humano.
          </p>
        </div>
        <button type="submit" disabled={update.isPending} className="rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60">
          {update.isPending ? "Publicando…" : update.isSuccess ? "Publicado ✓" : "Publicar"}
        </button>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
          <h2 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">Editar</h2>
          <div>
            <label htmlFor="cp-name" className={label}>Nome</label>
            <input id="cp-name" {...register("displayName")} className={`mt-1 ${field}`} />
            {errors.displayName ? <p className="mt-1 text-theme-xs text-error-500">{errors.displayName.message}</p> : null}
          </div>
          <div>
            <label htmlFor="cp-slug" className={label}>Slug público</label>
            <input id="cp-slug" {...register("slug")} className={`mt-1 ${field}`} />
            {errors.slug ? <p className="mt-1 text-theme-xs text-error-500">{errors.slug.message}</p> : null}
          </div>
          <div>
            <label htmlFor="cp-cref" className={label}>CREF</label>
            <input id="cp-cref" {...register("cref")} className={`mt-1 ${field}`} />
          </div>
          <div>
            <label htmlFor="cp-spec" className={label}>Especialidades (separadas por vírgula)</label>
            <input id="cp-spec" {...register("specialties")} className={`mt-1 ${field}`} />
          </div>
          <div>
            <label htmlFor="cp-bio" className={label}>Bio</label>
            <textarea id="cp-bio" rows={4} {...register("bio")} className={`mt-1 ${field}`} />
            {errors.bio ? <p className="mt-1 text-theme-xs text-error-500">{errors.bio.message}</p> : null}
          </div>
        </section>

        <section aria-label="Pré-visualização" className="rounded-2xl border border-gray-200 bg-gray-50 p-6 dark:border-gray-800 dark:bg-white/[0.02]">
          <p className="mb-4 text-theme-xs font-medium uppercase tracking-wide text-gray-400">Pré-visualização</p>
          <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-4">
              <div className="flex size-16 items-center justify-center rounded-full bg-brand-500 text-title-sm font-bold text-white">
                {(name ?? "").trim().charAt(0) || "?"}
              </div>
              <div>
                <h3 className="text-title-sm font-bold text-gray-800 dark:text-white/90">{name || "Seu nome"}</h3>
                <p className="text-theme-sm text-brand-500">{specialty || "Especialidade"}</p>
                <p className="text-theme-xs text-gray-400">CREF {cref || "—"}</p>
              </div>
            </div>
            <p className="mt-4 text-theme-sm leading-relaxed text-gray-600 dark:text-gray-300">{bio || "Sua bio aparece aqui."}</p>
            <button type="button" className="mt-5 w-full rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white">
              Treinar com {(name || "—").split(" ")[0]}
            </button>
          </div>
        </section>
      </div>
    </form>
  );
}
```

- [ ] **Step 6: Rodar e ver passar**

Run: `npm run test -- coach-page-screen`
Expected: PASS (2 testes).

### Task 11: Entity + lib + API + handler de cobrança (net-new)

**Files:**
- Create: `src/entities/billing/schema.ts`, `src/entities/billing/lib/format.ts`, `src/entities/billing/index.ts`, `src/shared/lib/api/billing.ts`, `src/shared/lib/msw/billing-handlers.ts`, `src/test/entities/billing/format.test.ts`
- Modify: `src/shared/lib/msw/handlers.ts`

- [ ] **Step 1: Schema (net-new — sem equivalente em data-model.md)**

`src/entities/billing/schema.ts`:
```ts
import { z } from "zod";

// Net-new: camada SaaS/billing, ainda não no data-model canônico (ver spec,
// pergunta aberta #1). Valores em centavos; formatação na UI via formatBRL.
export const SubscriptionTierSchema = z.enum(["free", "pro", "elite"]);
export const ChargeStatusSchema = z.enum(["paid", "pending", "overdue", "failed"]);
export const ServicePlanIntervalSchema = z.enum(["month", "session"]);

export const SubscriptionSchema = z.object({
  tier: SubscriptionTierSchema,
  usedSeats: z.number().int().min(0),
  maxSeats: z.number().int().positive().nullable(), // null = ilimitado
});

export const ServicePlanSchema = z.object({
  id: z.string(),
  name: z.string(),
  priceCents: z.number().int().min(0),
  interval: ServicePlanIntervalSchema,
  activeStudents: z.number().int().min(0),
});
export type ServicePlan = z.infer<typeof ServicePlanSchema>;

export const ChargeSchema = z.object({
  id: z.string(),
  studentName: z.string(),
  servicePlanName: z.string(),
  amountCents: z.number().int().min(0),
  status: ChargeStatusSchema,
  dueDate: z.string().date(),
});
export type Charge = z.infer<typeof ChargeSchema>;

export const BillingOverviewSchema = z.object({
  subscription: SubscriptionSchema,
  servicePlans: z.array(ServicePlanSchema),
  charges: z.array(ChargeSchema),
});
export type BillingOverview = z.infer<typeof BillingOverviewSchema>;

export const CHARGE_STATUS_LABEL: Record<z.infer<typeof ChargeStatusSchema>, string> = {
  paid: "Pago",
  pending: "Pendente",
  overdue: "Vencido",
  failed: "Falhou",
};
export const TIER_LABEL: Record<z.infer<typeof SubscriptionTierSchema>, string> = {
  free: "Free",
  pro: "Pro",
  elite: "Elite",
};
```

- [ ] **Step 2: Teste unitário puro de formatBRL (falha primeiro)**

`src/test/entities/billing/format.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { formatBRL } from "@/entities/billing";

describe("formatBRL", () => {
  it("formata centavos como moeda BRL", () => {
    expect(formatBRL(12000)).toMatch(/120,00/);
    expect(formatBRL(8050)).toMatch(/80,50/);
    expect(formatBRL(0)).toMatch(/0,00/);
  });
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npm run test -- format`
Expected: FAIL ("formatBRL is not exported" / módulo inexistente).

- [ ] **Step 4: Implementar lib + index**

`src/entities/billing/lib/format.ts`:
```ts
/** Centavos → string de moeda BRL (ex.: 12000 → "R$ 120,00"). Pura. */
export function formatBRL(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
```

`src/entities/billing/index.ts`:
```ts
export {
  SubscriptionSchema,
  ServicePlanSchema,
  ChargeSchema,
  BillingOverviewSchema,
  SubscriptionTierSchema,
  ChargeStatusSchema,
  ServicePlanIntervalSchema,
  CHARGE_STATUS_LABEL,
  TIER_LABEL,
} from "./schema";
export type { ServicePlan, Charge, BillingOverview } from "./schema";
export { formatBRL } from "./lib/format";
```

- [ ] **Step 5: Rodar e ver passar**

Run: `npm run test -- format`
Expected: PASS.

- [ ] **Step 6: Função de API**

`src/shared/lib/api/billing.ts`:
```ts
import { BillingOverviewSchema, type BillingOverview } from "@/entities/billing";
import { apiGet } from "./client";

const TOKEN = "dev-coach";

/** GET /coach/billing — assinatura SaaS + planos de serviço + cobranças. */
export function getBillingOverview(): Promise<BillingOverview> {
  return apiGet("/coach/billing", BillingOverviewSchema, { token: TOKEN });
}
```

- [ ] **Step 7: Handler MSW**

`src/shared/lib/msw/billing-handlers.ts`:
```ts
import { http, HttpResponse } from "msw";
import { API_BASE } from "@/shared/lib/api/client";
import type { BillingOverview } from "@/entities/billing";

const unauthorized = (request: Request) => !request.headers.get("Authorization");

export function devBilling(): BillingOverview {
  return {
    subscription: { tier: "pro", usedSeats: 12, maxSeats: 20 },
    servicePlans: [
      { id: "sp_1", name: "Básico", priceCents: 12000, interval: "month", activeStudents: 7 },
      { id: "sp_2", name: "Premium", priceCents: 22000, interval: "month", activeStudents: 4 },
      { id: "sp_3", name: "Avulso", priceCents: 8000, interval: "session", activeStudents: 1 },
    ],
    charges: [
      { id: "ch_1", studentName: "Ana Personal", servicePlanName: "Premium", amountCents: 22000, status: "paid", dueDate: "2026-05-05" },
      { id: "ch_2", studentName: "Bruno Aluno", servicePlanName: "Básico", amountCents: 12000, status: "paid", dueDate: "2026-05-05" },
      { id: "ch_3", studentName: "Carla Inácio", servicePlanName: "Básico", amountCents: 12000, status: "pending", dueDate: "2026-05-10" },
    ],
  };
}

export const billingHandlers = [
  http.get(`${API_BASE}/coach/billing`, ({ request }) => {
    if (unauthorized(request)) return new HttpResponse(null, { status: 401 });
    return HttpResponse.json(devBilling());
  }),
];
```

- [ ] **Step 8: Compor no handlers.ts**

Adicionar `import { billingHandlers } from "./billing-handlers";` e `...billingHandlers,` no array.

- [ ] **Step 9: Verificar typecheck**

Run: `npm run typecheck`
Expected: sem erros.

### Task 12: Tela de Cobrança consumindo MSW (TDD)

**Files:**
- Create: `src/features/billing/api/use-billing-overview.ts`, `src/test/features/billing-screen.test.tsx`
- Modify: `src/features/billing/ui/billing-screen.tsx`

- [ ] **Step 1: Hook**

`src/features/billing/api/use-billing-overview.ts`:
```ts
"use client";

import { useQuery } from "@tanstack/react-query";
import { getBillingOverview } from "@/shared/lib/api/billing";

export function useBillingOverview() {
  return useQuery({ queryKey: ["coach", "billing"], queryFn: getBillingOverview });
}
```

- [ ] **Step 2: Teste de integração (falha primeiro)**

`src/test/features/billing-screen.test.tsx`:
```tsx
import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";
import { API_BASE } from "@/shared/lib/api/client";
import { BillingScreen } from "@/features/billing";

describe("BillingScreen (integração MSW)", () => {
  it("mostra loading e depois planos e cobranças", async () => {
    renderWithProviders(<BillingScreen />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(await screen.findByText("Premium")).toBeInTheDocument();
    expect(screen.getByText("Ana Personal")).toBeInTheDocument();
  });

  it("mostra erro com retry quando a API falha", async () => {
    server.use(http.get(`${API_BASE}/coach/billing`, () => new HttpResponse(null, { status: 500 })));
    renderWithProviders(<BillingScreen />);
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /tentar de novo/i })).toBeInTheDocument();
  });
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npm run test -- billing-screen`
Expected: FAIL (tela usa consts locais; sem role status/alert).

- [ ] **Step 4: Reescrever a tela consumindo o hook**

Substituir todo o conteúdo de `src/features/billing/ui/billing-screen.tsx`:
```tsx
"use client";

import { useBillingOverview } from "../api/use-billing-overview";
import { CHARGE_STATUS_LABEL, TIER_LABEL, formatBRL, type Charge } from "@/entities/billing";

const STATUS_CLS: Record<Charge["status"], string> = {
  paid: "bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-400",
  pending: "bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-400",
  overdue: "bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-400",
  failed: "bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-400",
};

export function BillingScreen() {
  const { data, isLoading, isError, refetch } = useBillingOverview();

  if (isError) {
    return (
      <div role="alert" className="rounded-xl border border-error-200 bg-error-50 p-6 text-center dark:border-error-500/30 dark:bg-error-500/10">
        <p className="text-theme-sm text-error-600 dark:text-error-400">Não foi possível carregar a cobrança.</p>
        <button type="button" onClick={() => refetch()} className="mt-3 rounded-lg bg-brand-500 px-4 py-2 text-theme-sm font-medium text-white hover:bg-brand-600">
          Tentar de novo
        </button>
      </div>
    );
  }
  if (isLoading || !data) {
    return <p role="status" className="text-theme-sm text-gray-400">Carregando cobrança…</p>;
  }

  const { subscription: sub, servicePlans, charges } = data;
  const pct = sub.maxSeats ? Math.round((sub.usedSeats / sub.maxSeats) * 100) : 0;
  const intervalLabel = (i: "month" | "session") => (i === "month" ? "/mês" : "/sessão");

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">Cobrança</h1>
        <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
          Seu plano na IronForge e a cobrança recorrente dos seus alunos.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-gray-200 bg-white p-6 lg:col-span-1 dark:border-gray-800 dark:bg-white/[0.03]">
          <p className="text-theme-sm text-gray-500 dark:text-gray-400">Seu plano</p>
          <p className="mt-1 text-title-sm font-bold text-gray-800 dark:text-white/90">{TIER_LABEL[sub.tier]}</p>
          <div className="mt-4">
            <div className="flex justify-between text-theme-xs text-gray-500 dark:text-gray-400">
              <span>{sub.usedSeats} de {sub.maxSeats ?? "∞"} alunos</span>
              <span>{sub.maxSeats ? `${pct}%` : "ilimitado"}</span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-gray-100 dark:bg-gray-800">
              <div className="h-2 rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <button type="button" className="mt-5 w-full rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white hover:bg-brand-600">
            Fazer upgrade
          </button>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-6 lg:col-span-2 dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="flex items-center justify-between">
            <h2 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">Planos de serviço</h2>
            <button type="button" className="text-theme-sm font-medium text-brand-500 hover:underline">+ Novo plano</button>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {servicePlans.map((p) => (
              <div key={p.id} className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                <p className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">{p.name}</p>
                <p className="mt-1 text-theme-sm text-brand-500">{formatBRL(p.priceCents)}{intervalLabel(p.interval)}</p>
                <p className="mt-2 text-theme-xs text-gray-500">{p.activeStudents} aluno(s)</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
        <h2 className="border-b border-gray-200 px-5 py-4 text-theme-sm font-semibold text-gray-800 dark:border-gray-800 dark:text-white/90">
          Cobranças recentes
        </h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-800">
                {["Aluno", "Plano", "Valor", "Status"].map((c) => (
                  <th key={c} scope="col" className="px-5 py-3 text-theme-xs font-medium text-gray-500 dark:text-gray-400">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {charges.map((c) => (
                <tr key={c.id}>
                  <td className="px-5 py-4 text-theme-sm font-medium text-gray-800 dark:text-white/90">{c.studentName}</td>
                  <td className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300">{c.servicePlanName}</td>
                  <td className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300">{formatBRL(c.amountCents)}</td>
                  <td className="px-5 py-4">
                    <span className={`rounded-full px-2.5 py-0.5 text-theme-xs font-medium ${STATUS_CLS[c.status]}`}>
                      {CHARGE_STATUS_LABEL[c.status]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
```

- [ ] **Step 5: Rodar e ver passar**

Run: `npm run test -- billing-screen`
Expected: PASS (2 testes).

---

## Fase 4 — DRY do Dashboard (realocar hook, FSD-legal)

### Task 13: Realocar `useCoachAthletes` para `entities/athlete` e remover o useQuery duplicado do dashboard

**Files:**
- Create: `src/entities/athlete/api/use-coach-athletes.ts`
- Modify: `src/entities/athlete/index.ts`, `src/features/students/ui/students-screen.tsx`, `src/features/dashboard/ui/coach-dashboard.tsx`
- Delete: `src/features/students/api/use-coach-athletes.ts`

- [ ] **Step 1: Criar o hook na entity (import "para baixo": entity → shared)**

`src/entities/athlete/api/use-coach-athletes.ts`:
```ts
"use client";

import { useQuery } from "@tanstack/react-query";
import { getCoachAthletes } from "@/shared/lib/api/coach";

// TODO(auth): token virá da sessão do coach quando o backend existir.
const DEV_TOKEN = "dev-coach";

export function useCoachAthletes() {
  return useQuery({
    queryKey: ["coach", "athletes"],
    queryFn: () => getCoachAthletes({ token: DEV_TOKEN }),
  });
}
```

- [ ] **Step 2: Exportar na public API da entity**

Em `src/entities/athlete/index.ts`, adicionar:
```ts
export { useCoachAthletes } from "./api/use-coach-athletes";
```

- [ ] **Step 3: Atualizar a feature students para consumir da entity**

Run: `grep -n "use-coach-athletes\|useCoachAthletes" src/features/students/ui/students-screen.tsx`
Trocar o import do hook (que apontava para `../api/use-coach-athletes`) por `import { useCoachAthletes } from "@/entities/athlete";` (mesclando com o import existente de `@/entities/athlete`, se houver). Remover o arquivo antigo:
Run: `rm src/features/students/api/use-coach-athletes.ts`

- [ ] **Step 4: Refatorar o dashboard para usar o hook**

Em `src/features/dashboard/ui/coach-dashboard.tsx`, trocar o bloco:
```tsx
import { useQuery } from "@tanstack/react-query";
import { getCoachAthletes } from "@/shared/lib/api/coach";
import { filterAthletes, type AthleteListItem } from "@/entities/athlete";
```
por:
```tsx
import { filterAthletes, useCoachAthletes, type AthleteListItem } from "@/entities/athlete";
```
e trocar:
```tsx
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["coach", "athletes"],
    queryFn: () => getCoachAthletes({ token: "dev-coach" }),
  });
```
por:
```tsx
  const { data, isLoading, isError, refetch } = useCoachAthletes();
```

- [ ] **Step 5: Verificar typecheck + testes de students (slice já entregue não pode quebrar)**

Run: `npm run typecheck && npm run test -- students-screen`
Expected: typecheck limpo; `students-screen` verde.

---

## Fase 5 — Verificação final

### Task 14: Suíte completa + smoke no browser

- [ ] **Step 1: Verificação completa**

Run: `npm run typecheck && npm run lint && npm run test`
Expected: typecheck e lint **sem erros**; **todos** os testes verdes (athlete filter, coach-athletes contract, students-screen, video-screen, billing-screen, coach-page-screen, billing format).

- [ ] **Step 2: Build de produção**

Run: `npm run build`
Expected: build conclui sem erros (sem rotas demo, sem imports órfãos).

- [ ] **Step 3: Smoke manual no dev**

Run: `npm run dev` e percorrer `/`, `/students`, `/plans`, `/plans/builder`, `/videos`, `/billing`, `/me`.
Expected: cada tela mostra dados via MSW; estados loading→dados funcionam; nenhuma mensagem de erro de carregamento; sidebar mostra só as 6 telas.

### Task 15: Commit (somente quando o usuário autorizar)

- [ ] **Step 1: Pedir autorização e então commitar**

Conforme `CLAUDE.md` ("commitar/pushar só quando pedido"), **aguardar o pedido explícito do usuário**. Quando autorizado, usar Conventional Commits, por exemplo:
```bash
git add -A
git commit -m "feat: limpa demos do TailAdmin, liga MSW em dev e completa as 6 telas com mock"
```
Push apenas se o usuário pedir.

---

## Self-Review (preenchido)

**Cobertura do spec:**
- Limpeza de demos + relocar /videos → Tasks 3–4. ✓
- Ligar MSW em dev (mata erro de alunos) → Task 2. ✓
- 6 telas com mock: Dashboard (Task 13 refac; já consumia MSW), Alunos (Task 2), Treinos+builder (já completos; smoke Task 14), Vídeos (Tasks 7–8), Cobrança (Tasks 11–12), Página pública (Tasks 9–10). ✓
- Camada de mock (entities+handlers vídeo/perfil/cobrança) → Tasks 7,9,11. ✓
- Padronização de specs → Task 6. ✓
- Orquestração de agentes → mapeada no header. ✓
- Estados loading/erro/empty + a11y → tests por tela (role status/alert) + RHF com labels. ✓
- Verificação → Tasks 5, 14. ✓

**Pergunta aberta #3 (builder):** resolvida — `plan-builder.tsx` já implementa CRUD de dias/exercícios com persistência mock; sem task adicional, apenas smoke.

**Type consistency:** `useCoachAthletes` (entity), `getVideos`/`VideoList`, `getCoachProfile`/`updateCoachProfile`/`CoachProfileInput`, `getBillingOverview`/`BillingOverview`/`Charge`/`formatBRL` — nomes idênticos entre definição (entities/api) e uso (hooks/telas/tests). queryKeys: `["coach","athletes"|"videos"|"profile"|"billing"]`.

**Placeholders:** nenhum — todo step tem comando/código concreto.
