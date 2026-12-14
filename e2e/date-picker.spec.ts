import { expect, type Page, test } from "@playwright/test";

/**
 * Regressão do seletor de data dentro de modal (SPA-196).
 * O flatpickr trocava a si mesmo pelo seletor nativo no celular e deixava dois
 * campos na tela, e o calendário abria recortado pelo corpo rolável do modal.
 */
const EMAIL = "personal@ironforge.test";
const PASSWORD = process.env.SEED_DEMO_PASSWORD ?? "ironforge-dev-seed-9821";

async function openAssignPlanModal(page: Page) {
  await page.goto("/signin");
  await page.getByPlaceholder("voce@exemplo.com").fill(EMAIL);
  await page.getByPlaceholder("Digite sua senha").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/$|\/students/, { timeout: 20_000 });

  await page.goto("/students");
  await page.getByText("Igor Nunes").first().click();
  await page
    .getByRole("button", { name: /Atribuir plano/i })
    .first()
    .click();
  await expect(page.getByText("Data de início")).toBeVisible();
}

test.describe("Seletor de data dentro de modal", () => {
  test("mostra um único campo de data", async ({ page }) => {
    await openAssignPlanModal(page);

    const inputs = await page.evaluate(() => {
      const label = Array.from(document.querySelectorAll("label")).find(
        (node) => node.textContent?.includes("Data de início"),
      );
      return label?.parentElement?.querySelectorAll("input").length ?? 0;
    });

    expect(inputs).toBe(1);
  });

  test("abre o calendário inteiro por cima do modal", async ({ page }) => {
    await openAssignPlanModal(page);
    await page.locator("input[id*='start-date']").first().click();

    const calendar = await page.evaluate(() => {
      const node = document.querySelector(".flatpickr-calendar.open");
      if (!node) return null;

      const box = node.getBoundingClientRect();
      const hit = document.elementFromPoint(
        box.x + box.width / 2,
        box.y + box.height / 2,
      );

      return {
        fitsInViewport:
          box.x >= 0 &&
          box.y >= 0 &&
          box.right <= window.innerWidth &&
          box.bottom <= window.innerHeight,
        isOnTop: hit?.closest(".flatpickr-calendar") !== null,
      };
    });

    expect(calendar).not.toBeNull();
    expect(calendar?.fitsInViewport).toBe(true);
    expect(calendar?.isOnTop).toBe(true);
  });
});
