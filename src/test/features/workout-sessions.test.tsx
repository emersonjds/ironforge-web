import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, describe, expect, it } from "vitest";
import { WorkoutSessionsCard } from "@/features/workout-sessions";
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

function renderCard(athleteId: string) {
  return renderWithProviders(<WorkoutSessionsCard athleteId={athleteId} />);
}

describe("treinos executados do aluno", () => {
  it("lista as sessões mais recentes com duração e número de séries", async () => {
    renderCard("ath_1");

    expect(await screen.findByText(/1h 0min/)).toBeInTheDocument();
    expect(screen.getByText(/2 séries/)).toBeInTheDocument();
    expect(screen.getByText(/com observação/i)).toBeInTheDocument();
  });

  it("mostra a sessão em aberto como em andamento, não concluída", async () => {
    renderCard("ath_1");

    await screen.findByText(/2 séries/);
    // A sessão de hoje ainda não terminou (endedAt null) — não pode aparecer com duração.
    expect(screen.getAllByText(/em andamento/i).length).toBeGreaterThan(0);
  });

  it("convida ao estado vazio quando o aluno nunca treinou", async () => {
    clearWorkoutSessions();
    renderCard("ath_1");

    expect(await screen.findByText(/ainda não treinou/i)).toBeInTheDocument();
  });

  it("calcula os dias sem treinar e destaca quando passa de uma semana", async () => {
    renderCard("ath_inactive");

    const banner = await screen.findByText(/10 dias sem treinar/);
    expect(banner.className).toMatch(/warning/);
  });

  it("não destaca quando o aluno treinou hoje", async () => {
    renderCard("ath_1");

    const banner = await screen.findByText(/treinou hoje/i);
    expect(banner.className).not.toMatch(/warning/);
  });

  it("mostra a observação do aluno e as séries no detalhe da sessão", async () => {
    renderCard("ath_1");

    await screen.findByText(/2 séries/);
    fireEvent.click(screen.getAllByRole("button", { name: /ver séries/i })[1]!);

    expect(await screen.findByText(/observação do aluno/i)).toBeInTheDocument();
    expect(
      screen.getByText(/consegui bater a carga do peito/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/80 kg × 8 reps · RIR 2/)).toBeInTheDocument();
    expect(
      screen.getByText(/última série, quase falhando/i),
    ).toBeInTheDocument();
  });

  it("conta as séries pela listagem sem buscar o detalhe até expandir", async () => {
    const detailRequests: string[] = [];
    const recordDetailRequest = ({ request }: { request: Request }) => {
      if (/\/sessions\/[^/?]+$/.test(new URL(request.url).pathname))
        detailRequests.push(request.url);
    };
    server.events.on("request:start", recordDetailRequest);

    renderCard("ath_1");

    expect(await screen.findByText(/2 séries/)).toBeInTheDocument();
    expect(screen.getByText(/0 séries/)).toBeInTheDocument();
    expect(detailRequests).toHaveLength(0);

    fireEvent.click(screen.getAllByRole("button", { name: /ver séries/i })[1]!);
    await screen.findByText(/observação do aluno/i);
    expect(detailRequests).toHaveLength(1);

    server.events.removeListener("request:start", recordDetailRequest);
  });

  it("não quebra quando o aluno é de outro personal e a API responde 404", async () => {
    renderCard("ath_outsider");

    await waitFor(() =>
      expect(screen.getByText(/treinos indisponíveis/i)).toBeInTheDocument(),
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("avisa e deixa tentar de novo quando a listagem falha", async () => {
    server.use(
      http.get(
        `${API_BASE}/sessions`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    renderCard("ath_1");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /não foi possível carregar os treinos/i,
    );

    server.use(...workoutSessionHandlers);
    fireEvent.click(screen.getByRole("button", { name: /tentar de novo/i }));

    expect(await screen.findByText(/2 séries/)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("avisa e deixa tentar de novo quando o detalhe da sessão falha", async () => {
    renderCard("ath_1");

    await screen.findByText(/2 séries/);
    server.use(
      http.get(
        `${API_BASE}/sessions/:id`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    fireEvent.click(screen.getAllByRole("button", { name: /ver séries/i })[1]!);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /não foi possível carregar as séries/i,
    );

    server.use(...workoutSessionHandlers);
    fireEvent.click(screen.getByRole("button", { name: /tentar de novo/i }));

    expect(await screen.findByText(/observação do aluno/i)).toBeInTheDocument();
  });
});
