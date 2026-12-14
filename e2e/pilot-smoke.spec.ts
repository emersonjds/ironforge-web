import { expect, type Page, test } from "@playwright/test";

/**
 * Smoke of every panel feature against the deployed pilot (IRON-181).
 * Runs only with PILOT_URL, PILOT_EMAIL and PILOT_PASSWORD set:
 *   PILOT_URL=https://… PILOT_EMAIL=… PILOT_PASSWORD=… npx playwright test e2e/pilot-smoke.spec.ts
 * Sign-in is rate limited, so each project signs in once and walks every step in one test.
 */
const EMAIL = process.env.PILOT_EMAIL ?? "";
const PASSWORD = process.env.PILOT_PASSWORD ?? "";
const THIRD_PARTY = /youtube|ytimg|googlevideo|doubleclick|google\.com/i;
const SMOKE_PLAN = `Smoke E2E ${Date.now()}`;

const deletePlan = async (page: Page, name: string) => {
  await page.getByRole("button", { name: `Mais ações para ${name}` }).click();
  await page.getByRole("menuitem", { name: "Excluir" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Excluir", exact: true })
    .click();
  await expect(page.getByRole("heading", { name, exact: true })).toHaveCount(0);
};

test.describe("Pilot smoke", () => {
  test.skip(!process.env.PILOT_URL, "set PILOT_URL to run against the pilot");

  const problems: string[] = [];

  test.afterEach(async ({ page }) => {
    await page.goto("/plans").catch(() => undefined);
    const leftover = page.getByRole("heading", {
      name: SMOKE_PLAN,
      exact: true,
    });
    if (await leftover.count()) await deletePlan(page, SMOKE_PLAN);
  });

  test("every panel feature works end to end", async ({ page }) => {
    test.setTimeout(240_000);
    page.on("console", (message) => {
      if (message.type() !== "error") return;
      const source = message.location().url;
      if (THIRD_PARTY.test(source) || THIRD_PARTY.test(message.text())) return;
      if (source.endsWith("/api/session/refresh") && !problems.length) return;
      problems.push(`console: ${message.text()} (${source})`);
    });
    page.on("pageerror", (error) => problems.push(`pageerror: ${error}`));
    page.on("response", (response) => {
      if (response.status() >= 500 && !THIRD_PARTY.test(response.url()))
        problems.push(`${response.status()} ${response.url()}`);
    });

    await test.step("1. sign in lands on the dashboard", async () => {
      await page.goto("/signin");
      await page.getByLabel("E-mail").fill(EMAIL);
      await page.getByRole("textbox", { name: "Senha" }).fill(PASSWORD);
      await page.getByRole("button", { name: "Entrar" }).click();
      await expect(
        page.getByRole("heading", { name: "Visão geral" }),
      ).toBeVisible({ timeout: 30_000 });
      await expect(page.getByText("Alunos ativos")).toBeVisible();
      await expect(page.getByRole("alert", { name: "Erros" })).toHaveText("");
    });

    await test.step("2. students: list, search, profile, sessions, measurements", async () => {
      await page.goto("/students");
      const rows = page.getByRole("link", { name: /^Ver e editar / });
      await expect(rows.first()).toBeVisible();
      expect(await rows.count()).toBeGreaterThan(1);
      const label = (await rows.first().getAttribute("aria-label")) ?? "";
      const athlete = label.replace("Ver e editar ", "");
      await page.getByRole("searchbox", { name: "Buscar aluno" }).fill(athlete);
      await expect(rows).toHaveCount(1);
      await page.getByRole("link", { name: athlete, exact: true }).click();
      await expect(page.getByRole("tab", { name: "Treinos" })).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "Treinos executados" }),
      ).toBeVisible();
      const showSets = page.getByRole("button", { name: "Ver séries" });
      if (await showSets.count()) {
        await showSets.first().click();
        await expect(page.getByText(/kg × \d+ reps/).first()).toBeVisible();
      }
      await page.getByRole("tab", { name: "Medidas" }).click();
      await expect(
        page.getByRole("heading", { name: "Medidas e fotos" }),
      ).toBeVisible();
    });

    await test.step("3. plans: grid, builder, create and delete a template", async () => {
      await page.goto("/plans");
      const cards = page.getByRole("article");
      await expect(cards.first()).toBeVisible();
      await cards.first().getByRole("link", { name: "Editar" }).click();
      await expect(
        page.getByRole("button", { name: "Salvar ficha" }),
      ).toBeVisible();
      await expect(
        page
          .getByRole("list", { name: "Exercícios do dia" })
          .first()
          .getByRole("listitem")
          .first(),
      ).toBeVisible();

      await page.goto("/plans");
      await page.getByRole("link", { name: "Nova ficha" }).click();
      await page.getByLabel("Nome da ficha").fill(SMOKE_PLAN);
      await page.getByRole("button", { name: "+ Adicionar exercício" }).click();
      await page
        .getByRole("button", { name: "Exercício", exact: true })
        .click();
      await page
        .getByRole("searchbox", { name: "Buscar exercício" })
        .fill("goblet");
      await page.getByRole("option", { name: /Agachamento goblet/ }).click();
      await expect(
        page.getByRole("button", { name: "Exercício", exact: true }),
      ).toHaveText(/Agachamento goblet/);
      await page.getByRole("button", { name: "Salvar ficha" }).click();
      await page.waitForURL(
        (url) => url.pathname === "/plans" || url.search.includes("id="),
      );
      await page.goto("/plans");
      await expect(
        page.getByRole("heading", { name: SMOKE_PLAN, exact: true }),
      ).toBeVisible();
      await deletePlan(page, SMOKE_PLAN);
    });

    await test.step("4. exercises: tabs and catalog detail", async () => {
      await page.goto("/exercises");
      for (const tab of ["Todos", "Meus", "Catálogo"]) {
        await page.getByRole("tab", { name: tab, exact: true }).click();
        await expect(
          page.getByRole("tab", { name: tab, exact: true }),
        ).toHaveAttribute("aria-selected", "true");
      }
      await page
        .getByRole("button", { name: /Catálogo$/ })
        .first()
        .click();
      const dialog = page.getByRole("dialog");
      await expect(
        dialog
          .locator("iframe, video")
          .or(dialog.getByText(/sem vídeo/i))
          .first(),
      ).toBeVisible();
      await expect(
        dialog.getByRole("button", { name: "Criar variação" }),
      ).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
    });

    await test.step("5. videos: catalog without English titles, preview", async () => {
      await page.goto("/videos");
      await page.getByRole("tab", { name: /Catálogo IronForge/ }).click();
      const titles = page.getByRole("article").getByRole("heading");
      await expect(titles.first()).toBeVisible();
      expect(
        (await titles.allTextContents()).filter((title) =>
          /how to/i.test(title),
        ),
      ).toEqual([]);
      await page
        .getByRole("button", { name: /^Pré-visualizar / })
        .first()
        .click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toBeHidden();
    });

    await test.step("6. diets and notifications", async () => {
      await page.goto("/diets");
      await expect(page.getByRole("heading", { name: "Dietas" })).toBeVisible();
      await expect(
        page
          .getByText("Nenhuma ficha ainda")
          .or(page.getByRole("button", { name: /^Mais ações para / }))
          .first(),
      ).toBeVisible();
      const bell = page.getByRole("button", { name: "Notificações" });
      if (!(await bell.isVisible()))
        await page.getByRole("button", { name: "Mais opções" }).click();
      await bell.click();
      await expect(
        page.getByRole("heading", { name: "Notificações" }),
      ).toBeVisible();
      await page.getByRole("button", { name: "Fechar notificações" }).click();
    });

    await test.step("7. sign out returns to /signin", async () => {
      const userMenu = page
        .getByRole("banner")
        .first()
        .getByRole("button")
        .last();
      if (!(await userMenu.isVisible()))
        await page.getByRole("button", { name: "Mais opções" }).click();
      await userMenu.click();
      await page.getByRole("button", { name: "Sair" }).click();
      await expect(page).toHaveURL(/\/signin/);
    });

    expect(problems).toEqual([]);
  });
});
