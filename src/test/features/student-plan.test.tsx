import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StudentProfileScreen } from "@/features/students";
import { API_BASE } from "@/shared/lib/api/client";
import { resetAthletes } from "@/shared/lib/msw/handlers";
import {
  resetAssignments,
  resetPlanTemplates,
} from "@/shared/lib/msw/plan-handlers";
import { server } from "../msw/server";
import { renderWithProviders, renderWithToasts } from "../test-utils";

const ATHLETE_ID = "ath_1";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  useSearchParams: () => ({ get: () => null }),
}));

afterEach(() => {
  resetAthletes();
  resetPlanTemplates();
  resetAssignments();
});

async function openStudentPage(
  render: typeof renderWithProviders = renderWithProviders,
) {
  render(<StudentProfileScreen athleteId={ATHLETE_ID} />);
  await screen.findByText("Ana Personal");
  await screen.findByText("Plano atual");
}

describe("Plano do aluno na página do aluno (integração MSW)", () => {
  it("mostra o plano atual do aluno (GET /assignments?athleteId=)", async () => {
    await openStudentPage();

    await screen.findByText("Hipertrofia ABCD — Intermediário");
    expect(screen.getByText("Ativo")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /trocar plano/i }),
    ).toBeInTheDocument();
  });

  it("troca o plano do aluno (assign + arquiva o anterior), fecha a modal sozinha e avisa com toast", async () => {
    await openStudentPage(renderWithToasts);
    await screen.findByText("Hipertrofia ABCD — Intermediário");

    fireEvent.click(screen.getByRole("button", { name: /trocar plano/i }));

    const dialog = await screen.findByRole("dialog", { name: /trocar plano/i });
    await within(dialog).findByRole("option", { name: /full body 3x/i });
    fireEvent.change(within(dialog).getByLabelText(/nova ficha/i), {
      target: { value: "t2" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: /^trocar plano$/i }),
    );

    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", { name: /trocar plano/i }),
      ).not.toBeInTheDocument();
    });

    const toastRegion = screen.getByRole("status", { name: "Notificações" });
    expect(within(toastRegion).getByText("Plano trocado.")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("Full Body 3x — Iniciante")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText(/histórico de planos/i));
    expect(
      screen.getByText(/hipertrofia abcd — intermediário/i),
    ).toBeInTheDocument();
    expect(screen.getByText("Arquivado")).toBeInTheDocument();
  });

  it("pede confirmação antes de cancelar, preserva o histórico de treino e avisa com toast", async () => {
    await openStudentPage(renderWithToasts);
    await screen.findByText("Hipertrofia ABCD — Intermediário");

    fireEvent.click(
      screen.getByRole("button", { name: /cancelar plano hipertrofia abcd/i }),
    );

    const heading = await screen.findByRole("heading", {
      name: /cancelar plano/i,
    });
    expect(heading).toBeInTheDocument();
    expect(
      screen.getByText(/histórico de treinos já registrados.*não é apagado/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^cancelar plano$/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/nenhum plano atribuído a este aluno/i),
      ).toBeInTheDocument();
    });
    expect(
      screen.getByRole("button", { name: /atribuir plano/i }),
    ).toBeInTheDocument();

    const toastRegion = screen.getByRole("status", { name: "Notificações" });
    expect(
      within(toastRegion).getByText("Plano cancelado."),
    ).toBeInTheDocument();
  });

  it("mostra erro inline e mantém a modal aberta quando o cancelamento falha", async () => {
    server.use(
      http.delete(
        `${API_BASE}/assignments/:id`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    await openStudentPage();
    await screen.findByText("Hipertrofia ABCD — Intermediário");

    fireEvent.click(
      screen.getByRole("button", { name: /cancelar plano hipertrofia abcd/i }),
    );
    const heading = await screen.findByRole("heading", {
      name: /cancelar plano/i,
    });

    fireEvent.click(screen.getByRole("button", { name: /^cancelar plano$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /não foi possível cancelar\. tente novamente\./i,
    );
    expect(heading).toBeInTheDocument();
  });

  it("mostra erro inline quando a troca de plano falha", async () => {
    server.use(
      http.post(
        `${API_BASE}/plan-templates/:id/assign`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    await openStudentPage();
    await screen.findByText("Hipertrofia ABCD — Intermediário");

    fireEvent.click(screen.getByRole("button", { name: /trocar plano/i }));

    const dialog = await screen.findByRole("dialog", { name: /trocar plano/i });
    await within(dialog).findByRole("option", { name: /full body 3x/i });
    fireEvent.change(within(dialog).getByLabelText(/nova ficha/i), {
      target: { value: "t2" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: /^trocar plano$/i }),
    );

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      /não foi possível salvar\. tente novamente\./i,
    );
  });

  it("cancelar a confirmação mantém o plano atribuído", async () => {
    await openStudentPage();
    await screen.findByText("Hipertrofia ABCD — Intermediário");

    fireEvent.click(
      screen.getByRole("button", { name: /cancelar plano hipertrofia abcd/i }),
    );
    await screen.findByRole("heading", { name: /cancelar plano/i });

    fireEvent.click(screen.getByRole("button", { name: /voltar/i }));

    expect(
      screen.queryByRole("heading", { name: /cancelar plano/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Hipertrofia ABCD — Intermediário"),
    ).toBeInTheDocument();
  });

  it("mostra erro com retry quando GET /assignments falha", async () => {
    server.use(
      http.get(
        `${API_BASE}/assignments`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    await openStudentPage();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /não foi possível carregar o plano/i,
    );

    server.resetHandlers();
    fireEvent.click(screen.getByRole("button", { name: /tentar de novo/i }));

    await screen.findByText("Hipertrofia ABCD — Intermediário");
  });
});
