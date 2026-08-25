import { test, expect } from "@playwright/test";
import path from "node:path";

/**
 * Tarefa: dark-theme-refinement (spec: docs/specs/dark-theme-refinement.md)
 * Evidência visual da página de Treinos (/plans) em light e dark mode.
 * Os prints vão para e2e/evidencias/dark-theme-refinement/.
 *
 * `FASE` controla o sufixo do print: "antes" (baseline pré-fix) ou "depois"
 * (pós-implementação). Passe via env: FASE=depois npx playwright test.
 */
const DIR = "e2e/evidencias/dark-theme-refinement";
const FASE = process.env.FASE ?? "antes";

async function esperarTreinosCarregado(page: import("@playwright/test").Page) {
  await expect(page.getByRole("heading", { name: "Treinos" })).toBeVisible();
  // Cards vêm via TanStack Query + MSW; espera o primeiro card e seu CTA.
  await expect(page.locator("article").first()).toBeVisible({ timeout: 20_000 });
  await expect(
    page.getByRole("button", { name: /Enviar p\/ turma/i }).first(),
  ).toBeVisible({ timeout: 20_000 });
}

test.describe("Treinos — evidência visual dark/light", () => {
  test("light mode", async ({ page }) => {
    await page.goto("/plans");
    await esperarTreinosCarregado(page);
    await page.screenshot({
      path: path.join(DIR, `treinos-light-${FASE}.png`),
      fullPage: true,
    });
  });

  test("dark mode", async ({ page }) => {
    // Ativa o tema dark antes do carregamento (ThemeProvider lê localStorage no mount).
    await page.addInitScript(() => localStorage.setItem("theme", "dark"));
    await page.goto("/plans");
    await expect(page.locator("html.dark")).toHaveCount(1);
    await esperarTreinosCarregado(page);
    await page.screenshot({
      path: path.join(DIR, `treinos-dark-${FASE}.png`),
      fullPage: true,
    });
  });
});
