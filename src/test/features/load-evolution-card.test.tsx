import { fireEvent, screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it, vi } from "vitest";
import { LoadEvolutionCard } from "@/features/load-evolution";
import { API_BASE } from "@/shared/lib/api/client";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";

vi.mock("next/dynamic", () => ({
  default: () =>
    function ChartStub({
      series,
    }: {
      series: { name: string; data: number[] }[];
    }) {
      return (
        <ul data-testid="chart">
          {series.map((line) => (
            <li key={line.name}>{`${line.name}: ${line.data.join(" ")}`}</li>
          ))}
        </ul>
      );
    },
}));

function renderCard(athleteId = "ath_1") {
  return renderWithProviders(<LoadEvolutionCard athleteId={athleteId} />);
}

const rowTexts = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    );

describe("evolução de carga do aluno", () => {
  it("mostra o carregamento antes dos dados", () => {
    renderCard();

    expect(screen.getByRole("status")).toHaveAccessibleName(
      /carregando evolução de carga/i,
    );
  });

  it("abre no exercício treinado mais recentemente, com gráfico e últimas sessões", async () => {
    renderCard();

    const select = await screen.findByLabelText("Exercício");
    expect(select).toHaveValue("ex_1");
    expect(
      await screen.findByRole("option", { name: "Agachamento livre" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Melhor carga: 100 105 110"),
    ).toBeInTheDocument();
    expect(screen.getByText("1RM estimado: 120 122.5 121")).toBeInTheDocument();
    expect(rowTexts()).toEqual([
      ["10/12/2026", "110 kg × 3", "121 kg"],
      ["07/12/2026", "105 kg × 5", "122,5 kg"],
      ["01/12/2026", "100 kg × 6", "120 kg"],
    ]);
  });

  it("troca o exercício", async () => {
    renderCard();

    const select = await screen.findByLabelText("Exercício");
    await screen.findByText("Melhor carga: 100 105 110");
    fireEvent.change(select, { target: { value: "ex_3" } });

    expect(
      await screen.findByText("Melhor carga: 80 82.5"),
    ).toBeInTheDocument();
    expect(rowTexts()).toEqual([
      ["05/12/2026", "82,5 kg × 6", "99 kg"],
      ["01/12/2026", "80 kg × 8", "101,3 kg"],
    ]);
  });

  it("avisa quando o aluno ainda não registrou séries", async () => {
    renderCard("ath_inactive");

    expect(
      await screen.findByText("Este aluno ainda não registrou séries."),
    ).toBeInTheDocument();
  });

  it("mostra o erro com texto fixo", async () => {
    server.use(
      http.get(`${API_BASE}/load-history/personal-records`, () =>
        HttpResponse.json(
          { error: { code: "BOOM", message: "boom do servidor", details: {} } },
          { status: 500 },
        ),
      ),
    );
    renderCard();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível carregar a evolução de carga.",
    );
    expect(screen.queryByText(/boom do servidor/)).not.toBeInTheDocument();
  });
});
