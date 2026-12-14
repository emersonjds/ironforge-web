import { expect, type Page, test } from "@playwright/test";

/**
 * Regressão de posicionamento dos overlays no celular (SPA-198, SPA-200).
 * São defeitos de layout renderizado: o jsdom não os enxerga, só a medição real.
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

async function fitsInViewport(page: Page, selector: string) {
  return page.evaluate((target) => {
    const node = document.querySelector(target);
    if (!node) return null;

    const box = node.getBoundingClientRect();
    return (
      box.x >= 0 &&
      box.y >= 0 &&
      box.right <= window.innerWidth &&
      box.bottom <= window.innerHeight
    );
  }, selector);
}

test.describe("Overlays no celular", () => {
  test.skip(({ isMobile }) => !isMobile, "só faz sentido no projeto mobile");

  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test("o painel de notificações abre inteiro dentro da tela", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Mais opções" }).click();
    await page.getByRole("button", { name: /Notificações/i }).click();

    const panel = page.getByRole("heading", { name: "Notificações" });
    await expect(panel).toBeVisible();

    const box = await panel.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
  });

  test("o menu do usuário continua ancorado à direita", async ({ page }) => {
    await page.getByRole("button", { name: "Mais opções" }).click();
    await page.getByRole("button", { name: /João/ }).click();

    await expect(
      page.getByRole("link", { name: "Editar perfil" }),
    ).toBeVisible();
    expect(await fitsInViewport(page, "a[href='/profile']")).toBe(true);
  });

  test("o botão de salvar do formulário de vídeo fica sempre visível", async ({
    page,
  }) => {
    await page.goto("/videos");
    await page
      .getByRole("button", { name: /Adicionar vídeo/i })
      .first()
      .click();

    const save = page.getByRole("button", { name: /^Salvar/ });
    await expect(save).toBeVisible();

    const box = await save.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.y + box!.height).toBeLessThanOrEqual(
      page.viewportSize()!.height,
    );
  });
});
