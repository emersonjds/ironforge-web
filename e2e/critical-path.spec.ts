import { type APIRequestContext, expect, test } from "@playwright/test";

/**
 * The first-day flow across the panel and the API (IRON-23), with new accounts on every run.
 * The student side uses the same HTTP contract as the app. Runs only against a deployed pilot,
 * with PILOT_URL, PILOT_API_URL and PILOT_SIGNUP_PASSWORD set:
 *   npx playwright test e2e/critical-path.spec.ts --project=chromium
 */
const API_URL = process.env.PILOT_API_URL ?? "";
const PASSWORD = process.env.PILOT_SIGNUP_PASSWORD ?? "";
const RUN_ID = Date.now();
const SLUG = `teste-smoke-${RUN_ID}`;
const EXERCISE = `Teste remada ${RUN_ID}`;
const PLAN = `Teste ficha ${RUN_ID}`;
const COACH = "Teste Smoke Personal";
const STUDENT = "Teste Smoke Aluno";
const STUDENT_EMAIL = `teste-aluno-${RUN_ID}@ironforge.test`;
const SETS = [
  { weight: 40, reps: 12 },
  { weight: 45, reps: 10 },
  { weight: 50, reps: 8 },
];

const studentApi = (request: APIRequestContext, accessToken?: string) => {
  const send = async (
    method: "GET" | "POST" | "PATCH",
    path: string,
    data?: Record<string, unknown>,
  ) => {
    const response = await request.fetch(`${API_URL}${path}`, {
      method,
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
      data,
    });
    const body = await response.text();
    expect(response.ok(), `${method} ${path}: ${body}`).toBe(true);
    return JSON.parse(body);
  };
  return {
    get: (path: string) => send("GET", path),
    post: (path: string, data: Record<string, unknown>) =>
      send("POST", path, data),
    patch: (path: string, data: Record<string, unknown>) =>
      send("PATCH", path, data),
  };
};

