import path from "node:path";
import { expect, type Page, test } from "@playwright/test";

/**
 * Tarefa: dark-theme-refinement (spec: docs/specs/dark-theme-refinement.md)
 * Evidência visual da página de Treinos (/plans) em light e dark mode.
 * Os prints vão para e2e/evidencias/dark-theme-refinement/.
 *
 * `FASE` controla o sufixo do print: "antes" (baseline pré-fix) ou "depois"
 * (pós-implementação). Passe via env: FASE=depois npx playwright test.
 *
 * Roda contra a API local semeada (../ironforge-api): `npm run db:seed:demo`.
 */
const DIR = "e2e/evidencias/dark-theme-refinement";
const FASE = process.env.FASE ?? "antes";
const EMAIL = "personal@ironforge.test";
const PASSWORD = process.env.SEED_DEMO_PASSWORD ?? "ironforge-dev-seed-9821";

async function login(page: Page) {
  await page.goto("/signin", { waitUntil: "networkidle" });
  await page.getByPlaceholder("voce@exemplo.com").fill(EMAIL);
  await page.getByPlaceholder("Digite sua senha").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/$|\/students/, { timeout: 20_000 });
}

async function esperarTreinosCarregado(page: Page) {
  await expect(page.getByRole("heading", { name: "Treinos" })).toBeVisible();
  await expect(page.locator("article").first()).toBeVisible({
    timeout: 20_000,
  });
  await expect(
    page.getByRole("button", { name: /Enviar p\/ turma/i }).first(),
  ).toBeVisible({ timeout: 20_000 });
}

test.describe("Treinos — evidência visual dark/light", () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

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
