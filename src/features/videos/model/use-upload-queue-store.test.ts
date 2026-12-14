import { waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { API_BASE } from "@/shared/lib/api/client";
import {
  resetVideos,
  setStorageAvailable,
} from "@/shared/lib/msw/video-handlers";
import { server } from "@/test/msw/server";
import { useUploadQueueStore } from "./use-upload-queue-store";

const file = () =>
  new File(["video-bytes"], "agachamento.mp4", { type: "video/mp4" });

const enqueue = () =>
  useUploadQueueStore.getState().enqueue({
    file: file(),
    title: "Agachamento",
    performerGender: "male",
    exerciseId: null,
    exerciseName: null,
    isPrimary: false,
    coachNote: null,
  });

const item = (id: string) =>
  useUploadQueueStore.getState().items.find((entry) => entry.id === id);

async function settled(id: string) {
  await waitFor(() => expect(["done", "error"]).toContain(item(id)?.status));
  return item(id);
}

beforeEach(() => {
  resetVideos();
  useUploadQueueStore.getState().reset();
});

afterEach(() => {
  resetVideos();
  useUploadQueueStore.getState().reset();
});

describe("fila de upload de vídeo", () => {
  it("storage indisponível vira erro com mensagem própria", async () => {
    setStorageAvailable(false);

    const uploaded = await settled(enqueue());

    expect(uploaded).toMatchObject({
      status: "error",
      errorCause: "storage_unavailable",
    });
    expect(uploaded?.errorMessage).toBe(
      "Envio de arquivo indisponível no momento.",
    );
  });

  it("upload que não chegou completo vira upload_not_found", async () => {
    server.use(
      http.post(`${API_BASE}/videos/:id/complete`, () =>
        HttpResponse.json(
          { error: { code: "UPLOAD_NOT_FOUND", message: "x", details: {} } },
          { status: 409 },
        ),
      ),
    );

    expect(await settled(enqueue())).toMatchObject({
      status: "error",
      errorCause: "upload_not_found",
    });
  });

  it("queda de rede no PUT avisa que os dados foram salvos e o retry conclui", async () => {
    server.use(
      http.put(`${API_BASE}/mock-storage/:id`, () => HttpResponse.error(), {
        once: true,
      }),
    );
    const id = enqueue();

    expect(await settled(id)).toMatchObject({
      status: "error",
      errorCause: "network",
      errorMessage: "Envio interrompido. Seus dados foram salvos.",
    });

    useUploadQueueStore.getState().retry(id, file());

    await waitFor(() => expect(item(id)?.status).toBe("done"));
    expect(item(id)?.progress).toBe(100);
  });

  it("erro desconhecido usa a mensagem genérica", async () => {
    server.use(
      http.post(
        `${API_BASE}/videos/uploads`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    expect(await settled(enqueue())).toMatchObject({
      status: "error",
      errorCause: "unknown",
      errorMessage: "Não foi possível enviar o vídeo.",
    });
  });

  it("renomear depois de reservado propaga o título; erro da API não quebra a fila", async () => {
    const renamed: string[] = [];
    server.use(
      http.patch(`${API_BASE}/videos/:id`, async ({ request }) => {
        renamed.push(((await request.json()) as { title: string }).title);
        return new HttpResponse(null, { status: 500 });
      }),
    );
    const id = enqueue();
    await settled(id);

    useUploadQueueStore
      .getState()
      .updateMetadata(id, { title: "Agachamento livre" });
    useUploadQueueStore
      .getState()
      .updateMetadata(id, { title: "Agachamento livre" });

    await waitFor(() => expect(renamed).toEqual(["Agachamento livre"]));
    expect(item(id)?.title).toBe("Agachamento livre");
  });

  it("cancelar tira o item da fila e dispensar remove o concluído", async () => {
    const cancelled = enqueue();
    useUploadQueueStore.getState().cancel(cancelled);
    expect(item(cancelled)).toBeUndefined();

    const finished = enqueue();
    await settled(finished);
    useUploadQueueStore.getState().dismiss(finished);
    expect(useUploadQueueStore.getState().items).toEqual([]);
  });
});
