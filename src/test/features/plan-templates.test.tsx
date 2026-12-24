import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Athlete } from "@/entities/athlete";
import type { PlanTemplate } from "@/entities/plan";
import { PlanBuilder, PlansScreen } from "@/features/plans";
import { API_BASE } from "@/shared/lib/api/client";
import {
  createPlanTemplate,
  getPlanTemplate,
  getPlanTemplates,
} from "@/shared/lib/api/plans";
import { resetAthletes, serveAthletes } from "@/shared/lib/msw/handlers";
import {
  resetAssignments,
  resetPlanTemplates,
} from "@/shared/lib/msw/plan-handlers";
import { ToastViewport } from "@/shared/ui/toast";
import { server } from "../msw/server";
import { renderWithProviders, renderWithToasts } from "../test-utils";

function athleteFixture(over: Partial<Athlete> = {}): Athlete {
  return {
    id: "ath_1",
    email: "ana@ironforge.test",
    displayName: "Ana Personal",
    avatarUrl: null,
    status: "active",
    goal: "hypertrophy",
    experienceLevel: "intermediate",
    unitSystem: "kg",
    bodyweightKg: 62,
    restrictions: [],
    startedAt: "2026-05-01T10:00:00.000Z",
    terminatedAt: null,
    phone: null,
    ...over,
  };
}

function mockActiveAthletes(items: Athlete[]) {
  server.use(serveAthletes(items));
}

let mockSearchParamsId: string | null = null;
const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
  useSearchParams: () => ({
    get: (key: string) => (key === "id" ? mockSearchParamsId : null),
  }),
}));

afterEach(() => {
  resetAthletes();
  resetPlanTemplates();
  resetAssignments();
  mockSearchParamsId = null;
  pushMock.mockClear();
});

