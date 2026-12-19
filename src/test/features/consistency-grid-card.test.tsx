import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, describe, expect, it } from "vitest";
import { ConsistencyGridCard } from "@/features/workout-sessions";
import { API_BASE } from "@/shared/lib/api/client";
import {
  clearWorkoutSessions,
  resetWorkoutSessions,
  workoutSessionHandlers,
} from "@/shared/lib/msw/workout-session-handlers";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";

afterEach(() => {
  resetWorkoutSessions();
});

function renderCard(athleteId = "ath_1") {
  return renderWithProviders(<ConsistencyGridCard athleteId={athleteId} />);
}

describe("frequência de treinos do aluno", () => {
  it("mostra o carregamento antes dos dados", () => {
    renderCard();

    expect(screen.getByRole("status")).toHaveAccessibleName(
      /carregando frequência/i,
    );
  });

  it("resume os dias com treino finalizado, sem contar a sessão em aberto", async () => {
    renderCard();

    expect(
      await screen.findByRole("img", {
        name: "1 dia com treino nas últimas 26 semanas",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("1 dia com treino")).toBeInTheDocument();
    expect(screen.getByText("Últimas 26 semanas")).toBeInTheDocument();
  });

  it("pede as sessões do aluno no período de 26 semanas", async () => {
    const requests: URL[] = [];
    const listener = ({ request }: { request: Request }) => {
      requests.push(new URL(request.url));
    };
    server.events.on("request:start", listener);
    renderCard();
    await screen.findByRole("img");
    server.events.removeListener("request:start", listener);

    const params = requests[0]!.searchParams;
    expect(params.get("athleteId")).toBe("ath_1");
    const from = new Date(params.get("from") ?? "");
    const to = new Date(params.get("to") ?? "");
    expect(
      Math.round((to.getTime() - from.getTime()) / (24 * 60 * 60 * 1000)),
    ).toBe(182);
  });

  it("mostra o mapa vazio com aviso quando não há treino finalizado", async () => {
    clearWorkoutSessions();
    renderCard();

    expect(
      await screen.findByText("Nenhum treino finalizado no período."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: "0 dias com treino nas últimas 26 semanas",
      }),
    ).toBeInTheDocument();
  });

  it("mostra o erro e tenta de novo", async () => {
    server.use(
      http.get(`${API_BASE}/sessions`, () =>
        HttpResponse.json(
          { error: { code: "BOOM", message: "boom", details: {} } },
          { status: 500 },
        ),
      ),
    );
    renderCard();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /não foi possível carregar a frequência/i,
    );
    server.use(...workoutSessionHandlers);
    fireEvent.click(screen.getByRole("button", { name: /tentar de novo/i }));

    expect(
      await screen.findByRole("img", {
        name: "1 dia com treino nas últimas 26 semanas",
      }),
    ).toBeInTheDocument();
  });
});
