import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { renderWithProviders } from "../test-utils";
import { VideoLibrary, useUploadQueueStore } from "@/features/videos";
import { UploadTray } from "@/widgets/upload-tray";
import { resetVideos, setStorageAvailable } from "@/shared/lib/msw/video-handlers";
import { saveSession } from "@/shared/lib/auth/session";
import { TEST_SESSION } from "@/shared/lib/msw/auth-handlers";

function renderLibrary() {
  return renderWithProviders(
    <>
      <VideoLibrary />
      <UploadTray />
    </>,
  );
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
  it("mostra loading e depois os vídeos em Meus vídeos", async () => {
    renderLibrary();
    expect(await screen.findByText("Agachamento livre — técnica")).toBeInTheDocument();
    expect(screen.queryByText("Remada curvada com barra")).not.toBeInTheDocument();
  });

  it("mostra o catálogo da plataforma na aba própria, sem ações de editar/excluir", async () => {
    renderLibrary();
    await screen.findByText("Agachamento livre — técnica");

    fireEvent.click(screen.getByRole("tab", { name: /catálogo ironforge/i }));
    expect(await screen.findByText("Remada curvada com barra")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /usar/i })).toBeInTheDocument();
  });

  it("adiciona um vídeo do YouTube e ele aparece na biblioteca", async () => {
    renderLibrary();
    await screen.findByText("Agachamento livre — técnica");

    fireEvent.click(screen.getByRole("button", { name: /adicionar vídeo/i }));
    const urlInput = await screen.findByPlaceholderText("Cole o link aqui");
    fireEvent.change(urlInput, { target: { value: "https://www.youtube.com/watch?v=abc12345678" } });

    expect(await screen.findByAltText("Miniatura do vídeo do YouTube")).toBeInTheDocument();

    const titleInput = await screen.findByLabelText("Título *");
    fireEvent.change(titleInput, { target: { value: "Supino inclinado — pegada fechada" } });

    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByText("Supino inclinado — pegada fechada")).toBeInTheDocument();
  });

  it("rejeita link que não é do YouTube com mensagem inline", async () => {
    renderLibrary();
    await screen.findByText("Agachamento livre — técnica");

    fireEvent.click(screen.getByRole("button", { name: /adicionar vídeo/i }));
    const urlInput = await screen.findByPlaceholderText("Cole o link aqui");
    fireEvent.change(urlInput, { target: { value: "https://vimeo.com/12345" } });

    expect(await screen.findByText(/não reconheci esse link/i)).toBeInTheDocument();
  });

  it("sobe um arquivo (PUT mockado), vincula a um exercício e ele fica pronto", async () => {
    renderLibrary();
    await screen.findByText("Agachamento livre — técnica");

    fireEvent.click(screen.getByRole("button", { name: /adicionar vídeo/i }));
    const fileInput = await screen.findByLabelText("Escolher arquivo de vídeo do computador");
    const file = new File(["conteudo-fake-de-video"], "remada-lateral.mp4", { type: "video/mp4" });
    fireEvent.change(fileInput, { target: { files: [file] } });

    expect((await screen.findAllByText(/remada-lateral\.mp4/)).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("progressbar").length).toBeGreaterThan(0);

    await selectExerciseOption("Remada curvada");
    fireEvent.click(screen.getByLabelText(/usar como demonstração principal/i));

    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(screen.queryByRole("heading", { name: "Adicionar vídeo" })).not.toBeInTheDocument());

    await waitFor(
      () => {
        expect(screen.getByText("Remada lateral")).toBeInTheDocument();
      },
      { timeout: 5000 },
    );
    const row = screen.getByText("Remada lateral").closest("tr");
    expect(row).not.toBeNull();
    await waitFor(() => expect(within(row as HTMLElement).getByText("Pronto")).toBeInTheDocument());
  });

  it("com storage indisponível, a dropzone é desabilitada mas o YouTube continua funcionando", async () => {
    setStorageAvailable(false);
    renderLibrary();
    await screen.findByText("Agachamento livre — técnica");

    fireEvent.click(screen.getByRole("button", { name: /adicionar vídeo/i }));
    const fileInput = await screen.findByLabelText("Escolher arquivo de vídeo do computador");
    const file = new File(["conteudo-fake"], "agachamento.mp4", { type: "video/mp4" });
    fireEvent.change(fileInput, { target: { files: [file] } });

    expect(await screen.findByText(/envio de arquivo indisponível no momento/i)).toBeInTheDocument();

    const urlInput = screen.getByPlaceholderText("Cole o link aqui");
    fireEvent.change(urlInput, { target: { value: "https://youtu.be/xyz98765432" } });
    expect(await screen.findByAltText("Miniatura do vídeo do YouTube")).toBeInTheDocument();
  });

  it("promover um vídeo a principal avisa qual demo será substituída", async () => {
    renderLibrary();
    await screen.findByText("Agachamento livre — técnica");

    async function linkAsPrimary(videoTitle: string, exerciseName: string) {
      const row = screen.getByText(videoTitle).closest("tr") as HTMLElement;
      fireEvent.click(within(row).getByRole("button", { name: `Ações para ${videoTitle}` }));
      fireEvent.click(screen.getByRole("menuitem", { name: "Vincular a exercício" }));

      await selectExerciseOption(exerciseName);
      fireEvent.click(screen.getByLabelText(/usar como demonstração principal/i));
    }

    await linkAsPrimary("Agachamento livre — técnica", "Agachamento livre");
    expect(screen.queryByText(/substitui/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Vincular" }));
    await waitFor(() => expect(screen.queryByRole("heading", { name: "Vincular a exercício" })).not.toBeInTheDocument());

    await linkAsPrimary("Supino reto — pegada", "Agachamento livre");
    expect(await screen.findByText(/substitui «Agachamento livre — técnica» como principal/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Vincular" }));
    await waitFor(() => expect(screen.queryByRole("heading", { name: "Vincular a exercício" })).not.toBeInTheDocument());
  });
});
