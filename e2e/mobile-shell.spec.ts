import { test, expect, type Page } from "@playwright/test";

/**
 * Regressão de navegação e camadas no celular.
 * Cards: SPA-184 (modal atrás do header), SPA-185 (drawer preso aberto),
 * SPA-188 (Escape e trava de rolagem).
 *
 * Roda contra a API local semeada (../ironforge-api): `npm run db:seed:demo`.
 */
const EMAIL = "personal@ironforge.test";
const PASSWORD = process.env.SEED_DEMO_PASSWORD ?? "ironforge-dev-seed-9821";

async function login(page: Page) {
  await page.goto("/signin");
  await page.getByPlaceholder("voce@exemplo.com").fill(EMAIL);
  await page.getByPlaceholder("Digite sua senha").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/$|\/students/, { timeout: 20_000 });
}

function drawer(page: Page) {
  return page.getByRole("link", { name: "Treinos" });
}

async function openDrawer(page: Page) {
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await expect(drawer(page)).toBeVisible();
}

test.describe("Shell no celular", () => {
  test.skip(({ isMobile }) => !isMobile, "só faz sentido no projeto mobile");

  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test("o menu lateral fecha ao navegar", async ({ page }) => {
    await page.goto("/students");
    await openDrawer(page);

    await page.getByRole("link", { name: "Dashboard" }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(drawer(page)).toBeHidden();
  });

  test("o menu lateral fecha com Escape", async ({ page }) => {
    await page.goto("/students");
    await openDrawer(page);

    await page.keyboard.press("Escape");

    await expect(drawer(page)).toBeHidden();
  });

  test("o modal do aluno cobre o header inteiro", async ({ page }) => {
    await page.goto("/students");
    await page.getByText("Bruno Aluno").first().click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    // O header é `z-99999`: se o overlay não passar disso, o topo do modal
    // aparece cortado e o avatar continua clicável por trás.
    const headerIsCovered = await page.evaluate(() => {
      const header = document.querySelector("header");
      if (!header) return false;
      const box = header.getBoundingClientRect();
      const hit = document.elementFromPoint(box.width / 2, box.height / 2);
      return hit !== null && hit.closest("header") === null;
    });

    expect(headerIsCovered).toBe(true);
  });

  test("a faixa de tablet não deixa o menu preso aberto", async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 900 });
    await page.goto("/students");
    await openDrawer(page);

    await page.setViewportSize({ width: 1100, height: 900 });

    const backdrop = page.locator("div.fixed.inset-0.bg-gray-900\\/50");
    await expect(backdrop).toHaveCount(0);
  });
});
