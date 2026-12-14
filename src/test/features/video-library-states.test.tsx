import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { useUploadQueueStore, VideoLibrary } from "@/features/videos";
import { API_BASE } from "@/shared/lib/api/client";
import { saveSession } from "@/shared/lib/auth/session";
import { TEST_SESSION } from "@/shared/lib/msw/auth-handlers";
import { devVideos, resetVideos } from "@/shared/lib/msw/video-handlers";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";

const YOUTUBE_URL = "https://www.youtube.com/watch?v=abc12345678";

function serveVideos(items: ReturnType<typeof devVideos>) {
  server.use(
    http.get(`${API_BASE}/videos`, ({ request }) => {
      const mine = new URL(request.url).searchParams.get("owner") === "mine";
      const owned = items.filter((video) => (video.coachId !== null) === mine);
      return HttpResponse.json({ items: owned, total: owned.length });
    }),
  );
}

async function renderLoaded() {
  renderWithProviders(<VideoLibrary />);
  await screen.findByText("Agachamento livre — técnica");
}

beforeEach(() => {
  resetVideos();
  useUploadQueueStore.getState().reset();
  window.localStorage.clear();
  saveSession(TEST_SESSION);
});

afterEach(() => {
  resetVideos();
  useUploadQueueStore.getState().reset();
  window.localStorage.clear();
});

describe("VideoLibrary — error, empty and connection states", () => {
  it("shows an error with a retry that reloads the list", async () => {
    server.use(
      http.get(
        `${API_BASE}/videos`,
        () =>
          HttpResponse.json(
            { error: { code: "BOOM", message: "boom", details: {} } },
            { status: 500 },
          ),
        {
          once: true,
        },
      ),
    );
    renderWithProviders(<VideoLibrary />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível carregar seus vídeos.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(
      await screen.findByText("Agachamento livre — técnica"),
    ).toBeInTheDocument();
  });

  it("with no videos at all, invites the coach to add one or browse the catalog", async () => {
    serveVideos([]);
    renderWithProviders(<VideoLibrary />);

    expect(
      await screen.findByText("Sua biblioteca começa com um link"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ver o catálogo" }));
    fireEvent.click(
      screen.getAllByRole("button", { name: /adicionar vídeo/i })[1],
    );
    expect(
      await screen.findByPlaceholderText("Cole o link aqui"),
    ).toBeInTheDocument();
  });

  it("says the catalog is empty when the platform has no videos", async () => {
    serveVideos(devVideos().filter((video) => video.coachId !== null));
    await renderLoaded();

    fireEvent.click(screen.getByRole("tab", { name: /catálogo ironforge/i }));
    expect(
      await screen.findByText("O catálogo IronForge ainda não tem vídeos."),
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText("Filtrar por status"),
    ).not.toBeInTheDocument();
  });

  it("opens the add sheet from the empty own-videos state", async () => {
    serveVideos(devVideos().filter((video) => video.coachId === null));
    renderWithProviders(<VideoLibrary />);

    await screen.findByText("Você ainda não adicionou nenhum vídeo.");
    const buttons = screen.getAllByRole("button", { name: /adicionar vídeo/i });
    fireEvent.click(buttons[buttons.length - 1]);
    expect(
      await screen.findByPlaceholderText("Cole o link aqui"),
    ).toBeInTheDocument();
  });

  it("warns while offline and clears the warning when the connection returns", async () => {
    await renderLoaded();

    act(() => {
      window.dispatchEvent(new Event("offline"));
    });
    expect(
      screen.getByText(
        "Você está sem conexão. Os envios continuam quando a conexão voltar.",
      ),
    ).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new Event("online"));
    });
    expect(
      screen.queryByText(/você está sem conexão/i),
    ).not.toBeInTheDocument();
  });
});

describe("VideoLibrary — filters and selection", () => {
  it("filters by performer, status and source, then clears every filter", async () => {
    await renderLoaded();

    fireEvent.change(screen.getByLabelText("Filtrar por executante"), {
      target: { value: "female" },
    });
    fireEvent.change(screen.getByLabelText("Filtrar por status"), {
      target: { value: "error" },
    });
    fireEvent.change(screen.getByLabelText("Filtrar por origem"), {
      target: { value: "upload" },
    });

    fireEvent.click(
      await screen.findByRole("button", { name: "Limpar filtros" }),
    );
    expect(
      await screen.findByText("Agachamento livre — técnica"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Filtrar por status")).toHaveValue("");
  });

  it("selects all, toggles one off and cancels the selection", async () => {
    await renderLoaded();

    fireEvent.click(screen.getByLabelText("Selecionar todos os vídeos"));
    const total = screen.getAllByRole("checkbox", {
      name: /^Selecionar (?!todos)/,
    }).length;
    expect(screen.getByText(`${total} selecionados`)).toBeInTheDocument();

    fireEvent.click(
      screen.getByLabelText("Selecionar Agachamento livre — técnica"),
    );
    expect(
      screen.getByText(`${total - 1} selecionado${total - 1 > 1 ? "s" : ""}`),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Selecionar todos os vídeos"));
    fireEvent.click(screen.getByLabelText("Selecionar todos os vídeos"));
    expect(
      screen.queryByRole("button", { name: "Cancelar seleção" }),
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByLabelText("Selecionar Agachamento livre — técnica"),
    );
    expect(screen.getByText("1 selecionado")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar seleção" }));
    expect(screen.queryByText("1 selecionado")).not.toBeInTheDocument();
  });

  it("previews a catalog video and opens the link modal from Usar", async () => {
    await renderLoaded();
    fireEvent.click(screen.getByRole("tab", { name: /catálogo ironforge/i }));

    fireEvent.click(
      await screen.findByRole("button", {
        name: "Pré-visualizar Remada curvada com barra",
      }),
    );
    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "Remada curvada com barra",
      }),
    ).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", {
          level: 2,
          name: "Remada curvada com barra",
        }),
      ).not.toBeInTheDocument(),
    );

    fireEvent.click(screen.getAllByRole("button", { name: /usar/i })[0]);
    expect(
      await screen.findByRole("heading", { name: "Vincular a exercício" }),
    ).toBeInTheDocument();
  });
});

describe("VideoLibrary — global paste", () => {
  it("opens the add sheet prefilled when a YouTube link is pasted outside a field", async () => {
    await renderLoaded();

    fireEvent.paste(document.body, {
      clipboardData: { getData: () => YOUTUBE_URL },
    });
    expect(await screen.findByPlaceholderText("Cole o link aqui")).toHaveValue(
      YOUTUBE_URL,
    );
  });

  it("ignores pastes into fields and text that is not a YouTube link", async () => {
    await renderLoaded();

    fireEvent.paste(screen.getByLabelText("Buscar por título"), {
      clipboardData: { getData: () => YOUTUBE_URL },
    });
    fireEvent.paste(document.body, {
      clipboardData: { getData: () => "texto qualquer" },
    });
    fireEvent.paste(document.body);
    expect(
      screen.queryByPlaceholderText("Cole o link aqui"),
    ).not.toBeInTheDocument();
  });
});
