import path from "node:path";
import { expect, test } from "@playwright/test";

/**
 * Tarefa: public-coach-page (spec: docs/specs/public-coach-page.md)
 * Vitrine pública do personal em /p/[slug] — happy path, not-found e CTA.
 * Evidências visuais (light + dark) em e2e/evidencias/public-coach-page/.
 *
 * `FASE` controla o sufixo do print ("antes"/"depois"). Default "depois"
 * pois a rota não existia antes (não há baseline).
 *
 * Roda contra a API local semeada (../ironforge-api): `npm run db:seed:demo`.
 */
const DIR = "e2e/evidencias/public-coach-page";
const FASE = process.env.FASE ?? "depois";
const SLUG = "joao-personal";

async function esperarVitrineCarregada(page: import("@playwright/test").Page) {
  await expect(
    page.getByRole("heading", { name: "João Personal" }),
  ).toBeVisible({
    timeout: 20_000,
  });
  await expect(
    page.getByRole("link", { name: /treinar com joão/i }),
  ).toBeVisible();
}

test.describe("Vitrine pública /p/[slug]", () => {
  test("happy path — light mode + evidência", async ({ page }) => {
    await page.goto(`/p/${SLUG}`);
    await esperarVitrineCarregada(page);

    // Sem chrome do admin: a sidebar "Dashboard/Alunos/Treinos" não existe aqui.
    await expect(page.getByRole("link", { name: "Treinos" })).toHaveCount(0);
    await expect(page.getByText("Peito")).toBeVisible();
    await expect(page.getByText("Feito com IronForge")).toBeVisible();

    await page.screenshot({
      path: path.join(DIR, `vitrine-light-${FASE}.png`),
      fullPage: true,
    });
  });

  test("happy path — dark mode + evidência", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("theme", "dark"));
    await page.goto(`/p/${SLUG}`);
    await expect(page.locator("html.dark")).toHaveCount(1);
    await esperarVitrineCarregada(page);

    await page.screenshot({
      path: path.join(DIR, `vitrine-dark-${FASE}.png`),
      fullPage: true,
    });
  });

  test("slug inexistente → not-found branded (não o 404 genérico)", async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem("theme", "dark"));
    await page.goto("/p/nao-existe-xyz");

    await expect(
      page.getByRole("heading", { name: /personal não encontrado/i }),
    ).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/o link pode estar errado/i)).toBeVisible();

    await page.screenshot({
      path: path.join(DIR, `not-found-dark-${FASE}.png`),
      fullPage: true,
    });
  });

  test("CTA navega para /signup com atribuição do coach", async ({ page }) => {
    await page.goto(`/p/${SLUG}`);
    await esperarVitrineCarregada(page);

    await page.getByRole("link", { name: /treinar com joão/i }).click();
    await expect(page).toHaveURL(/\/signup\?coach=joao-personal/);
  });
});
