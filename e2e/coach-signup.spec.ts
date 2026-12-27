import { expect, type Page, test } from "@playwright/test";

/**
 * Coach sign-up (IRON-224). The layout checks stub the session route and run anywhere.
 * The last test creates a real account, so it runs only with both variables set:
 *   PILOT_URL=https://… PILOT_SIGNUP_PASSWORD=… npx playwright test e2e/coach-signup.spec.ts --project=chromium
 */
const SIGNUP_PASSWORD = process.env.PILOT_SIGNUP_PASSWORD ?? "";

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

test("a new coach signs up, lands signed in and has a public page", async ({
  page,
}) => {
  test.skip(!process.env.PILOT_URL || !SIGNUP_PASSWORD, "creates an account");
  const slug = `teste-smoke-${Date.now()}`;
  await fillSignUp(page, slug, SIGNUP_PASSWORD);

  await expect(page.getByRole("heading", { name: "Visão geral" })).toBeVisible({
    timeout: 30_000,
  });
  await page.reload();
  await expect(page.getByRole("heading", { name: "Visão geral" })).toBeVisible({
    timeout: 30_000,
  });
  await page.goto(`/p/${slug}`);
  await expect(
    page.getByRole("heading", { name: "Teste Smoke Personal" }),
  ).toBeVisible();
});
