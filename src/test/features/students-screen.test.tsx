import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { StudentsScreen } from "@/features/students";
import { API_BASE } from "@/shared/lib/api/client";
import {
  makeAthlete,
  pageAthletes,
  serveAthletes,
} from "@/shared/lib/msw/handlers";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";

const SIXTY = Array.from({ length: 60 }, (_, index) => {
  const number = String(index + 1).padStart(2, "0");
  return makeAthlete({
    id: `ath_${number}`,
    email: `aluno${number}@ironforge.test`,
    displayName: `Aluno ${number}`,
  });
});

const PATH = `${API_BASE}/athletes`;

describe("StudentsScreen (integração MSW)", () => {
  it("mostra loading e depois a lista de alunos", async () => {
    renderWithProviders(<StudentsScreen />);
    expect(screen.getByRole("status")).toHaveTextContent(/carregando/i);

    expect(await screen.findByText("Ana Personal")).toBeInTheDocument();
    expect(screen.getByText("Bruno Aluno")).toBeInTheDocument();
  });

  it("mostra estado vazio quando o coach não tem alunos", async () => {
    server.use(serveAthletes([]));
    renderWithProviders(<StudentsScreen />);
    expect(await screen.findByText(/nenhum aluno ainda/i)).toBeInTheDocument();
  });

  it("mostra erro com botão de retry quando a API falha", async () => {
    server.use(http.get(PATH, () => new HttpResponse(null, { status: 500 })));
    renderWithProviders(<StudentsScreen />);
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /tentar de novo/i }),
    ).toBeInTheDocument();
  });

  it("filtra por busca de nome", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    const queries: (string | null)[] = [];
    server.events.on("request:start", ({ request }) => {
      if (request.url.includes("/athletes"))
        queries.push(new URL(request.url).searchParams.get("q"));
    });
    fireEvent.change(screen.getByLabelText("Buscar aluno"), {
      target: { value: "carla" },
    });

    await waitFor(() =>
      expect(screen.queryByText("Ana Personal")).not.toBeInTheDocument(),
    );
    expect(await screen.findByText("Carla Inácio")).toBeInTheDocument();
    expect(queries).toContain("carla");
    server.events.removeAllListeners();
  });

  it("'Carregar mais' anexa a próxima página e a busca reinicia a paginação", async () => {
    server.use(serveAthletes(SIXTY));
    const offsets: (string | null)[] = [];
    server.events.on("request:start", ({ request }) => {
      if (request.url.includes("/athletes"))
        offsets.push(new URL(request.url).searchParams.get("offset"));
    });
    renderWithProviders(<StudentsScreen />);

    expect(await screen.findByText("Aluno 50")).toBeInTheDocument();
    expect(screen.queryByText("Aluno 51")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Carregar mais" }));
    expect(await screen.findByText("Aluno 60")).toBeInTheDocument();
    expect(screen.getByText("Aluno 01")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Carregar mais" }),
    ).not.toBeInTheDocument();
    expect(offsets).toEqual(["0", "50"]);

    fireEvent.change(screen.getByLabelText("Buscar aluno"), {
      target: { value: "aluno0" },
    });
    await waitFor(() =>
      expect(screen.queryByText("Aluno 60")).not.toBeInTheDocument(),
    );
    expect(await screen.findByText("Aluno 09")).toBeInTheDocument();
    expect(offsets.at(-1)).toBe("0");
    server.events.removeAllListeners();
  });

  it("filtra por chip de status no servidor, sem piscar a lista anterior", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("button", { name: "Pendentes" }));
    expect(await screen.findByText("Bruno Aluno")).toBeInTheDocument();
    expect(screen.queryByText("Ana Personal")).not.toBeInTheDocument();
    expect(screen.queryByText("Carla Inácio")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Suspensos" }));
    expect(
      screen.queryByText(/nenhum aluno corresponde/i),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Bruno Aluno")).not.toBeInTheDocument();
    expect(await screen.findByText("Carla Inácio")).toBeInTheDocument();
  });

  it("pede ao servidor os status não encerrados e o objetivo escolhido", async () => {
    server.use(
      serveAthletes([
        makeAthlete(),
        makeAthlete({
          id: "ath_9",
          displayName: "Zé Saiu",
          status: "terminated",
        }),
        makeAthlete({
          id: "ath_2",
          displayName: "Bruno Forte",
          goal: "strength",
        }),
      ]),
    );
    const requests: URLSearchParams[] = [];
    server.events.on("request:start", ({ request }) => {
      if (request.url.includes("/athletes"))
        requests.push(new URL(request.url).searchParams);
    });
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");
    expect(screen.queryByText("Zé Saiu")).not.toBeInTheDocument();
    expect(requests[0].getAll("status")).toEqual([
      "active",
      "pending",
      "suspended",
    ]);

    fireEvent.change(screen.getByLabelText("Filtrar por objetivo"), {
      target: { value: "strength" },
    });
    await waitFor(() =>
      expect(screen.queryByText("Ana Personal")).not.toBeInTheDocument(),
    );
    expect(await screen.findByText("Bruno Forte")).toBeInTheDocument();
    expect(requests.at(-1)?.get("goal")).toBe("strength");
    server.events.removeAllListeners();
  });

  it("falha no 'Carregar mais' mantém as linhas e oferece retry inline", async () => {
    let failNext = true;
    server.use(
      http.get(PATH, ({ request }) => {
        const url = new URL(request.url);
        if (url.searchParams.get("offset") === "50" && failNext) {
          failNext = false;
          return new HttpResponse(null, { status: 500 });
        }
        return HttpResponse.json(pageAthletes(SIXTY, url));
      }),
    );
    renderWithProviders(<StudentsScreen />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Carregar mais" }),
    );

    expect(
      await screen.findByText("Não foi possível carregar mais."),
    ).toBeInTheDocument();
    expect(screen.getByText("Aluno 01")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByText("Aluno 60")).toBeInTheDocument();
  });

  it("não duplica aluno que aparece em duas páginas", async () => {
    server.use(
      http.get(PATH, ({ request }) => {
        const offset = Number(new URL(request.url).searchParams.get("offset"));
        return HttpResponse.json({
          items: offset === 0 ? SIXTY.slice(0, 50) : SIXTY.slice(49),
          total: 60,
        });
      }),
    );
    renderWithProviders(<StudentsScreen />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Carregar mais" }),
    );
    expect(await screen.findByText("Aluno 60")).toBeInTheDocument();
    expect(screen.getAllByText("Aluno 50")).toHaveLength(1);
  });

  it("limita a busca a 100 caracteres", async () => {
    renderWithProviders(<StudentsScreen />);
    expect(screen.getByLabelText("Buscar aluno")).toHaveAttribute(
      "maxlength",
      "100",
    );
  });

  it("'Limpar filtros' restaura a lista", async () => {
    renderWithProviders(<StudentsScreen />);
    await screen.findByText("Ana Personal");

    fireEvent.change(screen.getByLabelText("Buscar aluno"), {
      target: { value: "zzz" },
    });
    expect(
      await screen.findByText(/nenhum aluno corresponde/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /limpar filtros/i }));
    expect(await screen.findByText("Ana Personal")).toBeInTheDocument();
    expect(
      screen.queryByText(/nenhum aluno corresponde/i),
    ).not.toBeInTheDocument();
  });
});
