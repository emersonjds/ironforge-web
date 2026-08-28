import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "../msw/server";
import { renderWithProviders, renderWithToasts } from "../test-utils";
import { API_BASE } from "@/shared/lib/api/client";
import { PlanBuilder, PlansScreen } from "@/features/plans";
import { ToastViewport } from "@/shared/ui/toast";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { resetAthletes } from "@/shared/lib/msw/handlers";
import { resetPlanTemplates, resetAssignments } from "@/shared/lib/msw/plan-handlers";
import type { Athlete } from "@/entities/athlete";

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
    ...over,
  };
}

function mockActiveAthletes(items: Athlete[]) {
  server.use(http.get(`${API_BASE}/athletes`, () => HttpResponse.json(items)));
}

let mockSearchParamsId: string | null = null;
const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
  useSearchParams: () => ({ get: (key: string) => (key === "id" ? mockSearchParamsId : null) }),
}));

afterEach(() => {
  resetAthletes();
  resetPlanTemplates();
  resetAssignments();
  mockSearchParamsId = null;
  pushMock.mockClear();
});

describe("PlanBuilder (integração MSW)", () => {
  it("cria uma ficha nova (POST /plan-templates), mostra um toast e volta para a listagem", async () => {
    renderWithToasts(<PlanBuilder />);

    const addExerciseBtn = await screen.findByRole("button", { name: /adicionar exercício/i });
    fireEvent.click(addExerciseBtn);

    fireEvent.click(screen.getByRole("button", { name: "Exercício" }));
    const option = await screen.findByRole("option", { name: /agachamento livre/i });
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
    expect(within(toastRegion).getByText("Ficha atualizada.")).toBeInTheDocument();
  });

  it("mostra erro inline e não navega quando o POST /plan-templates falha", async () => {
    server.use(http.post(`${API_BASE}/plan-templates`, () => new HttpResponse(null, { status: 500 })));
    renderWithProviders(<PlanBuilder />);

    const addExerciseBtn = await screen.findByRole("button", { name: /adicionar exercício/i });
    fireEvent.click(addExerciseBtn);
    fireEvent.click(screen.getByRole("button", { name: "Exercício" }));
    const option = await screen.findByRole("option", { name: /agachamento livre/i });
    fireEvent.click(option);

    fireEvent.click(screen.getByRole("button", { name: /salvar ficha/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/não foi possível salvar\. tente novamente\./i);
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("o toast de sucesso sobrevive à navegação — o viewport é do layout, não da página", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    const { rerender } = render(
      <QueryClientProvider client={client}>
        <PlanBuilder />
        <ToastViewport />
      </QueryClientProvider>,
    );

    const addExerciseBtn = await screen.findByRole("button", { name: /adicionar exercício/i });
    fireEvent.click(addExerciseBtn);
    fireEvent.click(screen.getByRole("button", { name: "Exercício" }));
    const option = await screen.findByRole("option", { name: /agachamento livre/i });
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

describe("PlansScreen — excluir e atribuir a um aluno (integração MSW)", () => {
  async function openDeleteDialog(name: RegExp) {
    const heading = await screen.findByText(name);
    const article = heading.closest("article");
    if (!article) throw new Error("card do template não encontrado");

    fireEvent.click(within(article).getByRole("button", { name: /mais ações para/i }));
    fireEvent.click(within(article).getByRole("menuitem", { name: /excluir/i }));

    return screen.getByRole("dialog", { name: /excluir ficha/i });
  }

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

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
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
    expect(within(toastRegion).getByText("Ficha excluída.")).toBeInTheDocument();
  });

  it("mostra erro e mantém a ficha quando o DELETE falha", async () => {
    server.use(
      http.delete(`${API_BASE}/plan-templates/:id`, () =>
        HttpResponse.json({ message: "Ficha em uso por um aluno" }, { status: 409 }),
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

    fireEvent.click(within(article).getByRole("button", { name: /atribuir a um aluno/i }));

    const dialog = screen.getByRole("dialog", { name: /atribuir a um aluno/i });
    const athleteSelect = within(dialog).getByLabelText(/^aluno$/i) as HTMLSelectElement;
    await waitFor(() => expect(athleteSelect).not.toBeDisabled());

    fireEvent.change(athleteSelect, { target: { value: "ath_1" } });
    fireEvent.click(within(dialog).getByRole("button", { name: /^atribuir$/i }));

    expect(await within(dialog).findByText(/treino atribuído a ana personal/i)).toBeInTheDocument();

    const toastRegion = screen.getByRole("status", { name: "Notificações" });
    expect(within(toastRegion).getByText(/treino atribuído a ana personal/i)).toBeInTheDocument();
  });

  it("mostra erro inline (sem interpolar a resposta da API) quando o aluno já possui plano ativo (422 em /assign)", async () => {
    mockActiveAthletes([
      athleteFixture(),
      athleteFixture({ id: "ath_3", email: "carla@ironforge.test", displayName: "Carla Inácio", goal: "cutting" }),
    ]);
    renderWithProviders(<PlansScreen />);

    const heading = await screen.findByText(/full body 3x/i);
    const article = heading.closest("article");
    if (!article) throw new Error("card do template não encontrado");

    fireEvent.click(within(article).getByRole("button", { name: /atribuir a um aluno/i }));

    const dialog = screen.getByRole("dialog", { name: /atribuir a um aluno/i });
    const athleteSelect = within(dialog).getByLabelText(/^aluno$/i) as HTMLSelectElement;
    await waitFor(() => expect(athleteSelect).not.toBeDisabled());

    fireEvent.change(athleteSelect, { target: { value: "ath_3" } });
    fireEvent.click(within(dialog).getByRole("button", { name: /^atribuir$/i }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      /este aluno já possui um plano ativo\./i,
    );
  });

  it("mostra erro genérico inline quando /assign falha por outro motivo (500)", async () => {
    server.use(http.post(`${API_BASE}/plan-templates/:id/assign`, () => new HttpResponse(null, { status: 500 })));
    renderWithProviders(<PlansScreen />);

    const heading = await screen.findByText(/full body 3x/i);
    const article = heading.closest("article");
    if (!article) throw new Error("card do template não encontrado");

    fireEvent.click(within(article).getByRole("button", { name: /atribuir a um aluno/i }));

    const dialog = screen.getByRole("dialog", { name: /atribuir a um aluno/i });
    const athleteSelect = within(dialog).getByLabelText(/^aluno$/i) as HTMLSelectElement;
    await waitFor(() => expect(athleteSelect).not.toBeDisabled());

    fireEvent.change(athleteSelect, { target: { value: "ath_1" } });
    fireEvent.click(within(dialog).getByRole("button", { name: /^atribuir$/i }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      /não foi possível atribuir\. tente novamente\./i,
    );
  });
});
