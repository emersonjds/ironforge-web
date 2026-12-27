import { expect, type Page, test } from "@playwright/test";

/**
 * Coach sign-up layout (IRON-224), with the session route stubbed.
 * critical-path.spec.ts creates a real account against the pilot.
 */

const fillSignUp = async (page: Page, slug: string, password: string) => {
  await page.goto("/signup");
  await page.getByLabel("Nome").fill("Teste Smoke Personal");
  await page.getByLabel("Endereço da sua página").fill(slug);
  await page.getByLabel("E-mail").fill(`${slug}@ironforge.test`);
  await page.getByRole("textbox", { name: "Senha" }).fill(password);
  await page.getByRole("button", { name: "Criar conta" }).click();
};

for (const width of [375, 1440]) {
  test(`sign-up fits and explains a taken e-mail at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.route("**/api/session/register", (route) =>
      route.fulfill({
        status: 409,
        json: { error: { code: "EMAIL_ALREADY_REGISTERED", message: "taken" } },
      }),
    );
    await fillSignUp(page, "teste-smoke", "treino-forte-2026");

    await expect(page.getByText("Este e-mail já tem conta")).toBeVisible();
    await expect(page.getByLabel("E-mail")).toBeFocused();
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    for (const control of [
      page.getByLabel("Nome"),
      page.getByRole("button", { name: "Mostrar senha" }),
      page.getByRole("button", { name: "Criar conta" }),
    ]) {
      expect((await control.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    }
  });
}
