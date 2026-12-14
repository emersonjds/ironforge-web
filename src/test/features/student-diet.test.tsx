import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StudentProfileScreen } from "@/features/students";
import { API_BASE } from "@/shared/lib/api/client";
import {
  resetAthleteDiets,
  resetDietTemplates,
} from "@/shared/lib/msw/diet-handlers";
import { resetAthletes } from "@/shared/lib/msw/handlers";
import {
  resetAssignments,
  resetPlanTemplates,
} from "@/shared/lib/msw/plan-handlers";
import { server } from "../msw/server";
import { renderWithProviders, renderWithToasts } from "../test-utils";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  useSearchParams: () => ({ get: () => null }),
}));

afterEach(() => {
  resetAthletes();
  resetPlanTemplates();
  resetAssignments();
  resetDietTemplates();
  resetAthleteDiets();
});

async function openDietTab(
  athleteId: string,
  render: typeof renderWithProviders = renderWithProviders,
) {
  render(<StudentProfileScreen athleteId={athleteId} />);
  await screen.findByText("Plano atual");
  fireEvent.click(screen.getByRole("tab", { name: "Dieta" }));
  await screen.findByText("Dieta atual");
}

describe("Dieta do aluno na página do aluno (integração MSW)", () => {
  it("mostra a dieta vigente do aluno (GET /athletes/:id/diet)", async () => {
    await openDietTab("ath_1");

    await screen.findByText("Cutting — 2200 kcal");
    expect(screen.getByText(/atribuída em/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /trocar dieta/i }),
    ).toBeInTheDocument();
  });

  it("mostra o estado vazio quando o aluno não tem dieta atribuída (404)", async () => {
    await openDietTab("ath_2");

    expect(
      await screen.findByText(/nenhuma dieta atribuída a este aluno/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /atribuir dieta/i }),
    ).toBeInTheDocument();
  });

  it("atribui uma dieta a um aluno sem dieta (POST /diet-templates/:id/assign) e mostra um toast", async () => {
    await openDietTab("ath_2", renderWithToasts);

    fireEvent.click(
      await screen.findByRole("button", { name: /atribuir dieta/i }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: /atribuir dieta/i,
    });
    await within(dialog).findByRole("option", { name: /bulking — 3200 kcal/i });
    fireEvent.change(within(dialog).getByLabelText(/ficha de dieta/i), {
      target: { value: "diet_t2" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: /^atribuir dieta$/i }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await screen.findByText("Bulking — 3200 kcal");

    const toastRegion = screen.getByRole("status", { name: "Notificações" });
    expect(
      within(toastRegion).getByText("Dieta atribuída."),
    ).toBeInTheDocument();
  });

  it("troca a dieta do aluno (POST /diet-templates/:id/assign) e mostra um toast", async () => {
    await openDietTab("ath_1", renderWithToasts);
    await screen.findByText("Cutting — 2200 kcal");

    fireEvent.click(screen.getByRole("button", { name: /trocar dieta/i }));

    const dialog = await screen.findByRole("dialog", { name: /trocar dieta/i });
    expect(
      within(dialog).getByText(/a dieta atual será substituída/i),
    ).toBeInTheDocument();
    await within(dialog).findByRole("option", { name: /bulking — 3200 kcal/i });
    fireEvent.change(within(dialog).getByLabelText(/ficha de dieta/i), {
      target: { value: "diet_t2" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: /^trocar dieta$/i }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await screen.findByText("Bulking — 3200 kcal");

    const toastRegion = screen.getByRole("status", { name: "Notificações" });
    expect(within(toastRegion).getByText("Dieta trocada.")).toBeInTheDocument();
  });

  it("mostra erro inline quando a atribuição de dieta falha", async () => {
    server.use(
      http.post(
        `${API_BASE}/diet-templates/:id/assign`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    await openDietTab("ath_2");
    fireEvent.click(
      await screen.findByRole("button", { name: /atribuir dieta/i }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: /atribuir dieta/i,
    });
    await within(dialog).findByRole("option", { name: /cutting — 2200 kcal/i });
    fireEvent.change(within(dialog).getByLabelText(/ficha de dieta/i), {
      target: { value: "diet_t1" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: /^atribuir dieta$/i }),
    );

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      /não foi possível salvar\. tente novamente\./i,
    );
  });

  it("mostra erro com retry quando GET /athletes/:id/diet falha por motivo diferente de 404", async () => {
    server.use(
      http.get(
        `${API_BASE}/athletes/:id/diet`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    await openDietTab("ath_1");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /não foi possível carregar a dieta/i,
    );

    server.resetHandlers();
    fireEvent.click(screen.getByRole("button", { name: /tentar de novo/i }));

    await screen.findByText("Cutting — 2200 kcal");
  });
});
