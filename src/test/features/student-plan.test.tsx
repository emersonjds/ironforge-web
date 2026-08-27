import { afterEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";
import { API_BASE } from "@/shared/lib/api/client";
import { StudentsScreen } from "@/features/students";
import { resetAthletes } from "@/shared/lib/msw/handlers";
import { resetPlanTemplates, resetAssignments } from "@/shared/lib/msw/plan-handlers";

afterEach(() => {
  resetAthletes();
  resetPlanTemplates();
  resetAssignments();
});

async function openDrawer() {
  renderWithProviders(<StudentsScreen />);
  await screen.findByText("Ana Personal");
  fireEvent.click(screen.getByRole("button", { name: "Ana Personal" }));
  await screen.findByRole("dialog", { name: /perfil do aluno/i });
}

describe("Plano do aluno no drawer (integração MSW)", () => {
  it("mostra o plano atual do aluno (GET /assignments?athleteId=)", async () => {
    await openDrawer();

    await screen.findByText("Hipertrofia ABCD — Intermediário");
    expect(screen.getByText("Ativo")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /trocar plano/i })).toBeInTheDocument();
  });

  it("troca o plano do aluno (assign + arquiva o anterior) sem empilhar atribuições", async () => {
    await openDrawer();
    await screen.findByText("Hipertrofia ABCD — Intermediário");

    fireEvent.click(screen.getByRole("button", { name: /trocar plano/i }));

    const dialog = await screen.findByRole("dialog", { name: /trocar plano/i });
    await within(dialog).findByRole("option", { name: /full body 3x/i });
    fireEvent.change(within(dialog).getByLabelText(/nova ficha/i), { target: { value: "t2" } });
    fireEvent.click(within(dialog).getByRole("button", { name: /^trocar plano$/i }));

    await within(dialog).findByText(/plano trocado com sucesso/i);
    fireEvent.click(within(dialog).getByRole("button", { name: /concluir/i }));

    await waitFor(() => {
      expect(screen.getByText("Full Body 3x — Iniciante")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText(/histórico de planos/i));
    expect(screen.getByText(/hipertrofia abcd — intermediário/i)).toBeInTheDocument();
    expect(screen.getByText("Arquivado")).toBeInTheDocument();
  });

  it("pede confirmação antes de cancelar e preserva o histórico de treino", async () => {
    await openDrawer();
    await screen.findByText("Hipertrofia ABCD — Intermediário");

    fireEvent.click(screen.getByRole("button", { name: /cancelar plano hipertrofia abcd/i }));

    const heading = await screen.findByRole("heading", { name: /cancelar plano/i });
    expect(heading).toBeInTheDocument();
    expect(screen.getByText(/histórico de treinos já registrados.*não é apagado/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^cancelar plano$/i }));

    await waitFor(() => {
      expect(screen.getByText(/nenhum plano atribuído a este aluno/i)).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: /atribuir plano/i })).toBeInTheDocument();
  });

  it("cancelar a confirmação mantém o plano atribuído", async () => {
    await openDrawer();
    await screen.findByText("Hipertrofia ABCD — Intermediário");

    fireEvent.click(screen.getByRole("button", { name: /cancelar plano hipertrofia abcd/i }));
    await screen.findByRole("heading", { name: /cancelar plano/i });

    fireEvent.click(screen.getByRole("button", { name: /voltar/i }));

    expect(screen.queryByRole("heading", { name: /cancelar plano/i })).not.toBeInTheDocument();
    expect(screen.getByText("Hipertrofia ABCD — Intermediário")).toBeInTheDocument();
  });

  it("mostra erro com retry quando GET /assignments falha", async () => {
    server.use(http.get(`${API_BASE}/assignments`, () => new HttpResponse(null, { status: 500 })));
    await openDrawer();

    expect(await screen.findByRole("alert")).toHaveTextContent(/não foi possível carregar o plano/i);

    server.resetHandlers();
    fireEvent.click(screen.getByRole("button", { name: /tentar de novo/i }));

    await screen.findByText("Hipertrofia ABCD — Intermediário");
  });
});
