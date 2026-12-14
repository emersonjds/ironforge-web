import { fireEvent, screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { CoachDashboard } from "@/features/dashboard";
import { API_BASE } from "@/shared/lib/api/client";
import {
  devAthletes,
  makeAthlete,
  serveAthletes,
} from "@/shared/lib/msw/handlers";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";

function kpi(label: string) {
  return screen.getByText(label).parentElement as HTMLElement;
}

describe("CoachDashboard (integração MSW)", () => {
  it("mostra traço enquanto carrega e depois os KPIs, objetivos e quem precisa de atenção", async () => {
    server.use(
      serveAthletes([
        ...devAthletes(),
        makeAthlete({
          id: "ath_9",
          displayName: "Zé Saiu",
          status: "terminated",
        }),
      ]),
    );
    renderWithProviders(<CoachDashboard />);

    expect(within(kpi("Alunos ativos")).getByText("—")).toBeInTheDocument();
    expect(screen.getAllByText("Carregando…")).toHaveLength(2);
    expect(screen.queryByText("Sem dados ainda.")).not.toBeInTheDocument();

    expect(await screen.findByText("Bruno Aluno")).toBeInTheDocument();
    expect(within(kpi("Alunos ativos")).getByText("1")).toBeInTheDocument();
    expect(
      within(kpi("Convites pendentes")).getByText("1"),
    ).toBeInTheDocument();
    expect(within(kpi("Suspensos")).getByText("1")).toBeInTheDocument();
    expect(within(kpi("Total de alunos")).getByText("3")).toBeInTheDocument();

    expect(screen.getByText("Hipertrofia")).toBeInTheDocument();
    expect(screen.getByText("Força")).toBeInTheDocument();
    expect(screen.getByText("Cutting")).toBeInTheDocument();

    expect(screen.getByText("Convite pendente")).toBeInTheDocument();
    expect(screen.getByText("Suspenso")).toBeInTheDocument();
    expect(screen.queryByText("Zé Saiu")).not.toBeInTheDocument();
    expect(screen.queryByText("Tudo em dia")).not.toBeInTheDocument();
  });

  it("conta pelo total do envelope sem carregar todos os alunos", async () => {
    const limits: (string | null)[] = [];
    server.use(
      http.get(`${API_BASE}/athletes`, ({ request }) => {
        const params = new URL(request.url).searchParams;
        limits.push(params.get("limit"));
        const goal = params.get("goal");
        if (goal) {
          expect(params.getAll("status")).toEqual([
            "active",
            "pending",
            "suspended",
          ]);
          const goalTotals: Record<string, number> = {
            hypertrophy: 120,
            strength: 70,
            cutting: 0,
            recomp: 10,
          };
          return HttpResponse.json({ items: [], total: goalTotals[goal] });
        }
        const totals: Record<string, number> = {
          active: 180,
          pending: 12,
          suspended: 8,
        };
        return HttpResponse.json({
          items: [],
          total: totals[params.get("status") ?? ""] ?? 0,
        });
      }),
    );
    renderWithProviders(<CoachDashboard />);

    expect(
      await within(kpi("Alunos ativos")).findByText("180"),
    ).toBeInTheDocument();
    expect(within(kpi("Hipertrofia")).getByText("120")).toBeInTheDocument();
    expect(within(kpi("Força")).getByText("70")).toBeInTheDocument();
    expect(within(kpi("Recomp")).getByText("10")).toBeInTheDocument();
    expect(screen.queryByText("Cutting")).not.toBeInTheDocument();
    expect(limits).not.toContain("50");
    expect(
      within(kpi("Convites pendentes")).getByText("12"),
    ).toBeInTheDocument();
    expect(within(kpi("Suspensos")).getByText("8")).toBeInTheDocument();
    expect(within(kpi("Total de alunos")).getByText("200")).toBeInTheDocument();
    expect(limits).not.toContain(null);
    expect(limits).toContain("1");
  });

  it("sem alunos mostra os estados vazios", async () => {
    server.use(serveAthletes([]));
    renderWithProviders(<CoachDashboard />);

    expect(await screen.findByText("Tudo em dia")).toBeInTheDocument();
    expect(screen.getByText("Sem dados ainda.")).toBeInTheDocument();
    expect(within(kpi("Total de alunos")).getByText("0")).toBeInTheDocument();
  });

  it("com falha mostra erro e tenta de novo", async () => {
    server.use(
      http.get(
        `${API_BASE}/athletes`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    renderWithProviders(<CoachDashboard />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível carregar o painel.",
    );

    server.resetHandlers();
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(await screen.findByText("Bruno Aluno")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