test("a new coach and a new student complete the first workout", async ({
  page,
  request,
}) => {
  test.skip(
    !process.env.PILOT_URL || !API_URL || !PASSWORD,
    "creates accounts on the pilot",
  );
  test.setTimeout(180_000);

  await test.step("1. the coach signs up and stays signed in", async () => {
    await page.goto("/signup");
    await page.getByLabel("Nome").fill(COACH);
    await page.getByLabel("Endereço da sua página").fill(SLUG);
    await page.getByLabel("E-mail").fill(`${SLUG}@ironforge.test`);
    await page.getByRole("textbox", { name: "Senha" }).fill(PASSWORD);
    await page.getByRole("button", { name: "Criar conta" }).click();
    const dashboard = page.getByRole("heading", { name: "Visão geral" });
    await expect(dashboard).toBeVisible({ timeout: 30_000 });
    await page.reload();
    await expect(dashboard).toBeVisible({ timeout: 30_000 });
  });

  await test.step("2. the coach creates an exercise and a plan", async () => {
    await page.goto("/exercises");
    await page.getByRole("button", { name: "Novo exercício" }).click();
    const form = page.getByRole("dialog");
    await form.getByLabel("Nome").fill(EXERCISE);
    await form.getByLabel("Músculo principal").selectOption("back_lats");
    await form.getByLabel("Equipamento").selectOption("cable");
    await form.getByLabel("Padrão de movimento").selectOption("pull_h");
    await form.locator('button[type="submit"]').click();
    await expect(form).toBeHidden();

    await page.goto("/plans");
    await page.getByRole("link", { name: "Nova ficha" }).first().click();
    await page.getByLabel("Nome da ficha").fill(PLAN);
    await page.getByRole("button", { name: "+ Adicionar exercício" }).click();
    const picker = page.getByRole("button", { name: "Exercício", exact: true });
    await picker.click();
    await page
      .getByRole("searchbox", { name: "Buscar exercício" })
      .fill(EXERCISE);
    await page.getByRole("option", { name: EXERCISE }).click();
    await expect(picker).toHaveText(new RegExp(EXERCISE));
    await page.getByRole("button", { name: "Salvar ficha" }).click();
    await page.waitForURL(
      (url) => url.pathname === "/plans" || url.search.includes("id="),
    );
  });

  const inviteToken =
    await test.step("2b. the coach invites a student", async () => {
      await page.goto("/students");
      await page
        .getByRole("button", { name: "Convidar aluno" })
        .first()
        .click();
      await page.getByRole("button", { name: "Gerar convite" }).click();
      const deepLink = await page
        .getByLabel("Link de convite para copiar")
        .inputValue();
      expect(deepLink).toMatch(/^ironforge:\/\/invite\/.+/);
      return deepLink.replace("ironforge://invite/", "");
    });

  const firstLogin =
    await test.step("3. the student accepts the invite", async () => {
      const visitor = studentApi(request);
      const preview = await visitor.get(`/invites/${inviteToken}`);
      expect(JSON.stringify(preview)).toContain(COACH);
      return visitor.post("/auth/register", {
        profile: "athlete",
        displayName: STUDENT,
        email: STUDENT_EMAIL,
        password: PASSWORD,
        inviteToken,
      });
    });

  await test.step("4a. the coach assigns the plan", async () => {
    await page.goto("/plans");
    await page
      .getByRole("article")
      .filter({ hasText: PLAN })
      .getByRole("button", { name: "Atribuir a um aluno" })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog
      .getByLabel("Aluno", { exact: true })
      .selectOption({ label: STUDENT });
    await dialog.getByRole("button", { name: "Atribuir", exact: true }).click();
    await expect(dialog.getByRole("status")).toContainText(STUDENT);
  });

  const sessionId =
    await test.step("4b. the student trains and finishes", async () => {
      const student = studentApi(request, firstLogin.accessToken);
      const { items } = await student.get("/assignments");
      expect(items).toHaveLength(1);
      const [assignment] = items;
      expect(assignment.name).toBe(PLAN);
      const [day] = assignment.days;
      const [planExercise] = day.exercises;
      const session = await student.post("/sessions", {
        assignedPlanId: assignment.id,
        planDayId: day.id,
        startedAt: new Date().toISOString(),
      });
      for (const [setIndex, set] of SETS.entries()) {
        await student.post(`/sessions/${session.id}/sets`, {
          ...set,
          setIndex,
          exerciseId: planExercise.exerciseId,
          planExerciseId: planExercise.id,
          assignedPlanId: assignment.id,
          completedAt: new Date().toISOString(),
        });
      }
      const finished = await student.patch(`/sessions/${session.id}`, {
        endedAt: new Date().toISOString(),
      });
      expect(finished.endedAt).not.toBeNull();
      return session.id as string;
    });

  await test.step("5. the coach sees the session in the panel", async () => {
    await page.goto("/students");
    await page.getByRole("link", { name: STUDENT, exact: true }).click();
    await page.getByRole("button", { name: "Ver séries" }).first().click();
    for (const { weight, reps } of SETS) {
      await expect(
        page.getByText(new RegExp(`${weight} kg × ${reps} reps`)).first(),
      ).toBeVisible();
    }
  });

  await test.step("6. the history survives a new sign-in", async () => {
    const secondLogin = await studentApi(request).post("/auth/login", {
      email: STUDENT_EMAIL,
      password: PASSWORD,
    });
    const { items } = await studentApi(request, secondLogin.accessToken).get(
      "/sessions",
    );
    expect(items.map((session: { id: string }) => session.id)).toEqual([
      sessionId,
    ]);
  });

  await test.step("7. the public page shows the coach", async () => {
    await page.goto(`/p/${SLUG}`);
    await expect(page.getByRole("heading", { name: COACH })).toBeVisible();
  });
});
