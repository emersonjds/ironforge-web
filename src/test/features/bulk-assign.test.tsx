import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Athlete } from "@/entities/athlete";
import { PlansScreen } from "@/features/plans";
import { API_BASE } from "@/shared/lib/api/client";
import { resetAthletes, serveAthletes } from "@/shared/lib/msw/handlers";
import {
  resetAssignments,
  resetPlanTemplates,
} from "@/shared/lib/msw/plan-handlers";
import { server } from "../msw/server";
import { renderWithProviders, renderWithToasts } from "../test-utils";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

afterEach(() => {
  resetAthletes();
  resetPlanTemplates();
  resetAssignments();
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

/** Sobrescreve GET /athletes com um conjunto fixo (ignora o filtro ?status na URL). */
function mockActiveAthletes(items: Athlete[]) {
  server.use(serveAthletes(items));
}

describe("BulkAssignModal (integração MSW)", () => {
  it("abre a modal ao clicar em 'Enviar p/ turma'", async () => {
    renderWithProviders(<PlansScreen />);

    const enviarBtn = await screen.findAllByRole("button", {
      name: /enviar p\/ turma/i,
    });
    expect(enviarBtn.length).toBeGreaterThan(0);

    fireEvent.click(enviarBtn[0]);

    const dialog = screen.getByRole("dialog", { name: /enviar p\/ turma/i });
    expect(dialog).toBeInTheDocument();
  });

  it("exibe somente alunos ativos na lista (Bruno pendente e Carla suspensa ficam de fora)", async () => {
    // Usa o seed default de resetAthletes(): ath_1 active, ath_2 pending, ath_3 suspended.
    // O filtro é feito no servidor (?status=active), então o teste cobre client + mock juntos.
    renderWithProviders(<PlansScreen />);

    const enviarBtns = await screen.findAllByRole("button", {
      name: /enviar p\/ turma/i,
    });
    fireEvent.click(enviarBtns[0]);

    await screen.findByText("Ana Personal");
    expect(screen.queryByText("Bruno Aluno")).not.toBeInTheDocument();
    expect(screen.queryByText("Carla Inácio")).not.toBeInTheDocument();
  });

  it("carrega mais alunos na lista da turma", async () => {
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
    renderWithProviders(<PlansScreen />);
    const enviarBtns = await screen.findAllByRole("button", {
      name: /enviar p\/ turma/i,
    });
    fireEvent.click(enviarBtns[0]);
    const dialog = screen.getByRole("dialog", { name: /enviar p\/ turma/i });

    expect(await within(dialog).findByText("Aluno 50")).toBeInTheDocument();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Carregar mais" }),
    );
    expect(await within(dialog).findByText("Aluno 60")).toBeInTheDocument();
  });

  it("'Selecionar N de total' com mais páginas e a seleção sobrevive à busca", async () => {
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
    renderWithProviders(<PlansScreen />);
    fireEvent.click(
      (await screen.findAllByRole("button", { name: /enviar p\/ turma/i }))[0],
    );
    const dialog = screen.getByRole("dialog", { name: /enviar p\/ turma/i });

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

  it("busca alunos no servidor e diz quando ninguém corresponde", async () => {
    const queries: (string | null)[] = [];
    server.events.on("request:start", ({ request }) => {
      if (request.url.includes("/athletes"))
        queries.push(new URL(request.url).searchParams.get("q"));
    });
    renderWithProviders(<PlansScreen />);
    const enviarBtns = await screen.findAllByRole("button", {
      name: /enviar p\/ turma/i,
    });
    fireEvent.click(enviarBtns[0]);
    await screen.findByText("Ana Personal");

    fireEvent.change(screen.getByLabelText("Buscar aluno por nome"), {
      target: { value: "zzz" },
    });
    expect(
      await screen.findByText("Nenhum aluno encontrado."),
    ).toBeInTheDocument();
    expect(queries).toContain("zzz");
    server.events.removeAllListeners();
  });

  it("'Próximo' está desabilitado com 0 alunos selecionados", async () => {
    mockActiveAthletes([athleteFixture()]);
    renderWithProviders(<PlansScreen />);

    const enviarBtns = await screen.findAllByRole("button", {
      name: /enviar p\/ turma/i,
    });
    fireEvent.click(enviarBtns[0]);

    await screen.findByText("Ana Personal");

    const proximoBtn = screen.getByRole("button", { name: /próximo/i });
    expect(proximoBtn).toBeDisabled();
    expect(proximoBtn).toHaveAttribute("aria-disabled", "true");
  });

  it("avança para o passo 2 com alunos selecionados", async () => {
    mockActiveAthletes([athleteFixture()]);
    renderWithProviders(<PlansScreen />);

    const enviarBtns = await screen.findAllByRole("button", {
      name: /enviar p\/ turma/i,
    });
    fireEvent.click(enviarBtns[0]);

    await screen.findByText("Ana Personal");

    const anaCheckbox = screen.getByRole("checkbox", {
      name: /selecionar Ana Personal/i,
    });
    fireEvent.click(anaCheckbox);

    const proximoBtn = screen.getByRole("button", { name: /próximo/i });
    expect(proximoBtn).not.toBeDisabled();

    fireEvent.click(proximoBtn);

    expect(screen.getByLabelText(/data de início/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/observações do coach/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /confirmar/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /voltar/i })).toBeInTheDocument();
  });

  it("confirma e exibe sucesso (inline + toast) ao atribuir vários alunos elegíveis (POST /plan-templates/:id/bulk-assign)", async () => {
    mockActiveAthletes([
      athleteFixture(),
      athleteFixture({
        id: "ath_2",
        email: "bruno@ironforge.test",
        displayName: "Bruno Aluno",
        goal: "strength",
      }),
    ]);
    renderWithToasts(<PlansScreen />);

    const enviarBtns = await screen.findAllByRole("button", {
      name: /enviar p\/ turma/i,
    });
    fireEvent.click(enviarBtns[0]);

    await screen.findByText("Ana Personal");
    fireEvent.click(screen.getByRole("button", { name: /selecionar todos/i }));

    fireEvent.click(screen.getByRole("button", { name: /próximo/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /confirmar/i }),
      ).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /confirmar/i }));

    await screen.findByText(/2 alunos atribuídos com sucesso/i);

    const concluirBtn = screen.getByRole("button", { name: /concluir/i });
    expect(concluirBtn).toBeInTheDocument();

    const toastRegion = screen.getByRole("status", { name: "Notificações" });
    expect(
      within(toastRegion).getByText("2 alunos receberam a ficha."),
    ).toBeInTheDocument();
  });

  it("exibe erro inline (sem interpolar a resposta da API) quando um aluno do lote já possui plano ativo (422)", async () => {
    mockActiveAthletes([
      athleteFixture(),
      athleteFixture({
        id: "ath_2",
        email: "bruno@ironforge.test",
        displayName: "Bruno Aluno",
        goal: "strength",
      }),
      athleteFixture({
        id: "ath_3",
        email: "carla@ironforge.test",
        displayName: "Carla Inácio",
        goal: "cutting",
      }),
    ]);
    renderWithProviders(<PlansScreen />);

    const enviarBtns = await screen.findAllByRole("button", {
      name: /enviar p\/ turma/i,
    });
    fireEvent.click(enviarBtns[0]);

    await screen.findByText("Ana Personal");
    fireEvent.click(screen.getByRole("button", { name: /selecionar todos/i }));
    fireEvent.click(screen.getByRole("button", { name: /próximo/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /confirmar/i }),
      ).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /confirmar/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /alguns alunos já possuem plano ativo\./i,
    );
  });

  it("resultado parcial: não anuncia sucesso total quando parte do lote falha", async () => {
    mockActiveAthletes([
      athleteFixture(),
      athleteFixture({
        id: "ath_2",
        email: "bruno@ironforge.test",
        displayName: "Bruno Aluno",
        goal: "strength",
      }),
    ]);
    server.use(
      http.post(
        `${API_BASE}/plan-templates/:id/bulk-assign`,
        async ({ request }) => {
          const body = (await request.json()) as {
            athleteIds: string[];
            startDate: string;
          };
          const [firstAthleteId] = body.athleteIds;
          return HttpResponse.json(
            {
              items: [
                {
                  id: "asg_partial",
                  athleteId: firstAthleteId,
                  coachId: "coach_1",
                  templateId: "t1",
                  name: "Full Body 3x",
                  weeks: 4,
                  startDate: body.startDate,
                  status: "active",
                  days: [],
                  weekConfigs: [],
                  weekVisibility: "current_and_next",
                  coachNotes: null,
                  version: 1,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                },
              ],
            },
            { status: 201 },
          );
        },
      ),
    );
    renderWithToasts(<PlansScreen />);

    const enviarBtns = await screen.findAllByRole("button", {
      name: /enviar p\/ turma/i,
    });
    fireEvent.click(enviarBtns[0]);

    const dialog = screen.getByRole("dialog", { name: /enviar p\/ turma/i });

    await screen.findByText("Ana Personal");
    fireEvent.click(screen.getByRole("button", { name: /selecionar todos/i }));
    fireEvent.click(screen.getByRole("button", { name: /próximo/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /confirmar/i }),
      ).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /confirmar/i }));

    expect(
      await within(dialog).findByText("1 de 2 alunos receberam a ficha."),
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByText(/2 alunos atribuídos com sucesso/i),
    ).not.toBeInTheDocument();

    const toastRegion = screen.getByRole("status", { name: "Notificações" });
    expect(
      within(toastRegion).getByText("1 de 2 alunos receberam a ficha."),
    ).toBeInTheDocument();
  });

  it("fecha a modal ao clicar em 'Concluir' após atribuição", async () => {
    mockActiveAthletes([athleteFixture()]);
    renderWithProviders(<PlansScreen />);

    const enviarBtns = await screen.findAllByRole("button", {
      name: /enviar p\/ turma/i,
    });
    fireEvent.click(enviarBtns[0]);

    await screen.findByText("Ana Personal");

    fireEvent.click(
      screen.getByRole("checkbox", { name: /selecionar Ana Personal/i }),
    );
    fireEvent.click(screen.getByRole("button", { name: /próximo/i }));
    fireEvent.click(screen.getByRole("button", { name: /confirmar/i }));

    await screen.findByText(/1 aluno atribuído com sucesso/i);

    fireEvent.click(screen.getByRole("button", { name: /concluir/i }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });
});
