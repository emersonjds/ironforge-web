import { describe, expect, it } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { renderWithProviders } from "../test-utils";
import { server } from "../msw/server";
import { CoachDashboard } from "@/features/dashboard";
import { API_BASE } from "@/shared/lib/api/client";
import { devAthletes, makeAthlete } from "@/shared/lib/msw/handlers";

function kpi(label: string) {
  return screen.getByText(label).parentElement as HTMLElement;
}

describe("CoachDashboard (integração MSW)", () => {
  it("mostra traço enquanto carrega e depois os KPIs, objetivos e quem precisa de atenção", async () => {
    server.use(
      http.get(`${API_BASE}/athletes`, () =>
        HttpResponse.json([...devAthletes(), makeAthlete({ id: "ath_9", displayName: "Zé Saiu", status: "terminated" })]),
      ),
    );
    renderWithProviders(<CoachDashboard />);

    expect(within(kpi("Alunos ativos")).getByText("—")).toBeInTheDocument();
    expect(screen.getByText("Carregando…")).toBeInTheDocument();

    expect(await screen.findByText("Bruno Aluno")).toBeInTheDocument();
    expect(within(kpi("Alunos ativos")).getByText("1")).toBeInTheDocument();
    expect(within(kpi("Convites pendentes")).getByText("1")).toBeInTheDocument();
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

  it("sem alunos mostra os estados vazios", async () => {
    server.use(http.get(`${API_BASE}/athletes`, () => HttpResponse.json([])));
    renderWithProviders(<CoachDashboard />);

    expect(await screen.findByText("Tudo em dia")).toBeInTheDocument();
    expect(screen.getByText("Sem dados ainda.")).toBeInTheDocument();
    expect(within(kpi("Total de alunos")).getByText("0")).toBeInTheDocument();
  });

  it("com falha mostra erro e tenta de novo", async () => {
    server.use(http.get(`${API_BASE}/athletes`, () => new HttpResponse(null, { status: 500 })));
    renderWithProviders(<CoachDashboard />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar o painel.");

    server.resetHandlers();
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(await screen.findByText("Bruno Aluno")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
