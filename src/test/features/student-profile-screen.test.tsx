import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StudentProfileScreen } from "@/features/students";
import { API_BASE } from "@/shared/lib/api/client";
import { resetAthletes } from "@/shared/lib/msw/handlers";
import { resetMeasurements } from "@/shared/lib/msw/measurement-handlers";
import {
  resetAssignments,
  resetPlanTemplates,
} from "@/shared/lib/msw/plan-handlers";
import {
  resetWorkoutSessions,
  seedManySessions,
} from "@/shared/lib/msw/workout-session-handlers";
import { server } from "../msw/server";
import { renderWithProviders, renderWithToasts } from "../test-utils";

const ATHLETE_ID = "ath_1";

let mockTabParam: string | null = null;
let mockSessionParam: string | null = null;
const replaceMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, push: pushMock }),
  useSearchParams: () => ({
    get: (key: string) =>
      key === "tab"
        ? mockTabParam
        : key === "session"
          ? mockSessionParam
          : null,
  }),
}));

const pushMock = vi.fn();

afterEach(() => {
  resetAthletes();
  resetPlanTemplates();
  resetAssignments();
  resetMeasurements();
  resetWorkoutSessions();
  mockTabParam = null;
  mockSessionParam = null;
  replaceMock.mockClear();
  pushMock.mockClear();
});

function requestedPaths(): string[] & { unsubscribe: () => void } {
  const paths: string[] = [];
  const listener = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    paths.push(url.pathname + url.search);
  };
  server.events.on("request:start", listener);
  return Object.assign(paths, {
    unsubscribe: () => server.events.removeListener("request:start", listener),
  });
}