describe("PlanBuilder (integração MSW)", () => {
  it("pagina as fichas de 50 em 50 com 'Carregar mais'", async () => {
    for (let index = 1; index <= 55; index++)
      await createPlanTemplate({ name: `Ficha ${index}`, weeks: 4 });
    const pages: (string | null)[][] = [];
    server.events.on("request:start", ({ request }) => {
      const params = new URL(request.url).searchParams;
      if (
        request.method === "GET" &&
        new URL(request.url).pathname.endsWith("/plan-templates")
      ) {
        pages.push([params.get("limit"), params.get("offset")]);
      }
    });
    renderWithProviders(<PlansScreen />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Carregar mais" }),
    );

    expect(await screen.findByText("Ficha 55")).toBeInTheDocument();
    expect(screen.getByText("Ficha 1")).toBeInTheDocument();
    expect(screen.getAllByText(/^Ficha \d+$/)).toHaveLength(55);
    expect(
      screen.queryByRole("button", { name: "Carregar mais" }),
    ).not.toBeInTheDocument();
    expect(pages).toEqual([
      ["50", "0"],
      ["50", "50"],
    ]);
    server.events.removeAllListeners();
  });

  it("cria uma ficha nova (POST /plan-templates), mostra um toast e volta para a listagem", async () => {
    renderWithToasts(<PlanBuilder />);

    const addExerciseBtn = await screen.findByRole("button", {
      name: /adicionar exercício/i,
    });
    fireEvent.click(addExerciseBtn);

    fireEvent.click(screen.getByRole("button", { name: "Exercício" }));
    const option = await screen.findByRole("option", {
      name: /agachamento livre/i,
    });
    fireEvent.click(option);

    fireEvent.click(screen.getByRole("button", { name: /salvar ficha/i }));

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/plans"));

    const toastRegion = screen.getByRole("status", { name: "Notificações" });
    expect(within(toastRegion).getByText("Ficha criada.")).toBeInTheDocument();
  });

  it("carrega uma ficha existente para edição (GET /plan-templates/:id), salva (PATCH) e avisa com toast", async () => {
    mockSearchParamsId = "t1";
    renderWithToasts(<PlanBuilder />);

    const nameInput = await screen.findByDisplayValue(/hipertrofia abcd/i);
    fireEvent.change(nameInput, { target: { value: "Hipertrofia ABCD v2" } });

    fireEvent.click(screen.getByRole("button", { name: /salvar ficha/i }));

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/plans"));

    const toastRegion = screen.getByRole("status", { name: "Notificações" });
    expect(
      within(toastRegion).getByText("Ficha atualizada."),
    ).toBeInTheDocument();
  });

  it("mostra erro inline e não navega quando o POST /plan-templates falha", async () => {
    server.use(
      http.post(
        `${API_BASE}/plan-templates`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    renderWithProviders(<PlanBuilder />);

    const addExerciseBtn = await screen.findByRole("button", {
      name: /adicionar exercício/i,
    });
    fireEvent.click(addExerciseBtn);
    fireEvent.click(screen.getByRole("button", { name: "Exercício" }));
    const option = await screen.findByRole("option", {
      name: /agachamento livre/i,
    });
    fireEvent.click(option);

    fireEvent.click(screen.getByRole("button", { name: /salvar ficha/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /não foi possível salvar\. tente novamente\./i,
    );
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("mostra carregamento e depois erro quando a ficha em edição não carrega", async () => {
    mockSearchParamsId = "t1";
    server.use(
      http.get(
        `${API_BASE}/plan-templates/:id`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    renderWithProviders(<PlanBuilder />);

    expect(screen.getByRole("status")).toHaveTextContent("Carregando ficha…");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível carregar esta ficha.",
    );
  });

  it("duplica e remove dias pelo menu de ações, com teclado e mouse", async () => {
    renderWithProviders(<PlanBuilder />);
    const daysBefore = (
      await screen.findAllByRole("region", { name: /dia de treino/i })
    ).length;

    fireEvent.click(
      screen.getAllByRole("button", { name: /adicionar dia de treino/i })[0],
    );
    expect(
      screen.getAllByRole("region", { name: /dia de treino/i }),
    ).toHaveLength(daysBefore + 1);

    fireEvent.click(screen.getAllByRole("button", { name: "Ações do dia" })[0]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Duplicar dia" }));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(
      screen.getAllByRole("region", { name: /dia de treino/i }),
    ).toHaveLength(daysBefore + 2);
    expect(
      screen.getAllByPlaceholderText("Ex.: Peito e tríceps")[1],
    ).toHaveValue(
      `${(screen.getAllByPlaceholderText("Ex.: Peito e tríceps")[0] as HTMLInputElement).value} (cópia)`,
    );

    const trigger = screen.getAllByRole("button", { name: "Ações do dia" })[0];
    fireEvent.click(trigger);
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "Remover dia" }), {
      key: "Escape",
    });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    fireEvent.click(trigger);
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    fireEvent.click(trigger);
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "Duplicar dia" }), {
      key: "Enter",
    });
    expect(
      screen.getAllByRole("region", { name: /dia de treino/i }),
    ).toHaveLength(daysBefore + 3);

    fireEvent.click(trigger);
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "Remover dia" }), {
      key: " ",
    });
    expect(
      screen.getAllByRole("region", { name: /dia de treino/i }),
    ).toHaveLength(daysBefore + 2);

    fireEvent.click(screen.getAllByRole("button", { name: "Ações do dia" })[0]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Remover dia" }));
    expect(
      screen.getAllByRole("region", { name: /dia de treino/i }),
    ).toHaveLength(daysBefore + 1);
  });

  it("o seletor de exercício fecha com Escape e com clique fora", async () => {
    renderWithProviders(<PlanBuilder />);
    fireEvent.click(
      await screen.findByRole("button", { name: /adicionar exercício/i }),
    );
    const trigger = screen.getByRole("button", { name: "Exercício" });

    fireEvent.click(trigger);
    fireEvent.keyDown(await screen.findByPlaceholderText("Buscar exercício…"), {
      key: "Escape",
    });
    expect(
      screen.queryByPlaceholderText("Buscar exercício…"),
    ).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    fireEvent.click(trigger);
    fireEvent.mouseDown(document.body);
    expect(
      screen.queryByPlaceholderText("Buscar exercício…"),
    ).not.toBeInTheDocument();
  });

  it("alterna os dias da semana recorrentes de um dia de treino", async () => {
    renderWithProviders(<PlanBuilder />);
    const weekdays = await screen.findAllByRole("group", {
      name: "Dias da semana recorrentes",
    });
    const friday = within(weekdays[0]).getByRole("button", { name: "Sex" });
    const monday = within(weekdays[0]).getByRole("button", { name: "Seg" });
    const fridayBefore = friday.getAttribute("aria-pressed") === "true";

    fireEvent.click(friday);
    fireEvent.click(monday);
    expect(friday).toHaveAttribute("aria-pressed", String(!fridayBefore));

    fireEvent.click(friday);
    expect(friday).toHaveAttribute("aria-pressed", String(fridayBefore));
  });

  it("o toast de sucesso sobrevive à navegação — o viewport é do layout, não da página", async () => {
    const client = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    const { rerender } = render(
      <QueryClientProvider client={client}>
        <PlanBuilder />
        <ToastViewport />
      </QueryClientProvider>,
    );

    const addExerciseBtn = await screen.findByRole("button", {
      name: /adicionar exercício/i,
    });
    fireEvent.click(addExerciseBtn);
    fireEvent.click(screen.getByRole("button", { name: "Exercício" }));
    const option = await screen.findByRole("option", {
      name: /agachamento livre/i,
    });
    fireEvent.click(option);
    fireEvent.click(screen.getByRole("button", { name: /salvar ficha/i }));

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/plans"));

    rerender(
      <QueryClientProvider client={client}>
        <ToastViewport />
      </QueryClientProvider>,
    );

    const toastRegion = screen.getByRole("status", { name: "Notificações" });
    expect(within(toastRegion).getByText("Ficha criada.")).toBeInTheDocument();
  });
});

