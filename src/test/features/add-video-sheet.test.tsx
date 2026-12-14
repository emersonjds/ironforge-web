import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useUploadQueueStore } from "@/features/videos";
import { AddVideoSheet } from "@/features/videos/ui/add-video-sheet";
import { API_BASE } from "@/shared/lib/api/client";
import { saveSession } from "@/shared/lib/auth/session";
import { TEST_SESSION } from "@/shared/lib/msw/auth-handlers";
import {
  resetVideos,
  setStorageAvailable,
} from "@/shared/lib/msw/video-handlers";
import { server } from "../msw/server";
import { renderWithToasts } from "../test-utils";

const YOUTUBE_URL = "https://www.youtube.com/watch?v=abc12345678";
const LOCKED_EXERCISE = { id: "ex_4", name: "Remada curvada" };

function renderSheet(lockedExercise?: { id: string; name: string }) {
  const onClose = vi.fn();
  renderWithToasts(
    <AddVideoSheet isOpen onClose={onClose} lockedExercise={lockedExercise} />,
  );
  return { onClose };
}

function fillYoutube(title = "Remada com pegada aberta") {
  fireEvent.change(screen.getByPlaceholderText("Cole o link aqui"), {
    target: { value: YOUTUBE_URL },
  });
  fireEvent.change(screen.getByLabelText("Título *"), {
    target: { value: title },
  });
}

function chooseFile(file: File) {
  fireEvent.change(screen.getByLabelText("Escolher arquivo de vídeo"), {
    target: { files: [file] },
  });
}

const toastRegion = () => screen.getByRole("status", { name: "Notificações" });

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

describe("AddVideoSheet", () => {
  it("links a YouTube video to the locked exercise, confirms and closes", async () => {
    const { onClose } = renderSheet(LOCKED_EXERCISE);
    fillYoutube();
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(
      within(toastRegion()).getByText("Vídeo adicionado."),
    ).toBeInTheDocument();
  });

  it("shows the saving state while the request runs", async () => {
    server.use(
      http.post(`${API_BASE}/videos/youtube`, async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));
        return HttpResponse.json(
          { error: { code: "BOOM", message: "boom", details: {} } },
          { status: 500 },
        );
      }),
    );
    renderSheet();
    fillYoutube();
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(
      await screen.findByRole("button", { name: "Salvando…" }),
    ).toBeDisabled();
    expect(
      await screen.findByText(
        "Não foi possível salvar o vídeo. Tente novamente.",
      ),
    ).toBeInTheDocument();
  });

  it("shows the inline error when linking to the exercise fails", async () => {
    server.use(
      http.post(`${API_BASE}/exercises/:id/demos`, () =>
        HttpResponse.json(
          { error: { code: "BOOM", message: "boom", details: {} } },
          { status: 500 },
        ),
      ),
    );
    const { onClose } = renderSheet(LOCKED_EXERCISE);
    fillYoutube();
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(
      await screen.findByText(
        "Não foi possível salvar o vídeo. Tente novamente.",
      ),
    ).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("rejects a file over the size limit", async () => {
    renderSheet();
    const file = new File(["video"], "longo.mp4", { type: "video/mp4" });
    Object.defineProperty(file, "size", { value: 600 * 1024 * 1024 });
    chooseFile(file);

    expect(
      await screen.findByText("Arquivo de 600 MB. O limite é 500 MB."),
    ).toBeInTheDocument();
  });

  it("keeps editing upload metadata, and Salvar just closes the sheet", async () => {
    const { onClose } = renderSheet();
    chooseFile(
      new File(["video"], "remada_baixa-cabo.mp4", { type: "video/mp4" }),
    );

    const titleInput = await screen.findByLabelText("Título *");
    expect(screen.getByPlaceholderText("Cole o link aqui")).toBeDisabled();
    fireEvent.change(titleInput, { target: { value: "Remada baixa" } });
    fireEvent.click(screen.getAllByRole("radio")[0]);

    const [queued] = useUploadQueueStore.getState().items;
    expect(queued.title).toBe("Remada baixa");
    expect(queued.performerGender).toBe(
      screen.getAllByRole("radio")[0].getAttribute("value"),
    );

    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("lets the coach retry the file picker after storage was unavailable", async () => {
    setStorageAvailable(false);
    renderSheet();
    chooseFile(new File(["video"], "agachamento.mp4", { type: "video/mp4" }));

    expect(
      await screen.findByText(/envio de arquivo indisponível no momento/i),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(
      screen.getByLabelText("Escolher arquivo de vídeo"),
    ).toBeInTheDocument();
  });

  it("cancel resets the sheet and closes", () => {
    const { onClose } = renderSheet();
    fireEvent.change(screen.getByPlaceholderText("Cole o link aqui"), {
      target: { value: "https://vimeo.com/1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onClose).toHaveBeenCalled();
    expect(screen.getByPlaceholderText("Cole o link aqui")).toHaveValue("");
  });
});
