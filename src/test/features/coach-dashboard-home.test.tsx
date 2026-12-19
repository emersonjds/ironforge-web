import { fireEvent, screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { CoachDashboard } from "@/features/dashboard";
import { API_BASE } from "@/shared/lib/api/client";
import type { CoachDashboardData } from "@/shared/lib/api/dashboard";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";

const DAY_MS = 24 * 60 * 60 * 1000;
const DASHBOARD_URL = `${API_BASE}/coaches/me/dashboard`;

function dashboard(over: Partial<CoachDashboardData> = {}): CoachDashboardData {
  return {
    today: { sessionsCompleted: 4, athletesTrained: 3 },
    week: { activeAthletes: 12, athletesTrained: 8, adherenceRate: 0.6666 },
    plansEnding: [
      {
        assignmentId: "asg_1",
        athleteId: "ath_7",
        athleteName: "Diego Martins",
        planName: "Hipertrofia A/B",
        endDate: "2026-12-24",
      },
    ],
    attention: {
      painFlags: [],
      inactiveAthletes: [
        {
          athleteId: "ath_8",
          athleteName: "Elisa Rocha",
          lastSessionAt: new Date(Date.now() - 9 * DAY_MS).toISOString(),
        },
        { athleteId: "ath_9", athleteName: "Fábio Nunes", lastSessionAt: null },
      ],
    },
    ...over,
  };
}

function serveDashboard(data: CoachDashboardData) {
  server.use(http.get(DASHBOARD_URL, () => HttpResponse.json(data)));
}

function kpi(label: string) {
  return screen.getByText(label).parentElement as HTMLElement;
}

describe("home do personal com KPIs de treino", () => {
  it("mostra treinos de hoje e a adesão da semana arredondada", async () => {
    serveDashboard(dashboard());
    renderWithProviders(<CoachDashboard />);

    expect(
      await within(kpi("Treinos hoje")).findByText("4"),
    ).toBeInTheDocument();
    expect(
      within(kpi("Treinos hoje")).getByText("3 alunos"),
    ).toBeInTheDocument();
    expect(
      within(kpi("Adesão da semana")).getByText("67%"),
    ).toBeInTheDocument();
    expect(
      within(kpi("Adesão da semana")).getByText("8 de 12 alunos ativos"),
    ).toBeInTheDocument();
  });

  it("lista os planos terminando com link para o aluno", async () => {
    serveDashboard(dashboard());
    renderWithProviders(<CoachDashboard />);

    const link = await screen.findByRole("link", { name: "Diego Martins" });
    expect(link).toHaveAttribute("href", "/students/ath_7");
    expect(screen.getByText("Hipertrofia A/B")).toBeInTheDocument();
    expect(screen.getByText("termina em 24/12")).toBeInTheDocument();
  });

  it("sem planos terminando e todos treinando mostra os vazios", async () => {
    serveDashboard(
      dashboard({
        plansEnding: [],
        attention: { painFlags: [], inactiveAthletes: [] },
      }),
    );
    renderWithProviders(<CoachDashboard />);

    expect(
      await screen.findByText("Nenhum plano termina nos próximos 14 dias."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Todos os alunos treinaram nos últimos 7 dias."),
    ).toBeInTheDocument();
  });

  it("lista quem está sem treinar com os dias ou que ainda não treinou", async () => {
    serveDashboard(dashboard());
    renderWithProviders(<CoachDashboard />);

    expect(
      await screen.findByRole("link", { name: "Elisa Rocha" }),
    ).toHaveAttribute("href", "/students/ath_8");
    expect(screen.getByText("Sem treinar há 9 dias")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Fábio Nunes" })).toHaveAttribute(
      "href",
      "/students/ath_9",
    );
    expect(screen.getByText("Ainda não treinou")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ver radar de retenção" }),
    ).toHaveAttribute("href", "/retention");
  });

  it("com falha mostra erro e tenta de novo", async () => {
    server.use(
      http.get(DASHBOARD_URL, () => new HttpResponse(null, { status: 500 })),
    );
    renderWithProviders(<CoachDashboard />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível carregar o painel.",
    );

    serveDashboard(dashboard());
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(await screen.findByText("Hipertrofia A/B")).toBeInTheDocument();
    expect(within(kpi("Treinos hoje")).getByText("4")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("envia o fuso do navegador", async () => {
    const zones: (string | null)[] = [];
    server.use(
      http.get(DASHBOARD_URL, ({ request }) => {
        zones.push(new URL(request.url).searchParams.get("tz"));
        return HttpResponse.json(dashboard());
      }),
    );
    renderWithProviders(<CoachDashboard />);

    await within(kpi("Treinos hoje")).findByText("4");
    expect(zones).toEqual([Intl.DateTimeFormat().resolvedOptions().timeZone]);
  });
});
