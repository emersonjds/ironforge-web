import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";
import { API_BASE } from "@/shared/lib/api/client";
import { PlanBuilder, PlansScreen } from "@/features/plans";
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
  it("cria uma ficha nova (POST /plan-templates) e volta para a listagem", async () => {
    renderWithProviders(<PlanBuilder />);

    const addExerciseBtn = await screen.findByRole("button", { name: /adicionar exercício/i });
    fireEvent.click(addExerciseBtn);

    fireEvent.click(screen.getByRole("button", { name: "Exercício" }));
    const option = await screen.findByRole("option", { name: /agachamento livre/i });
    fireEvent.click(option);

    fireEvent.click(screen.getByRole("button", { name: /salvar ficha/i }));

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/plans"));
  });

  it("carrega uma ficha existente para edição (GET /plan-templates/:id) e salva (PATCH)", async () => {
    mockSearchParamsId = "t1";
    renderWithProviders(<PlanBuilder />);

    const nameInput = await screen.findByDisplayValue(/hipertrofia abcd/i);
    fireEvent.change(nameInput, { target: { value: "Hipertrofia ABCD v2" } });

    fireEvent.click(screen.getByRole("button", { name: /salvar ficha/i }));

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/plans"));
  });
});

describe("PlansScreen — excluir e atribuir a um aluno (integração MSW)", () => {
  it("exclui uma ficha (DELETE /plan-templates/:id) após confirmação", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    renderWithProviders(<PlansScreen />);

    const heading = await screen.findByText(/hipertrofia abcd/i);
    const article = heading.closest("article");
    if (!article) throw new Error("card do template não encontrado");

    fireEvent.click(within(article).getByRole("button", { name: /mais ações para/i }));
    fireEvent.click(within(article).getByRole("menuitem", { name: /excluir/i }));

    await waitFor(() => {
      expect(screen.queryByText(/hipertrofia abcd/i)).not.toBeInTheDocument();
    });
  });

  it("atribui a ficha a um único aluno (POST /plan-templates/:id/assign)", async () => {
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

    await screen.findByText(/treino atribuído a ana personal/i);
  });

  it("mostra erro quando o aluno já possui plano ativo (422 em /assign)", async () => {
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

    await screen.findByText(/aluno já possui plano ativo/i);
  });
});
