import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, describe, expect, it } from "vitest";
import { DietsScreen } from "@/features/diets";
import { API_BASE } from "@/shared/lib/api/client";
import {
  resetAthleteDiets,
  resetDietTemplates,
} from "@/shared/lib/msw/diet-handlers";
import {
  makeAthlete,
  resetAthletes,
  serveAthletes,
} from "@/shared/lib/msw/handlers";
import { server } from "../msw/server";
import { renderWithProviders, renderWithToasts } from "../test-utils";

afterEach(() => {
  resetAthletes();
  resetDietTemplates();
  resetAthleteDiets();
});

/** Por padrão só Ana (ath_1) está ativa — carla (ath_3) entra ativa aqui para exercitar o 422 de /assign. */
function mockActiveAthletesWithCarla() {
  server.use(
    serveAthletes([
      makeAthlete(),
      makeAthlete({
        id: "ath_3",
        email: "carla@ironforge.test",
        displayName: "Carla Inácio",
        goal: "cutting",
      }),
    ]),
  );
}

function findCard(name: RegExp) {
  const heading = screen.getByText(name);
  const article = heading.closest("article");
  if (!article) throw new Error("card da ficha não encontrado");
  return article;
}

describe("DietsScreen (integração MSW)", () => {
  it("lista as fichas de dieta (GET /diet-templates)", async () => {
    renderWithProviders(<DietsScreen />);

    await screen.findByText("Cutting — 2200 kcal");
    expect(screen.getByText("Bulking — 3200 kcal")).toBeInTheDocument();
  });

  it("cria uma ficha nova (POST /diet-templates) e mostra um toast", async () => {
    renderWithToasts(<DietsScreen />);
    await screen.findByText("Cutting — 2200 kcal");

    fireEvent.click(screen.getByRole("button", { name: /nova ficha/i }));

    const dialog = await screen.findByRole("dialog", {
      name: /nova ficha de dieta/i,
    });
    fireEvent.change(within(dialog).getByLabelText(/nome da ficha/i), {
      target: { value: "Manutenção — 2800 kcal" },
    });
    fireEvent.change(within(dialog).getByLabelText(/^dieta$/i), {
      target: { value: "Café: ovos\nAlmoço: frango" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /^salvar$/i }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await screen.findByText("Manutenção — 2800 kcal");

    const toastRegion = screen.getByRole("status", { name: "Notificações" });
    expect(within(toastRegion).getByText("Ficha criada.")).toBeInTheDocument();
  });

  it("edita uma ficha existente (PATCH /diet-templates/:id)", async () => {
    renderWithToasts(<DietsScreen />);
    await screen.findByText("Cutting — 2200 kcal");

    const article = findCard(/cutting — 2200 kcal/i);
    fireEvent.click(
      within(article).getByRole("button", { name: /mais ações para/i }),
    );
    fireEvent.click(within(article).getByRole("button", { name: /^editar$/i }));

    const dialog = await screen.findByRole("dialog", {
      name: /editar ficha de dieta/i,
    });
    fireEvent.change(within(dialog).getByLabelText(/nome da ficha/i), {
      target: { value: "Cutting — 2000 kcal" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /^salvar$/i }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await screen.findByText("Cutting — 2000 kcal");

    const toastRegion = screen.getByRole("status", { name: "Notificações" });
    expect(
      within(toastRegion).getByText("Ficha atualizada."),
    ).toBeInTheDocument();
  });

  it("pede confirmação com o nome da ficha em vez de excluir direto", async () => {
    renderWithProviders(<DietsScreen />);
    await screen.findByText("Cutting — 2200 kcal");

    const article = findCard(/cutting — 2200 kcal/i);
    fireEvent.click(
      within(article).getByRole("button", { name: /mais ações para/i }),
    );
    fireEvent.click(
      within(article).getByRole("button", { name: /^excluir$/i }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: /excluir ficha/i,
    });
    expect(
      within(dialog).getByText(/cutting — 2200 kcal/i),
    ).toBeInTheDocument();
  });

  it("exclui uma ficha (DELETE /diet-templates/:id) após confirmação e mostra um toast", async () => {
    renderWithToasts(<DietsScreen />);
    await screen.findByText("Cutting — 2200 kcal");

    const article = findCard(/cutting — 2200 kcal/i);
    fireEvent.click(
      within(article).getByRole("button", { name: /mais ações para/i }),
    );
    fireEvent.click(
      within(article).getByRole("button", { name: /^excluir$/i }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: /excluir ficha/i,
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /^excluir$/i }));

    await waitFor(() =>
      expect(
        screen.queryByText(/cutting — 2200 kcal/i),
      ).not.toBeInTheDocument(),
    );

    const toastRegion = screen.getByRole("status", { name: "Notificações" });
    expect(
      within(toastRegion).getByText("Ficha excluída."),
    ).toBeInTheDocument();
  });

  it("atribui a ficha a um único aluno (POST /diet-templates/:id/assign) e mostra um toast", async () => {
    renderWithToasts(<DietsScreen />);
    await screen.findByText("Cutting — 2200 kcal");

    const article = findCard(/cutting — 2200 kcal/i);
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
      await within(dialog).findByText(/dieta atribuída a ana personal/i),
    ).toBeInTheDocument();

    const toastRegion = screen.getByRole("status", { name: "Notificações" });
    expect(
      within(toastRegion).getByText(/dieta atribuída a ana personal/i),
    ).toBeInTheDocument();
  });

  it("o seletor de aluno carrega mais páginas e avisa quando a busca não acha ninguém", async () => {
    server.use(
      serveAthletes(
        Array.from({ length: 60 }, (_, index) => {
          const number = String(index + 1).padStart(2, "0");
          return makeAthlete({
            id: `ath_${number}`,
            email: `aluno${number}@ironforge.test`,
            displayName: `Aluno ${number}`,
          });
        }),
      ),
    );
    renderWithToasts(<DietsScreen />);
    await screen.findByText("Cutting — 2200 kcal");
    fireEvent.click(
      within(findCard(/cutting — 2200 kcal/i)).getByRole("button", {
        name: /atribuir a um aluno/i,
      }),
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
    mockActiveAthletesWithCarla();
    const posts: string[] = [];
    server.events.on("request:start", ({ request }) => {
      if (request.method === "POST") posts.push(request.url);
    });
    renderWithToasts(<DietsScreen />);
    await screen.findByText("Cutting — 2200 kcal");
    fireEvent.click(
      within(findCard(/cutting — 2200 kcal/i)).getByRole("button", {
        name: /atribuir a um aluno/i,
      }),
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

  it("a turma mostra 'Selecionar N de total' e a seleção sobrevive à busca", async () => {
    server.use(
      serveAthletes(
        Array.from({ length: 60 }, (_, index) => {
          const number = String(index + 1).padStart(2, "0");
          return makeAthlete({
            id: `ath_${number}`,
            email: `aluno${number}@ironforge.test`,
            displayName: `Aluno ${number}`,
          });
        }),
      ),
    );
    renderWithToasts(<DietsScreen />);
    await screen.findByText("Cutting — 2200 kcal");
    fireEvent.click(
      within(findCard(/cutting — 2200 kcal/i)).getByRole("button", {
        name: /enviar p\/ turma/i,
      }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: /enviar p\/ turma/i,
    });

    fireEvent.click(
      await within(dialog).findByRole("button", {
        name: "Selecionar 50 de 60",
      }),
    );
    expect(
      within(dialog).getByText("50 alunos selecionados"),
    ).toBeInTheDocument();
    const search = within(dialog).getByLabelText("Buscar aluno por nome");
    expect(search).toHaveAttribute("maxlength", "100");

    fireEvent.change(search, { target: { value: "aluno 01" } });
    await waitFor(() =>
      expect(within(dialog).queryByText("Aluno 02")).not.toBeInTheDocument(),
    );
    fireEvent.click(
      await within(dialog).findByRole("button", { name: "Limpar" }),
    );
    expect(
      within(dialog).getByText("49 alunos selecionados"),
    ).toBeInTheDocument();
  });

  it("o seletor de aluno da atribuição busca no servidor", async () => {
    mockActiveAthletesWithCarla();
    const queries: (string | null)[] = [];
    server.events.on("request:start", ({ request }) => {
      if (request.url.includes("/athletes"))
        queries.push(new URL(request.url).searchParams.get("q"));
    });
    renderWithToasts(<DietsScreen />);
    await screen.findByText("Cutting — 2200 kcal");
    fireEvent.click(
      within(findCard(/cutting — 2200 kcal/i)).getByRole("button", {
        name: /atribuir a um aluno/i,
      }),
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

  it("mostra erro inline quando /assign falha (422)", async () => {
    mockActiveAthletesWithCarla();
    renderWithProviders(<DietsScreen />);
    await screen.findByText("Cutting — 2200 kcal");

    const article = findCard(/cutting — 2200 kcal/i);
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
      /não foi possível atribuir a este aluno\./i,
    );
  });

  it("envia a ficha para uma turma (POST /diet-templates/:id/bulk-assign) e mostra um toast", async () => {
    renderWithToasts(<DietsScreen />);
    await screen.findByText("Cutting — 2200 kcal");

    const article = findCard(/cutting — 2200 kcal/i);
    fireEvent.click(
      within(article).getByRole("button", { name: /enviar p\/ turma/i }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: /enviar p\/ turma/i,
    });
    await within(dialog).findByText(/ana personal/i);
    fireEvent.click(
      within(dialog).getByRole("button", { name: /selecionar todos/i }),
    );
    fireEvent.click(within(dialog).getByRole("button", { name: /^enviar$/i }));

    expect(
      await within(dialog).findByText(/aluno recebeu a dieta\./i),
    ).toBeInTheDocument();
    fireEvent.click(
      within(dialog).getByRole("button", { name: /^concluir$/i }),
    );

    const toastRegion = screen.getByRole("status", { name: "Notificações" });
    expect(
      within(toastRegion).getByText("Aluno recebeu a dieta."),
    ).toBeInTheDocument();
  });

  it("mostra erro com retry quando GET /diet-templates falha", async () => {
    server.use(
      http.get(
        `${API_BASE}/diet-templates`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    renderWithProviders(<DietsScreen />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /não foi possível carregar suas fichas\./i,
    );

    server.resetHandlers();
    fireEvent.click(screen.getByRole("button", { name: /tentar de novo/i }));

    await screen.findByText("Cutting — 2200 kcal");
  });
});