describe("StudentProfileScreen (integração MSW)", () => {
  it("mostra o cabeçalho com nome, e-mail e tempo desde o último treino, com a aba Treinos ativa por padrão", async () => {
    renderWithProviders(<StudentProfileScreen athleteId={ATHLETE_ID} />);

    expect(await screen.findByText("Ana Personal")).toBeInTheDocument();
    expect(screen.getByText("ana@ironforge.test")).toBeInTheDocument();
    const header = screen.getByRole("banner");
    expect(await within(header).findByText("Treinou hoje")).toBeInTheDocument();

    const treinosTab = screen.getByRole("tab", { name: "Treinos" });
    expect(treinosTab).toHaveAttribute("aria-selected", "true");
    await screen.findByText("Plano atual");
  });

  it("abre a sessão da URL (?session=) com as séries, rola até ela e foca a linha", async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    mockTabParam = "treinos";
    mockSessionParam = "s1";
    renderWithProviders(<StudentProfileScreen athleteId={ATHLETE_ID} />);

    expect(
      await screen.findByText(/80 kg × 8 reps · RIR 2/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /ocultar séries/i }),
    ).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByRole("button", { name: /ver séries/i })).toHaveLength(
      1,
    );
    expect(scrollIntoView).toHaveBeenCalledWith({
      block: "center",
      behavior: "smooth",
    });
    expect(document.activeElement?.textContent).toMatch(/\d/);
  });

  it("sessão da URL fora da lista deixa todas as linhas fechadas, sem erro", async () => {
    mockTabParam = "treinos";
    mockSessionParam = "sessao-inexistente";
    renderWithProviders(<StudentProfileScreen athleteId={ATHLETE_ID} />);

    expect(
      await screen.findAllByRole("button", { name: /ver séries/i }),
    ).toHaveLength(2);
    expect(
      screen.queryByRole("button", { name: /ocultar séries/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  describe("paginação dos treinos", () => {
    function sessionOffsets(paths: string[]): (string | null)[] {
      return paths
        .filter(
          (path) => path.startsWith("/sessions?") && !path.includes("from="),
        )
        .map((path) => new URLSearchParams(path.split("?")[1]).get("offset"));
    }

    it("'Carregar mais' anexa a próxima página", async () => {
      seedManySessions(25);
      renderWithProviders(<StudentProfileScreen athleteId={ATHLETE_ID} />);

      expect(
        await screen.findAllByRole("button", { name: /ver séries/i }),
      ).toHaveLength(20);
      fireEvent.click(screen.getByRole("button", { name: "Carregar mais" }));

      await waitFor(() =>
        expect(
          screen.getAllByRole("button", { name: /ver séries/i }),
        ).toHaveLength(25),
      );
      expect(
        screen.queryByRole("button", { name: "Carregar mais" }),
      ).not.toBeInTheDocument();
    });

    it("falha no 'Carregar mais' mantém as linhas e oferece retry inline", async () => {
      seedManySessions(25);
      let failNext = true;
      server.use(
        http.get(`${API_BASE}/sessions`, ({ request }) => {
          if (
            new URL(request.url).searchParams.get("offset") === "20" &&
            failNext
          ) {
            failNext = false;
            return new HttpResponse(null, { status: 500 });
          }
        }),
      );
      renderWithProviders(<StudentProfileScreen athleteId={ATHLETE_ID} />);
      fireEvent.click(
        await screen.findByRole("button", { name: "Carregar mais" }),
      );

      expect(
        await screen.findByText("Não foi possível carregar mais."),
      ).toBeInTheDocument();
      expect(
        screen.getAllByRole("button", { name: /ver séries/i }),
      ).toHaveLength(20);
      fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
      await waitFor(() =>
        expect(
          screen.getAllByRole("button", { name: /ver séries/i }),
        ).toHaveLength(25),
      );
    });

    it("?session= na página 3 carrega as páginas 2 e 3 e abre a sessão", async () => {
      Element.prototype.scrollIntoView = vi.fn();
      seedManySessions(50);
      mockSessionParam = "old_45";
      const paths = requestedPaths();
      renderWithProviders(<StudentProfileScreen athleteId={ATHLETE_ID} />);

      expect(
        await screen.findByRole("button", { name: /ocultar séries/i }),
      ).toHaveAttribute("aria-expanded", "true");
      expect(
        screen.getAllByRole("button", { name: /ver séries/i }),
      ).toHaveLength(49);
      expect(sessionOffsets(paths)).toEqual(["0", "20", "40"]);
      paths.unsubscribe();
    });

    it("?session= desconhecida para no fim da lista sem abrir nada", async () => {
      seedManySessions(50);
      mockSessionParam = "sessao-inexistente";
      const paths = requestedPaths();
      renderWithProviders(<StudentProfileScreen athleteId={ATHLETE_ID} />);

      await waitFor(() =>
        expect(
          screen.getAllByRole("button", { name: /ver séries/i }),
        ).toHaveLength(50),
      );
      expect(
        screen.queryByRole("button", { name: /ocultar séries/i }),
      ).not.toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(sessionOffsets(paths)).toEqual(["0", "20", "40"]);
      paths.unsubscribe();
    });

    it("a busca automática pela sessão para em 10 páginas", async () => {
      const startedAt = new Date().toISOString();
      server.use(
        http.get(`${API_BASE}/sessions`, ({ request }) => {
          const offset = Number(
            new URL(request.url).searchParams.get("offset"),
          );
          const session = {
            id: `page_${offset}`,
            athleteId: ATHLETE_ID,
            assignedPlanId: null,
            planDayId: null,
            startedAt,
            endedAt: null,
            bodyweightKg: null,
            perceivedFatigue: null,
            notes: null,
            version: 1,
            createdAt: startedAt,
            updatedAt: startedAt,
            setCount: 0,
          };
          return HttpResponse.json({
            items: [session],
            total: 1000,
            limit: 20,
            offset,
          });
        }),
      );
      mockSessionParam = "sessao-inexistente";
      const paths = requestedPaths();
      renderWithProviders(<StudentProfileScreen athleteId={ATHLETE_ID} />);

      await waitFor(() =>
        expect(
          screen.getAllByRole("button", { name: /ver séries/i }),
        ).toHaveLength(10),
      );
      expect(
        screen.getByRole("button", { name: "Carregar mais" }),
      ).toBeEnabled();
      expect(sessionOffsets(paths)).toHaveLength(10);
      paths.unsubscribe();
    });
  });

  it("sem ?session as linhas começam fechadas", async () => {
    renderWithProviders(<StudentProfileScreen athleteId={ATHLETE_ID} />);

    expect(
      await screen.findAllByRole("button", { name: /ver séries/i }),
    ).toHaveLength(2);
    expect(
      screen.queryByRole("button", { name: /ocultar séries/i }),
    ).not.toBeInTheDocument();
  });

  it("o link de voltar aponta para a lista de alunos", async () => {
    renderWithProviders(<StudentProfileScreen athleteId={ATHLETE_ID} />);
    await screen.findByText("Ana Personal");

    expect(screen.getByRole("link", { name: /alunos/i })).toHaveAttribute(
      "href",
      "/students",
    );
  });

  it("abre direto em Medidas quando a URL traz ?tab=medidas", async () => {
    mockTabParam = "medidas";
    renderWithProviders(<StudentProfileScreen athleteId={ATHLETE_ID} />);

    await screen.findByText("Ana Personal");
    expect(screen.getByRole("tab", { name: "Medidas" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await screen.findByText("Medidas e fotos");
  });

  it("valor inválido de ?tab cai em Treinos sem quebrar", async () => {
    mockTabParam = "dieta-inexistente";
    renderWithProviders(<StudentProfileScreen athleteId={ATHLETE_ID} />);

    await screen.findByText("Ana Personal");
    expect(screen.getByRole("tab", { name: "Treinos" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("trocar de aba muda o painel e atualiza a URL", async () => {
    renderWithProviders(<StudentProfileScreen athleteId={ATHLETE_ID} />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("tab", { name: "Perfil" }));

    expect(screen.getByRole("tab", { name: "Perfil" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(await screen.findByLabelText("Objetivo")).toBeInTheDocument();
    expect(replaceMock).toHaveBeenCalledWith(
      `/students/${ATHLETE_ID}?tab=perfil`,
      { scroll: false },
    );
  });

  it("navegação por teclado (seta direita) troca de aba", async () => {
    renderWithProviders(<StudentProfileScreen athleteId={ATHLETE_ID} />);
    await screen.findByText("Ana Personal");

    const treinosTab = screen.getByRole("tab", { name: "Treinos" });
    treinosTab.focus();
    fireEvent.keyDown(treinosTab, { key: "ArrowRight" });

    expect(screen.getByRole("tab", { name: "Dieta" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await screen.findByText("Dieta atual");
  });

  it("com Medidas ativa, a query de plano (Treinos) não roda", async () => {
    mockTabParam = "medidas";
    const paths = requestedPaths();
    renderWithProviders(<StudentProfileScreen athleteId={ATHLETE_ID} />);

    await screen.findByText("Medidas e fotos");
    expect(paths.some((p) => p.startsWith("/assignments"))).toBe(false);
    paths.unsubscribe();
  });

  it("com Treinos ativa, a query de medidas não roda", async () => {
    const paths = requestedPaths();
    renderWithProviders(<StudentProfileScreen athleteId={ATHLETE_ID} />);

    await screen.findByText("Plano atual");
    expect(paths.some((p) => p.includes("/measurements"))).toBe(false);
    paths.unsubscribe();
  });

  it("aluno inexistente mostra estado próprio de 404, sem ficar em carregando eterno", async () => {
    renderWithProviders(<StudentProfileScreen athleteId="nao-existe" />);

    expect(
      await screen.findByText(/aluno não encontrado/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /voltar para alunos/i }),
    ).toHaveAttribute("href", "/students");
  });

  it("erro genérico mostra alerta com retry", async () => {
    server.use(
      http.get(
        `${API_BASE}/athletes/:id`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    renderWithProviders(<StudentProfileScreen athleteId={ATHLETE_ID} />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /não foi possível carregar este aluno/i,
    );
  });

  it("o formulário de perfil não perde o que foi digitado ao trocar de aba e voltar", async () => {
    renderWithProviders(<StudentProfileScreen athleteId={ATHLETE_ID} />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("tab", { name: "Perfil" }));
    const restrictionsField = await screen.findByLabelText(/restrições/i);
    fireEvent.change(restrictionsField, {
      target: { value: "hérnia de disco" },
    });

    fireEvent.click(screen.getByRole("tab", { name: "Treinos" }));
    await screen.findByText("Plano atual");

    fireEvent.click(screen.getByRole("tab", { name: "Perfil" }));
    expect(await screen.findByLabelText(/restrições/i)).toHaveValue(
      "hérnia de disco",
    );
  });

  it("salva o perfil via PATCH a partir da aba Perfil", async () => {
    renderWithToasts(<StudentProfileScreen athleteId={ATHLETE_ID} />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("tab", { name: "Perfil" }));
    const goalSelect = await screen.findByLabelText("Objetivo");
    fireEvent.change(goalSelect, { target: { value: "cutting" } });
    fireEvent.click(screen.getByRole("button", { name: /salvar alterações/i }));

    const toastRegion = await screen.findByRole("status", {
      name: "Notificações",
    });
    expect(
      within(toastRegion).getByText(/alterações salvas/i),
    ).toBeInTheDocument();
  });

  it("remove o aluno pela zona de risco da aba Perfil e volta para a lista", async () => {
    renderWithToasts(<StudentProfileScreen athleteId={ATHLETE_ID} />);
    await screen.findByText("Ana Personal");

    fireEvent.click(screen.getByRole("tab", { name: "Perfil" }));
    fireEvent.click(
      await screen.findByRole("button", { name: /remover aluno/i }),
    );

    fireEvent.click(await screen.findByRole("button", { name: /^remover$/i }));

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/students"));
  });
});
