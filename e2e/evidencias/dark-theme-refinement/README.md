# Evidências — Tarefa: dark-theme-refinement

Spec: [`docs/specs/dark-theme-refinement.md`](../../../docs/specs/dark-theme-refinement.md)
Spec e2e: [`e2e/dark-theme-refinement.spec.ts`](../../dark-theme-refinement.spec.ts)

## Resultados dos testes (2026-06-22)

| Suíte | Comando | Resultado |
|---|---|---|
| Unit + Integração (Vitest + MSW) | `pnpm test` | ✅ **12 arquivos, 69 testes** — `vitest-output.txt` |
| E2E antes (Playwright + Chromium) | `pnpm test:e2e` | ✅ **2 testes** (light + dark) — `playwright-output-antes.txt` |
| E2E depois (pós-fix) | `FASE=depois pnpm test:e2e` | ✅ **2 testes** (light + dark) — `playwright-output-depois.txt` |
| Typecheck | `pnpm typecheck` | ✅ limpo |
| Lint | `pnpm lint` | ✅ 0 erros |

## Prints (antes × depois)

| Arquivo | Fase | Descrição |
|---|---|---|
| `treinos-dark-antes.png` | antes | Dark mode — **baseline do problema** (cards sem separação, verde muddy, "Editar" parece desabilitado, search invisível) |
| `treinos-dark-depois.png` | depois | Dark mode — **corrigido**: cards com borda visível (`stroke-dark`), chips/links em sage `#74c69d`, primário invertido (fill claro + texto forest, 6.14:1), "Editar" legível, search com corpo |
| `treinos-light-antes.png` | antes | Light mode — baseline (controle, não deve mudar) |
| `treinos-light-depois.png` | depois | Light mode — **inalterado** (zero regressão) |

> **antes** = pré-implementação; **depois** = pós-implementação da spec. Tokens AA validados: `brand-accent #74c69d` (7.76:1), `brand-on-dark #52b788` + `brand-on-dark-text #0e2b1f` (6.14:1), `stroke-dark #5c6a5d` (3.23:1).

## Como reproduzir

```bash
pnpm test            # unit + integração
pnpm test:e2e        # e2e (sobe next dev com MSW e captura os prints "antes")
FASE=depois pnpm test:e2e   # captura os prints "depois" (pós-fix)
```
