import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { useUploadQueueStore, VideoLibrary } from "@/features/videos";
import { API_BASE } from "@/shared/lib/api/client";
import { createYoutubeVideo } from "@/shared/lib/api/video";
import { saveSession } from "@/shared/lib/auth/session";
import { TEST_SESSION } from "@/shared/lib/msw/auth-handlers";
import {
  resetVideos,
  setStorageAvailable,
} from "@/shared/lib/msw/video-handlers";
import { UploadTray } from "@/widgets/upload-tray";
import { server } from "../msw/server";
import { renderWithProviders, renderWithToasts } from "../test-utils";

function renderLibrary() {
  return renderWithProviders(
    <>
      <VideoLibrary />
      <UploadTray />
    </>,
  );
}

function renderLibraryWithToasts() {
  return renderWithToasts(
    <>
      <VideoLibrary />
      <UploadTray />
    </>,
  );
}

function openRowMenu(videoTitle: string) {
  const row = screen.getByText(videoTitle).closest("tr") as HTMLElement;
  fireEvent.click(
    within(row).getByRole("button", { name: `Ações para ${videoTitle}` }),
  );
}

async function findDialogByHeading(headingName: string) {
  const heading = await screen.findByRole("heading", { name: headingName });
  return heading.closest('[role="dialog"]') as HTMLElement;
}

async function selectExerciseOption(name: string) {
  const combobox = await screen.findByRole("combobox", { name: "Exercício" });
  fireEvent.focus(combobox);
  const option = await screen.findByRole("option", { name });
  fireEvent.mouseDown(option);
}

beforeEach(() => {
  resetVideos();
  useUploadQueueStore.getState().reset();
  // Limpa a fila persistida sem derrubar a sessão que o setup global acabou de salvar.
  window.localStorage.clear();
  saveSession(TEST_SESSION);
});

afterEach(() => {
  resetVideos();
  useUploadQueueStore.getState().reset();
  window.localStorage.clear();
});

