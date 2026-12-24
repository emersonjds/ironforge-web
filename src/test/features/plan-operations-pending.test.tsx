import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { delay, http } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PlanBuilder, PlansScreen } from "@/features/plans";
import { StudentProfileScreen } from "@/features/students";
import { API_BASE } from "@/shared/lib/api/client";
import { resetAthletes } from "@/shared/lib/msw/handlers";
import {
  resetAssignments,
  resetPlanTemplates,
} from "@/shared/lib/msw/plan-handlers";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => ({ get: () => null }),
}));

afterEach(() => {
  resetAthletes();
  resetPlanTemplates();
  resetAssignments();
});

const neverResolves = async () => {
  await delay("infinite");
};

async function openTemplateCard(name: RegExp) {
  const heading = await screen.findByText(name);
  const article = heading.closest("article");
  if (!article) throw new Error("card do template não encontrado");
  return article;
}

async function openStudentPlan() {
  renderWithProviders(<StudentProfileScreen athleteId="ath_1" />);
  await screen.findByText("Hipertrofia ABCD — Intermediário");
}

describe("fichas e planos — estado pendente", () => {
  it("salvar ficha trava o botão com 'Salvando…'", async () => {
    server.use(http.post(`${API_BASE}/plan-templates`, neverResolves));
    renderWithProviders(<PlanBuilder />);

    fireEvent.click(
      await screen.findByRole("button", { name: /adicionar exercício/i }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Exercício" }));
    fireEvent.click(
      await screen.findByRole("option", { name: /agachamento livre/i }),
    );
    fireEvent.click(screen.getByRole("button", { name: /salvar ficha/i }));

    expect(
      await screen.findByRole("button", { name: "Salvando…" }),
    ).toBeDisabled();
  });

  it("excluir ficha trava o botão com 'Excluindo…'", async () => {
    server.use(http.delete(`${API_BASE}/plan-templates/:id`, neverResolves));
    renderWithProviders(<PlansScreen />);

    const article = await openTemplateCard(/hipertrofia abcd/i);
    fireEvent.click(
      within(article).getByRole("button", { name: /mais ações para/i }),
    );
    fireEvent.click(
      within(article).getByRole("menuitem", { name: /excluir/i }),
    );
    const dialog = screen.getByRole("dialog", { name: /excluir ficha/i });
    fireEvent.click(within(dialog).getByRole("button", { name: /^excluir$/i }));

    expect(
      await within(dialog).findByRole("button", { name: "Excluindo…" }),
    ).toBeDisabled();
  });

  it("duplicar ficha trava o item com 'Duplicando…'", async () => {
    server.use(http.post(`${API_BASE}/plan-templates`, neverResolves));
    renderWithProviders(<PlansScreen />);

    const article = await openTemplateCard(/hipertrofia abcd/i);
    fireEvent.click(
      within(article).getByRole("button", { name: /mais ações para/i }),
    );
    fireEvent.click(
      within(article).getByRole("menuitem", { name: "Duplicar ficha" }),
    );

    expect(
      await within(article).findByRole("menuitem", { name: "Duplicando…" }),
    ).toBeDisabled();
  });

  it("atribuir a um aluno trava o botão com 'Atribuindo…'", async () => {
    server.use(
      http.post(`${API_BASE}/plan-templates/:id/assign`, neverResolves),
    );
    renderWithProviders(<PlansScreen />);

    const article = await openTemplateCard(/full body 3x/i);
    fireEvent.click(
      within(article).getByRole("button", { name: /atribuir a um aluno/i }),
    );
    const dialog = screen.getByRole("dialog", { name: /atribuir a um aluno/i });
    const athleteSelect = within(dialog).getByLabelText(/^aluno$/i);
    await waitFor(() => expect(athleteSelect).not.toBeDisabled());
    fireEvent.change(athleteSelect, { target: { value: "ath_1" } });
    fireEvent.click(
      within(dialog).getByRole("button", { name: /^atribuir$/i }),
    );

    expect(
      await within(dialog).findByRole("button", { name: "Atribuindo…" }),
    ).toBeDisabled();
  });

  it("atribuir em massa trava o botão com 'Aguarde…'", async () => {
    server.use(
      http.post(`${API_BASE}/plan-templates/:id/bulk-assign`, neverResolves),
    );
    renderWithProviders(<PlansScreen />);

    const sendButtons = await screen.findAllByRole("button", {
      name: /enviar p\/ turma/i,
    });
    fireEvent.click(sendButtons[0]);
    await screen.findByText("Ana Personal");
    fireEvent.click(screen.getByRole("button", { name: /selecionar todos/i }));
    fireEvent.click(screen.getByRole("button", { name: /próximo/i }));
    fireEvent.click(await screen.findByRole("button", { name: /confirmar/i }));

    expect(
      await screen.findByRole("button", { name: "Aguarde…" }),
    ).toBeDisabled();
  });

  it("trocar plano trava o botão com 'Salvando…'", async () => {
    server.use(
      http.post(`${API_BASE}/plan-templates/:id/assign`, neverResolves),
    );
    await openStudentPlan();

    fireEvent.click(screen.getByRole("button", { name: /trocar plano/i }));
    const dialog = await screen.findByRole("dialog", { name: /trocar plano/i });
    await within(dialog).findByRole("option", { name: /full body 3x/i });
    fireEvent.change(within(dialog).getByLabelText(/nova ficha/i), {
      target: { value: "t2" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: /^trocar plano$/i }),
    );

    expect(
      await within(dialog).findByRole("button", { name: "Salvando…" }),
    ).toBeDisabled();
  });

  it("cancelar plano trava o botão com 'Cancelando…'", async () => {
    server.use(http.delete(`${API_BASE}/assignments/:id`, neverResolves));
    await openStudentPlan();

    fireEvent.click(
      screen.getByRole("button", { name: /cancelar plano hipertrofia abcd/i }),
    );
    await screen.findByRole("heading", { name: /cancelar plano/i });
    fireEvent.click(screen.getByRole("button", { name: /^cancelar plano$/i }));

    expect(
      await screen.findByRole("button", { name: "Cancelando…" }),
    ).toBeDisabled();
  });
});