describe("PlansScreen — grade", () => {
  it("fills the row with as many plan cards as fit the screen", async () => {
    renderWithProviders(<PlansScreen />);
    const firstCard = (await screen.findAllByRole("article"))[0];
    expect(firstCard.parentElement).toHaveClass(
      "grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))]",
    );
  });
});

describe("PlansScreen — excluir e atribuir a um aluno (integração MSW)", () => {
  async function openDeleteDialog(name: RegExp) {
    const heading = await screen.findByText(name);
    const article = heading.closest("article");
    if (!article) throw new Error("card do template não encontrado");

    fireEvent.click(
      within(article).getByRole("button", { name: /mais ações para/i }),
    );
    fireEvent.click(
      within(article).getByRole("menuitem", { name: /excluir/i }),
    );

    return screen.getByRole("dialog", { name: /excluir ficha/i });
  }

  it("o menu da ficha fecha com Escape (devolvendo o foco) e com clique fora", async () => {
    renderWithProviders(<PlansScreen />);
    const article = (await screen.findByText(/hipertrofia abcd/i)).closest(
      "article",
    );
    if (!article) throw new Error("card do template não encontrado");
    const trigger = within(article).getByRole("button", {
      name: /mais ações para/i,
    });

    fireEvent.click(trigger);
    fireEvent.mouseDown(within(article).getByRole("menu"));
    fireEvent.keyDown(within(article).getByRole("menu"), { key: "Tab" });
    expect(within(article).getByRole("menu")).toBeInTheDocument();
    fireEvent.keyDown(within(article).getByRole("menu"), { key: "Escape" });
    expect(within(article).queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    fireEvent.click(trigger);
    fireEvent.mouseDown(document.body);
    expect(within(article).queryByRole("menu")).not.toBeInTheDocument();
  });

  it("pede confirmação com o nome da ficha em vez de excluir direto", async () => {
    renderWithProviders(<PlansScreen />);

    const dialog = await openDeleteDialog(/hipertrofia abcd/i);

    expect(within(dialog).getByText(/hipertrofia abcd/i)).toBeInTheDocument();
    expect(screen.getAllByText(/hipertrofia abcd/i).length).toBeGreaterThan(1);
  });

  it("cancelar fecha o diálogo e mantém a ficha na lista", async () => {
    renderWithProviders(<PlansScreen />);

    const dialog = await openDeleteDialog(/hipertrofia abcd/i);
    fireEvent.click(within(dialog).getByRole("button", { name: /cancelar/i }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(screen.getByText(/hipertrofia abcd/i)).toBeInTheDocument();
  });

  it("exclui uma ficha (DELETE /plan-templates/:id) após confirmação e mostra um toast", async () => {
    renderWithToasts(<PlansScreen />);

    const dialog = await openDeleteDialog(/hipertrofia abcd/i);
    fireEvent.click(within(dialog).getByRole("button", { name: /^excluir$/i }));

    await waitFor(() => {
      expect(screen.queryByText(/hipertrofia abcd/i)).not.toBeInTheDocument();
    });

    const toastRegion = screen.getByRole("status", { name: "Notificações" });
    expect(
      within(toastRegion).getByText("Ficha excluída."),
    ).toBeInTheDocument();
  });

  it("mostra erro e mantém a ficha quando o DELETE falha", async () => {
    server.use(
      http.delete(`${API_BASE}/plan-templates/:id`, () =>
        HttpResponse.json(
          { message: "Ficha em uso por um aluno" },
          { status: 409 },
        ),
      ),
    );
    renderWithProviders(<PlansScreen />);

    const dialog = await openDeleteDialog(/hipertrofia abcd/i);
    fireEvent.click(within(dialog).getByRole("button", { name: /^excluir$/i }));

    expect(await within(dialog).findByRole("alert")).toBeInTheDocument();
    expect(screen.getAllByText(/hipertrofia abcd/i).length).toBeGreaterThan(0);
  });

  it("atribui a ficha a um único aluno (POST /plan-templates/:id/assign) e mostra um toast", async () => {
    renderWithToasts(<PlansScreen />);

    const heading = await screen.findByText(/full body 3x/i);
    const article = heading.closest("article");
    if (!article) throw new Error("card do template não encontrado");

    fireEvent.click(
      within(article).getByRole("button", { name: /atribuir a um aluno/i }),
    );

    const dialog = screen.getByRole("dialog", { name: /atribuir a um aluno/i });
    const athleteSelect = within(dialog).getByLabelText(
      /^aluno$/i,
    ) as HTMLSelectElement;
    await waitFor(() => expect(athleteSelect).not.toBeDisabled());

    fireEvent.change(athleteSelect, { target: { value: "ath_1" } });
    fireEvent.click(
      within(dialog).getByRole("button", { name: /^atribuir$/i }),
    );

    expect(
      await within(dialog).findByText(/treino atribuído a ana personal/i),
    ).toBeInTheDocument();

    const toastRegion = screen.getByRole("status", { name: "Notificações" });
    expect(
      within(toastRegion).getByText(/treino atribuído a ana personal/i),
    ).toBeInTheDocument();
  });

  it("o seletor de aluno carrega mais páginas e avisa quando a busca não acha ninguém", async () => {
    server.use(
      serveAthletes(
        Array.from({ length: 60 }, (_, index) => {
          const number = String(index + 1).padStart(2, "0");
          return athleteFixture({
            id: `ath_${number}`,
            email: `aluno${number}@ironforge.test`,
            displayName: `Aluno ${number}`,
          });
        }),
      ),
    );
    renderWithToasts(<PlansScreen />);
    const heading = await screen.findByText(/full body 3x/i);
    const article = heading.closest("article");
    if (!article) throw new Error("card do template não encontrado");
    fireEvent.click(
      within(article).getByRole("button", { name: /atribuir a um aluno/i }),
    );
    const dialog = screen.getByRole("dialog", { name: /atribuir a um aluno/i });
    expect(
      await within(dialog).findByRole("option", { name: "Aluno 50" }),
    ).toBeInTheDocument();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Carregar mais" }),
    );
    expect(
      await within(dialog).findByRole("option", { name: "Aluno 60" }),
    ).toBeInTheDocument();

    fireEvent.change(within(dialog).getByLabelText("Buscar aluno"), {
      target: { value: "zzz" },
    });
    expect(
      await within(dialog).findByText("Nenhum aluno encontrado."),
    ).toBeInTheDocument();
  });

  it("Enter na busca não envia e o aluno escolhido sai quando some das opções", async () => {
    mockActiveAthletes([
      athleteFixture(),
      athleteFixture({
        id: "ath_3",
        email: "carla@ironforge.test",
        displayName: "Carla Inácio",
      }),
    ]);
    const posts: string[] = [];
    server.events.on("request:start", ({ request }) => {
      if (request.method === "POST") posts.push(request.url);
    });
    renderWithToasts(<PlansScreen />);
    const heading = await screen.findByText(/full body 3x/i);
    const article = heading.closest("article");
    if (!article) throw new Error("card do template não encontrado");
    fireEvent.click(
      within(article).getByRole("button", { name: /atribuir a um aluno/i }),
    );
    const dialog = screen.getByRole("dialog", { name: /atribuir a um aluno/i });
    await within(dialog).findByRole("option", { name: "Ana Personal" });
    fireEvent.change(within(dialog).getByLabelText(/^aluno$/i), {
      target: { value: "ath_1" },
    });

    const search = within(dialog).getByLabelText("Buscar aluno");
    expect(search).toHaveAttribute("maxlength", "100");
    fireEvent.change(search, { target: { value: "carla" } });
    expect(fireEvent.keyDown(search, { key: "Enter" })).toBe(false);
    await waitFor(() =>
      expect(
        within(dialog).queryByRole("option", { name: "Ana Personal" }),
      ).not.toBeInTheDocument(),
    );

    fireEvent.click(
      within(dialog).getByRole("button", { name: /^atribuir$/i }),
    );
    expect(
      await within(dialog).findByText("Selecione um aluno"),
    ).toBeInTheDocument();
    expect(posts).toEqual([]);
    server.events.removeAllListeners();
  });

  it("falha no 'Carregar mais' das fichas mantém as fichas carregadas", async () => {
    for (let index = 1; index <= 55; index++)
      await createPlanTemplate({ name: `Ficha ${index}`, weeks: 4 });
    let failNext = true;
    server.use(
      http.get(`${API_BASE}/plan-templates`, ({ request }) => {
        if (
          new URL(request.url).searchParams.get("offset") !== "50" ||
          !failNext
        )
          return;
        failNext = false;
        return new HttpResponse(null, { status: 500 });
      }),
    );
    renderWithProviders(<PlansScreen />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Carregar mais" }),
    );

    expect(
      await screen.findByText("Não foi possível carregar mais."),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/^Ficha \d+$/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByText("Ficha 55")).toBeInTheDocument();
  });

  it("o seletor de aluno da atribuição busca no servidor", async () => {
    mockActiveAthletes([
      athleteFixture(),
      athleteFixture({
        id: "ath_3",
        email: "carla@ironforge.test",
        displayName: "Carla Inácio",
      }),
    ]);
    const queries: (string | null)[] = [];
    server.events.on("request:start", ({ request }) => {
      if (request.url.includes("/athletes"))
        queries.push(new URL(request.url).searchParams.get("q"));
    });
    renderWithToasts(<PlansScreen />);
    const heading = await screen.findByText(/full body 3x/i);
    const article = heading.closest("article");
    if (!article) throw new Error("card do template não encontrado");
    fireEvent.click(
      within(article).getByRole("button", { name: /atribuir a um aluno/i }),
    );

    const dialog = screen.getByRole("dialog", { name: /atribuir a um aluno/i });
    expect(
      await within(dialog).findByRole("option", { name: "Ana Personal" }),
    ).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText("Buscar aluno"), {
      target: { value: "carla" },
    });

    await waitFor(() =>
      expect(
        within(dialog).queryByRole("option", { name: "Ana Personal" }),
      ).not.toBeInTheDocument(),
    );
    expect(
      await within(dialog).findByRole("option", { name: "Carla Inácio" }),
    ).toBeInTheDocument();
    expect(queries).toContain("carla");
    server.events.removeAllListeners();
  });

  it("mostra erro inline (sem interpolar a resposta da API) quando o aluno já possui plano ativo (422 em /assign)", async () => {
    mockActiveAthletes([
      athleteFixture(),
      athleteFixture({
        id: "ath_3",
        email: "carla@ironforge.test",
        displayName: "Carla Inácio",
        goal: "cutting",
      }),
    ]);
    renderWithProviders(<PlansScreen />);

    const heading = await screen.findByText(/full body 3x/i);
    const article = heading.closest("article");
    if (!article) throw new Error("card do template não encontrado");

    fireEvent.click(
      within(article).getByRole("button", { name: /atribuir a um aluno/i }),
    );

    const dialog = screen.getByRole("dialog", { name: /atribuir a um aluno/i });
    const athleteSelect = within(dialog).getByLabelText(
      /^aluno$/i,
    ) as HTMLSelectElement;
    await waitFor(() => expect(athleteSelect).not.toBeDisabled());

    fireEvent.change(athleteSelect, { target: { value: "ath_3" } });
    fireEvent.click(
      within(dialog).getByRole("button", { name: /^atribuir$/i }),
    );

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      /este aluno já possui um plano ativo\./i,
    );
  });

  it("mostra erro genérico inline quando /assign falha por outro motivo (500)", async () => {
    server.use(
      http.post(
        `${API_BASE}/plan-templates/:id/assign`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    renderWithProviders(<PlansScreen />);

    const heading = await screen.findByText(/full body 3x/i);
    const article = heading.closest("article");
    if (!article) throw new Error("card do template não encontrado");

    fireEvent.click(
      within(article).getByRole("button", { name: /atribuir a um aluno/i }),
    );

    const dialog = screen.getByRole("dialog", { name: /atribuir a um aluno/i });
    const athleteSelect = within(dialog).getByLabelText(
      /^aluno$/i,
    ) as HTMLSelectElement;
    await waitFor(() => expect(athleteSelect).not.toBeDisabled());

    fireEvent.change(athleteSelect, { target: { value: "ath_1" } });
    fireEvent.click(
      within(dialog).getByRole("button", { name: /^atribuir$/i }),
    );

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      /não foi possível atribuir\. tente novamente\./i,
    );
  });
});

describe("PlansScreen — duplicar ficha (integração MSW)", () => {
  async function duplicateFromMenu(name: RegExp) {
    const article = (await screen.findByText(name)).closest("article");
    if (!article) throw new Error("card do template não encontrado");
    fireEvent.click(
      within(article).getByRole("button", { name: /mais ações para/i }),
    );
    fireEvent.click(
      within(article).getByRole("menuitem", { name: "Duplicar ficha" }),
    );
    return article;
  }

  const dayShape = (day: PlanTemplate["days"][number]) => ({
    slotLabel: day.slotLabel,
    name: day.name,
    exercises: day.exercises.map((exercise) => ({
      exerciseId: exercise.exerciseId,
      targetSets: exercise.targetSets,
      repRangeMin: exercise.repRangeMin,
      repRangeMax: exercise.repRangeMax,
      coachNote: exercise.coachNote,
    })),
  });

  it("cria uma cópia '<nome> (cópia)' com os mesmos dias e abre o editor da cópia", async () => {
    renderWithProviders(<PlansScreen />);
    await duplicateFromMenu(/hipertrofia abcd/i);

    await waitFor(() => expect(pushMock).toHaveBeenCalledTimes(1));
    const target = String(pushMock.mock.calls[0]?.[0]);
    expect(target).toMatch(/^\/plans\/builder\?id=/);
    const copyId = new URLSearchParams(target.split("?")[1]).get("id") ?? "";

    const original = (await getPlanTemplates()).items.find(
      (template) => template.name === "Hipertrofia ABCD — Intermediário",
    );
    if (!original) throw new Error("ficha original não encontrada");
    const copy = await getPlanTemplate(copyId);

    expect(copy.id).not.toBe(original.id);
    expect(copy.name).toBe("Hipertrofia ABCD — Intermediário (cópia)");
    expect(copy.weeks).toBe(original.weeks);
    expect(copy.targetGoal).toBe(original.targetGoal);
    expect(copy.targetLevel).toBe(original.targetLevel);
    expect(copy.days.length).toBeGreaterThan(0);
    expect(copy.days.map(dayShape)).toEqual(original.days.map(dayShape));
  });

  it("mostra erro inline fixo (sem texto do servidor) e não navega quando a cópia falha", async () => {
    server.use(
      http.post(`${API_BASE}/plan-templates`, () =>
        HttpResponse.json({ message: "Falha interna X" }, { status: 500 }),
      ),
    );
    renderWithProviders(<PlansScreen />);
    const article = await duplicateFromMenu(/hipertrofia abcd/i);

    expect(
      await within(article).findByText(
        "Não foi possível duplicar a ficha. Tente de novo.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/falha interna x/i)).not.toBeInTheDocument();
    expect(pushMock).not.toHaveBeenCalled();
  });
});