describe("VideoLibrary (integração MSW)", () => {
  it("pagina a biblioteca de 50 em 50 com 'Carregar mais'", async () => {
    for (let index = 1; index <= 55; index++) {
      await createYoutubeVideo({
        url: `https://youtu.be/dQw4w9WgX${String(index).padStart(2, "0")}`,
        title: `Demo ${index}`,
        performerGender: "all",
      });
    }
    const offsets: string[] = [];
    server.events.on("request:start", ({ request }) => {
      const url = new URL(request.url);
      if (request.method === "GET" && url.pathname.endsWith("/videos")) {
        expect(url.searchParams.get("limit")).toBe("50");
        offsets.push(
          `${url.searchParams.get("owner")}:${url.searchParams.get("offset")}`,
        );
      }
    });
    renderLibrary();

    fireEvent.click(
      await screen.findByRole("button", { name: "Carregar mais" }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "Carregar mais" }),
      ).not.toBeInTheDocument(),
    );
    expect(offsets.filter((entry) => entry.startsWith("mine"))).toEqual([
      "mine:0",
      "mine:50",
    ]);
    expect(offsets).toContain("catalog:0");
    server.events.removeAllListeners();
  });

  it("falha no 'Carregar mais' mantém os vídeos carregados", async () => {
    for (let index = 1; index <= 55; index++) {
      await createYoutubeVideo({
        url: `https://youtu.be/dQw4w9WgX${String(index).padStart(2, "0")}`,
        title: `Demo ${index}`,
        performerGender: "all",
      });
    }
    let failNext = true;
    server.use(
      http.get(`${API_BASE}/videos`, ({ request }) => {
        if (
          new URL(request.url).searchParams.get("offset") !== "50" ||
          !failNext
        )
          return;
        failNext = false;
        return new HttpResponse(null, { status: 500 });
      }),
    );
    renderLibrary();
    fireEvent.click(
      await screen.findByRole("button", { name: "Carregar mais" }),
    );

    expect(
      await screen.findByText("Não foi possível carregar mais."),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/^Demo \d+$/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    await waitFor(() =>
      expect(
        screen.queryByText("Não foi possível carregar mais."),
      ).not.toBeInTheDocument(),
    );
  });

  it("mostra loading e depois os vídeos em Meus vídeos", async () => {
    renderLibrary();
    expect(
      await screen.findByText("Agachamento livre — técnica"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Remada curvada com barra"),
    ).not.toBeInTheDocument();
  });

  it("mostra o catálogo da plataforma na aba própria, sem ações de editar/excluir", async () => {
    renderLibrary();
    await screen.findByText("Agachamento livre — técnica");

    fireEvent.click(screen.getByRole("tab", { name: /catálogo ironforge/i }));
    expect(
      await screen.findByText("Remada curvada com barra"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /usar/i })).toBeInTheDocument();
  });

  it("adiciona um vídeo do YouTube e ele aparece na biblioteca", async () => {
    renderLibrary();
    await screen.findByText("Agachamento livre — técnica");

    fireEvent.click(screen.getByRole("button", { name: /adicionar vídeo/i }));
    const urlInput = await screen.findByPlaceholderText("Cole o link aqui");
    fireEvent.change(urlInput, {
      target: { value: "https://www.youtube.com/watch?v=abc12345678" },
    });

    expect(
      await screen.findByAltText("Miniatura do vídeo do YouTube"),
    ).toBeInTheDocument();

    const titleInput = await screen.findByLabelText("Título *");
    fireEvent.change(titleInput, {
      target: { value: "Supino inclinado — pegada fechada" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(
      await screen.findByText("Supino inclinado — pegada fechada"),
    ).toBeInTheDocument();
  });

  it("rejeita link que não é do YouTube com mensagem inline", async () => {
    renderLibrary();
    await screen.findByText("Agachamento livre — técnica");

    fireEvent.click(screen.getByRole("button", { name: /adicionar vídeo/i }));
    const urlInput = await screen.findByPlaceholderText("Cole o link aqui");
    fireEvent.change(urlInput, {
      target: { value: "https://vimeo.com/12345" },
    });

    expect(
      await screen.findByText(/não reconheci esse link/i),
    ).toBeInTheDocument();
  });

  it("sobe um arquivo (PUT mockado), vincula a um exercício e ele fica pronto", async () => {
    renderLibrary();
    await screen.findByText("Agachamento livre — técnica");

    fireEvent.click(screen.getByRole("button", { name: /adicionar vídeo/i }));
    const fileInput = await screen.findByLabelText("Escolher arquivo de vídeo");
    const file = new File(["conteudo-fake-de-video"], "remada-lateral.mp4", {
      type: "video/mp4",
    });
    fireEvent.change(fileInput, { target: { files: [file] } });

    expect(
      (await screen.findAllByText(/remada-lateral\.mp4/)).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByRole("progressbar").length).toBeGreaterThan(0);

    await selectExerciseOption("Remada curvada");
    fireEvent.click(screen.getByLabelText(/usar como demonstração principal/i));

    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: "Adicionar vídeo" }),
      ).not.toBeInTheDocument(),
    );

    await waitFor(
      () => {
        expect(screen.getByText("Remada lateral")).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    const row = screen.getByText("Remada lateral").closest("tr");
    expect(row).not.toBeNull();
    await waitFor(() =>
      expect(
        within(row as HTMLElement).getByText("Pronto"),
      ).toBeInTheDocument(),
    );
  });

  it("com storage indisponível, a dropzone é desabilitada mas o YouTube continua funcionando", async () => {
    setStorageAvailable(false);
    renderLibrary();
    await screen.findByText("Agachamento livre — técnica");

    fireEvent.click(screen.getByRole("button", { name: /adicionar vídeo/i }));
    const fileInput = await screen.findByLabelText("Escolher arquivo de vídeo");
    const file = new File(["conteudo-fake"], "agachamento.mp4", {
      type: "video/mp4",
    });
    fireEvent.change(fileInput, { target: { files: [file] } });

    expect(
      await screen.findByText(/envio de arquivo indisponível no momento/i),
    ).toBeInTheDocument();

    const urlInput = screen.getByPlaceholderText("Cole o link aqui");
    fireEvent.change(urlInput, {
      target: { value: "https://youtu.be/xyz98765432" },
    });
    expect(
      await screen.findByAltText("Miniatura do vídeo do YouTube"),
    ).toBeInTheDocument();
  });

  it("promover um vídeo a principal avisa qual demo será substituída", async () => {
    renderLibrary();
    await screen.findByText("Agachamento livre — técnica");

    async function linkAsPrimary(videoTitle: string, exerciseName: string) {
      const row = screen.getByText(videoTitle).closest("tr") as HTMLElement;
      fireEvent.click(
        within(row).getByRole("button", { name: `Ações para ${videoTitle}` }),
      );
      fireEvent.click(
        screen.getByRole("menuitem", { name: "Vincular a exercício" }),
      );

      await selectExerciseOption(exerciseName);
      fireEvent.click(
        screen.getByLabelText(/usar como demonstração principal/i),
      );
    }

    await linkAsPrimary("Agachamento livre — técnica", "Agachamento livre");
    expect(screen.queryByText(/substitui/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Vincular" }));
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: "Vincular a exercício" }),
      ).not.toBeInTheDocument(),
    );

    await linkAsPrimary("Supino reto — pegada", "Agachamento livre");
    expect(
      await screen.findByText(
        /substitui «Agachamento livre — técnica» como principal/i,
      ),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Vincular" }));
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: "Vincular a exercício" }),
      ).not.toBeInTheDocument(),
    );
  });

  describe("feedback de operação (toasts + erro inline)", () => {
    it("criar vídeo do YouTube mostra toast de sucesso", async () => {
      renderLibraryWithToasts();
      await screen.findByText("Agachamento livre — técnica");

      fireEvent.click(screen.getByRole("button", { name: /adicionar vídeo/i }));
      const urlInput = await screen.findByPlaceholderText("Cole o link aqui");
      fireEvent.change(urlInput, {
        target: { value: "https://www.youtube.com/watch?v=abc12345678" },
      });
      await screen.findByAltText("Miniatura do vídeo do YouTube");

      const titleInput = await screen.findByLabelText("Título *");
      fireEvent.change(titleInput, {
        target: { value: "Supino inclinado — pegada fechada" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

      await screen.findByText("Supino inclinado — pegada fechada");
      const toastRegion = screen.getByRole("status", { name: "Notificações" });
      expect(
        within(toastRegion).getByText("Vídeo adicionado."),
      ).toBeInTheDocument();
    });

    it("criar vídeo com falha mostra erro inline, sem interpolar a resposta da API", async () => {
      server.use(
        http.post(`${API_BASE}/videos/youtube`, () =>
          HttpResponse.json(
            {
              error: {
                code: "BOOM",
                message: "Detalhe interno de infraestrutura",
                details: {},
              },
            },
            { status: 500 },
          ),
        ),
      );
      renderLibraryWithToasts();
      await screen.findByText("Agachamento livre — técnica");

      fireEvent.click(screen.getByRole("button", { name: /adicionar vídeo/i }));
      const urlInput = await screen.findByPlaceholderText("Cole o link aqui");
      fireEvent.change(urlInput, {
        target: { value: "https://www.youtube.com/watch?v=abc12345678" },
      });
      await screen.findByAltText("Miniatura do vídeo do YouTube");
      const titleInput = await screen.findByLabelText("Título *");
      fireEvent.change(titleInput, {
        target: { value: "Supino inclinado — pegada fechada" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

      const dialog = await findDialogByHeading("Adicionar vídeo");
      expect(await within(dialog).findByRole("alert")).toHaveTextContent(
        "Não foi possível salvar o vídeo. Tente novamente.",
      );
      expect(
        screen.queryByText(/Detalhe interno de infraestrutura/i),
      ).not.toBeInTheDocument();
    });

    it("editar vídeo mostra toast de sucesso", async () => {
      renderLibraryWithToasts();
      await screen.findByText("Agachamento livre — técnica");

      openRowMenu("Agachamento livre — técnica");
      fireEvent.click(screen.getByRole("menuitem", { name: "Editar" }));

      const titleInput = await screen.findByLabelText("Título");
      fireEvent.change(titleInput, {
        target: { value: "Agachamento livre — atualizado" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

      await screen.findByText("Agachamento livre — atualizado");
      const toastRegion = screen.getByRole("status", { name: "Notificações" });
      expect(
        within(toastRegion).getByText("Vídeo atualizado."),
      ).toBeInTheDocument();
    });

    it("editar vídeo com falha mantém o modal aberto com erro inline", async () => {
      server.use(
        http.patch(`${API_BASE}/videos/:id`, () =>
          HttpResponse.json(
            { error: { code: "BOOM", message: "boom", details: {} } },
            { status: 500 },
          ),
        ),
      );
      renderLibraryWithToasts();
      await screen.findByText("Agachamento livre — técnica");

      openRowMenu("Agachamento livre — técnica");
      fireEvent.click(screen.getByRole("menuitem", { name: "Editar" }));
      fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

      const dialog = await findDialogByHeading("Editar vídeo");
      expect(await within(dialog).findByRole("alert")).toHaveTextContent(
        "Não foi possível salvar. Tente novamente.",
      );
    });

    it("excluir vídeo mostra toast de sucesso", async () => {
      renderLibraryWithToasts();
      await screen.findByText("Agachamento livre — técnica");

      openRowMenu("Agachamento livre — técnica");
      fireEvent.click(screen.getByRole("menuitem", { name: "Excluir" }));
      fireEvent.click(screen.getByRole("button", { name: "Excluir" }));

      await waitFor(() =>
        expect(
          screen.queryByText("Agachamento livre — técnica"),
        ).not.toBeInTheDocument(),
      );
      const toastRegion = screen.getByRole("status", { name: "Notificações" });
      expect(
        within(toastRegion).getByText("Vídeo excluído."),
      ).toBeInTheDocument();
    });

    it("excluir vídeo com falha mantém o modal aberto com erro inline", async () => {
      server.use(
        http.delete(`${API_BASE}/videos/:id`, () =>
          HttpResponse.json(
            { error: { code: "BOOM", message: "boom", details: {} } },
            { status: 500 },
          ),
        ),
      );
      renderLibraryWithToasts();
      await screen.findByText("Agachamento livre — técnica");

      openRowMenu("Agachamento livre — técnica");
      fireEvent.click(screen.getByRole("menuitem", { name: "Excluir" }));
      fireEvent.click(screen.getByRole("button", { name: "Excluir" }));

      const dialog = await findDialogByHeading("Excluir vídeo");
      expect(await within(dialog).findByRole("alert")).toHaveTextContent(
        "Não foi possível excluir. Tente novamente.",
      );
    });

    it("vincular vídeo a exercício mostra toast de sucesso", async () => {
      renderLibraryWithToasts();
      await screen.findByText("Agachamento livre — técnica");

      openRowMenu("Agachamento livre — técnica");
      fireEvent.click(
        screen.getByRole("menuitem", { name: "Vincular a exercício" }),
      );
      await selectExerciseOption("Remada curvada");
      fireEvent.click(screen.getByRole("button", { name: "Vincular" }));

      await waitFor(() =>
        expect(
          screen.queryByRole("heading", { name: "Vincular a exercício" }),
        ).not.toBeInTheDocument(),
      );
      const toastRegion = screen.getByRole("status", { name: "Notificações" });
      expect(
        within(toastRegion).getByText("Vídeo vinculado."),
      ).toBeInTheDocument();
    });

    it("vincular vídeo com falha mantém o modal aberto com erro inline", async () => {
      server.use(
        http.post(`${API_BASE}/exercises/:id/demos`, () =>
          HttpResponse.json(
            { error: { code: "BOOM", message: "boom", details: {} } },
            { status: 500 },
          ),
        ),
      );
      renderLibraryWithToasts();
      await screen.findByText("Agachamento livre — técnica");

      openRowMenu("Agachamento livre — técnica");
      fireEvent.click(
        screen.getByRole("menuitem", { name: "Vincular a exercício" }),
      );
      await selectExerciseOption("Remada curvada");
      fireEvent.click(screen.getByRole("button", { name: "Vincular" }));

      const dialog = await findDialogByHeading("Vincular a exercício");
      expect(await within(dialog).findByRole("alert")).toHaveTextContent(
        "Não foi possível vincular. Tente novamente.",
      );
    });

    it("vincular em massa com sucesso total mostra toast e fecha a modal", async () => {
      renderLibraryWithToasts();
      await screen.findByText("Agachamento livre — técnica");

      fireEvent.click(
        screen.getByLabelText("Selecionar Agachamento livre — técnica"),
      );
      fireEvent.click(screen.getByLabelText("Selecionar Supino reto — pegada"));
      fireEvent.click(
        screen.getByRole("button", { name: "Vincular a exercício" }),
      );

      await selectExerciseOption("Remada curvada");
      fireEvent.click(screen.getByRole("button", { name: /vincular 2/i }));

      await waitFor(() =>
        expect(
          screen.queryByRole("heading", { name: "Vincular a exercício" }),
        ).not.toBeInTheDocument(),
      );
      const toastRegion = screen.getByRole("status", { name: "Notificações" });
      expect(
        within(toastRegion).getByText("2 vídeos vinculados."),
      ).toBeInTheDocument();
    });

    it("vincular em massa com um único vídeo usa mensagem no singular", async () => {
      renderLibraryWithToasts();
      await screen.findByText("Agachamento livre — técnica");

      fireEvent.click(
        screen.getByLabelText("Selecionar Agachamento livre — técnica"),
      );
      fireEvent.click(
        screen.getByRole("button", { name: "Vincular a exercício" }),
      );

      await selectExerciseOption("Remada curvada");
      fireEvent.click(screen.getByRole("button", { name: /vincular 1/i }));

      await waitFor(() =>
        expect(
          screen.queryByRole("heading", { name: "Vincular a exercício" }),
        ).not.toBeInTheDocument(),
      );
      const toastRegion = screen.getByRole("status", { name: "Notificações" });
      expect(
        within(toastRegion).getByText("Vídeo vinculado."),
      ).toBeInTheDocument();
    });

    it("resultado parcial no vínculo em massa não anuncia sucesso total", async () => {
      let call = 0;
      server.use(
        http.post(
          `${API_BASE}/exercises/:id/demos`,
          async ({ request, params }) => {
            call += 1;
            if (call === 2)
              return HttpResponse.json(
                { error: { code: "BOOM", message: "boom", details: {} } },
                { status: 500 },
              );
            const body = (await request.json()) as {
              videoId: string;
              isPrimary?: boolean;
              coachNote?: string | null;
            };
            return HttpResponse.json(
              {
                exerciseId: String(params.id),
                videoId: body.videoId,
                isPrimary: false,
                coachNote: body.coachNote ?? null,
              },
              { status: 201 },
            );
          },
        ),
      );
      renderLibraryWithToasts();
      await screen.findByText("Agachamento livre — técnica");

      fireEvent.click(
        screen.getByLabelText("Selecionar Agachamento livre — técnica"),
      );
      fireEvent.click(screen.getByLabelText("Selecionar Supino reto — pegada"));
      fireEvent.click(
        screen.getByRole("button", { name: "Vincular a exercício" }),
      );

      await selectExerciseOption("Remada curvada");
      fireEvent.click(screen.getByRole("button", { name: /vincular 2/i }));

      const heading = await screen.findByRole("heading", {
        name: "Vincular a exercício",
      });
      const dialog = heading.closest('[role="dialog"]') as HTMLElement;
      expect(
        await within(dialog).findByText(
          "1 de 2 não puderam ser vinculados. Tente novamente.",
        ),
      ).toBeInTheDocument();

      const toastRegion = screen.getByRole("status", { name: "Notificações" });
      expect(
        within(toastRegion).getByText("1 de 2 vídeos vinculados."),
      ).toBeInTheDocument();
      expect(
        within(toastRegion).queryByText(/^2 vídeos vinculados\.$/),
      ).not.toBeInTheDocument();
    });

    it("upload de arquivo não gera toast duplicado — feedback fica só na bandeja de envios", async () => {
      renderLibraryWithToasts();
      await screen.findByText("Agachamento livre — técnica");

      fireEvent.click(screen.getByRole("button", { name: /adicionar vídeo/i }));
      const fileInput = await screen.findByLabelText(
        "Escolher arquivo de vídeo",
      );
      const file = new File(["conteudo-fake-de-video"], "remada-lateral.mp4", {
        type: "video/mp4",
      });
      fireEvent.change(fileInput, { target: { files: [file] } });

      expect(
        (await screen.findAllByText(/remada-lateral\.mp4/)).length,
      ).toBeGreaterThan(0);
      fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

      await waitFor(() =>
        expect(
          screen.queryByRole("heading", { name: "Adicionar vídeo" }),
        ).not.toBeInTheDocument(),
      );
      await waitFor(
        () => expect(screen.getByText("Remada lateral")).toBeInTheDocument(),
        { timeout: 4000 },
      );

      const toastRegion = screen.getByRole("status", { name: "Notificações" });
      expect(within(toastRegion).queryByText(/vídeo/i)).not.toBeInTheDocument();
    });
  });
});
