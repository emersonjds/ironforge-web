import { fireEvent, screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Athlete } from "@/entities/athlete";
import { BulkAssignDietModal } from "@/features/diets/ui/bulk-assign-diet-modal";
import { API_BASE } from "@/shared/lib/api/client";
import {
  resetAthleteDiets,
  resetDietTemplates,
} from "@/shared/lib/msw/diet-handlers";
import { resetAthletes, serveAthletes } from "@/shared/lib/msw/handlers";
import { server } from "../msw/server";
import { renderWithToasts } from "../test-utils";

afterEach(() => {
  resetAthletes();
  resetDietTemplates();
  resetAthleteDiets();
});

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

const TWO_ATHLETES = [
  athleteFixture(),
  athleteFixture({
    id: "ath_4",
    email: "bia@ironforge.test",
    displayName: "Bia  Souza",
    goal: "cutting",
  }),
];

function mockActiveAthletes(items: Athlete[]) {
  server.use(serveAthletes(items));
}

function renderModal() {
  const onClose = vi.fn();
  renderWithToasts(
    <BulkAssignDietModal
      templateId="diet_t1"
      templateName="Cutting — 2200 kcal"
      onClose={onClose}
    />,
  );
  return { onClose };
}

const toastRegion = () => screen.getByRole("status", { name: "Notificações" });

describe("BulkAssignDietModal", () => {
  it("says there are no active students when the list is empty", async () => {
    mockActiveAthletes([]);
    renderModal();
    expect(await screen.findByText("Nenhum aluno ativo.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enviar" })).toBeDisabled();
  });

  it("says no student was found when the search matches nobody", async () => {
    mockActiveAthletes(TWO_ATHLETES);
    renderModal();
    await screen.findByText("Ana Personal");

    const queries: (string | null)[] = [];
    server.events.on("request:start", ({ request }) => {
      if (request.url.includes("/athletes"))
        queries.push(new URL(request.url).searchParams.get("q"));
    });
    fireEvent.change(screen.getByLabelText("Buscar aluno por nome"), {
      target: { value: "zzz" },
    });
    expect(
      await screen.findByText("Nenhum aluno encontrado."),
    ).toBeInTheDocument();
    expect(queries).toContain("zzz");
    server.events.removeAllListeners();
  });

  it("selects all, clears, and toggles a single student", async () => {
    mockActiveAthletes(TWO_ATHLETES);
    renderModal();
    await screen.findByText("Ana Personal");
    expect(screen.getByText("B")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Selecionar todos" }));
    expect(screen.getByText("2 alunos selecionados")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Limpar" }));
    expect(screen.getByText("Nenhum aluno selecionado")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Selecionar Ana Personal"));
    expect(screen.getByText("1 aluno selecionado")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Selecionar Ana Personal"));
    expect(screen.getByText("Nenhum aluno selecionado")).toBeInTheDocument();
  });

  it("sends to several students, confirms inline and by toast, then closes", async () => {
    mockActiveAthletes(TWO_ATHLETES);
    const { onClose } = renderModal();
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: "Selecionar todos" }));
    fireEvent.click(screen.getByRole("button", { name: "Enviar" }));

    const inline = await screen.findByText("2 alunos receberam a dieta.", {
      selector: "p",
    });
    expect(inline).toBeInTheDocument();
    expect(
      within(toastRegion()).getByText("2 alunos receberam a dieta."),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Concluir" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("uses the singular when one student receives the diet", async () => {
    mockActiveAthletes(TWO_ATHLETES);
    renderModal();
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByLabelText("Selecionar Ana Personal"));
    fireEvent.click(screen.getByRole("button", { name: "Enviar" }));

    expect(
      await screen.findByText("1 aluno recebeu a dieta."),
    ).toBeInTheDocument();
    expect(
      within(toastRegion()).getByText("Aluno recebeu a dieta."),
    ).toBeInTheDocument();
  });

  it("warns on a partial result instead of announcing full success", async () => {
    mockActiveAthletes(TWO_ATHLETES);
    server.use(
      http.post(`${API_BASE}/diet-templates/:id/bulk-assign`, () =>
        HttpResponse.json({ items: [] }, { status: 201 }),
      ),
    );
    renderModal();
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: "Selecionar todos" }));
    fireEvent.click(screen.getByRole("button", { name: "Enviar" }));

    expect(
      await screen.findByText("0 de 2 alunos receberam a dieta.", {
        selector: "p",
      }),
    ).toBeInTheDocument();
    expect(
      within(toastRegion()).getByText("0 de 2 alunos receberam a dieta."),
    ).toBeInTheDocument();
  });

  it("shows the conflict message when the API rejects the batch (422)", async () => {
    mockActiveAthletes([
      athleteFixture({ id: "ath_3", displayName: "Carla Inácio" }),
    ]);
    renderModal();
    await screen.findByText("Carla Inácio");

    fireEvent.click(screen.getByLabelText("Selecionar Carla Inácio"));
    fireEvent.click(screen.getByRole("button", { name: "Enviar" }));

    expect(
      await screen.findByText("Não foi possível enviar para alguns alunos."),
    ).toBeInTheDocument();
  });

  it("shows a generic error when the request fails", async () => {
    mockActiveAthletes(TWO_ATHLETES);
    server.use(
      http.post(`${API_BASE}/diet-templates/:id/bulk-assign`, () =>
        HttpResponse.json(
          { error: { code: "BOOM", message: "boom", details: {} } },
          { status: 500 },
        ),
      ),
    );
    renderModal();
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByLabelText("Selecionar Ana Personal"));
    fireEvent.click(screen.getByRole("button", { name: "Enviar" }));

    expect(
      await screen.findByText("Não foi possível enviar. Tente novamente."),
    ).toBeInTheDocument();
  });
});
