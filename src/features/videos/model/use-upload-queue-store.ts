"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { PerformerGender } from "@/entities/video";
import { ApiError } from "@/shared/lib/api/client";
import {
  completeVideoUpload,
  createVideoUpload,
  linkExerciseDemo,
  updateVideo,
} from "@/shared/lib/api/video";
import { type XhrPutHandle, xhrPut } from "../lib/xhr-put";
import {
  addItem,
  nextQueued,
  progressPercent,
  type QueueErrorCause,
  type QueueItem,
  removeItem,
  updateItem,
} from "./queue-reducer";

// Arquivos não sobrevivem a reload (o browser não permite persistir um File);
// ficam num Map fora do store, indexado pelo id do item da fila.
const fileById = new Map<string, File>();
const activeUploads = new Map<string, XhrPutHandle>();

function causeFromError(err: unknown): {
  cause: QueueErrorCause;
  message: string;
} {
  if (err instanceof ApiError) {
    if (err.code === "STORAGE_UNAVAILABLE") {
      return {
        cause: "storage_unavailable",
        message: "Envio de arquivo indisponível no momento.",
      };
    }
    if (err.code === "UPLOAD_NOT_FOUND") {
      return {
        cause: "upload_not_found",
        message: "O arquivo não chegou completo.",
      };
    }
  }
  if (err instanceof Error && err.message === "network") {
    return {
      cause: "network",
      message: "Envio interrompido. Seus dados foram salvos.",
    };
  }
  return { cause: "unknown", message: "Não foi possível enviar o vídeo." };
}

interface EnqueueInput {
  file: File;
  title: string;
  performerGender: PerformerGender;
  exerciseId: string | null;
  exerciseName: string | null;
  isPrimary: boolean;
  coachNote: string | null;
}

interface UploadQueueState {
  items: QueueItem[];
  enqueue: (input: EnqueueInput) => string;
  updateMetadata: (
    id: string,
    patch: Partial<
      Pick<
        QueueItem,
        | "title"
        | "performerGender"
        | "exerciseId"
        | "exerciseName"
        | "isPrimary"
        | "coachNote"
      >
    >,
  ) => void;
  cancel: (id: string) => void;
  retry: (id: string, file: File) => void;
  dismiss: (id: string) => void;
  reset: () => void;
}

export const useUploadQueueStore = create<UploadQueueState>()(
  persist(
    (set, get) => {
      function patch(id: string, values: Partial<QueueItem>) {
        set((state) => ({ items: updateItem(state.items, id, values) }));
      }

      async function runPipeline(id: string) {
        const item = get().items.find((i) => i.id === id);
        const file = fileById.get(id);
        if (!item || !file) return;

        try {
          let videoId = item.videoId;
          let uploadUrl = item.uploadUrl;

          if (!videoId || !uploadUrl) {
            patch(id, { status: "reserving" });
            const ticket = await createVideoUpload({
              title: item.title,
              contentType: file.type,
              sizeBytes: file.size,
              performerGender: item.performerGender,
            });
            videoId = ticket.videoId;
            uploadUrl = ticket.uploadUrl;
            patch(id, {
              videoId,
              uploadUrl,
              uploadUrlExpiresAt: ticket.expiresAt,
            });
          }

          patch(id, {
            status: "uploading",
            startedAt: Date.now(),
            errorCause: null,
            errorMessage: null,
          });
          const handle = xhrPut(uploadUrl, file, file.type, (loaded, total) => {
            patch(id, {
              loadedBytes: loaded,
              progress: progressPercent(loaded, total),
            });
          });
          activeUploads.set(id, handle);
          await handle.promise;
          activeUploads.delete(id);

          patch(id, { status: "completing" });
          await completeVideoUpload(videoId);

          const linked = get().items.find((i) => i.id === id);
          if (linked?.exerciseId) {
            await linkExerciseDemo(linked.exerciseId, {
              videoId,
              isPrimary: linked.isPrimary,
              coachNote: linked.coachNote,
            });
          }

          fileById.delete(id);
          patch(id, { status: "done", progress: 100 });
        } catch (err) {
          activeUploads.delete(id);
          // cancelamento explícito já removeu o item — não reporta como falha
          if (!get().items.some((i) => i.id === id)) return;
          const { cause, message } = causeFromError(err);
          patch(id, {
            status: "error",
            errorCause: cause,
            errorMessage: message,
          });
        } finally {
          processNext();
        }
      }

      function processNext() {
        const next = nextQueued(get().items);
        if (next) void runPipeline(next.id);
      }

      return {
        items: [],

        enqueue(input) {
          const id = crypto.randomUUID();
          fileById.set(id, input.file);
          const item: QueueItem = {
            id,
            fileName: input.file.name,
            fileSizeBytes: input.file.size,
            title: input.title,
            performerGender: input.performerGender,
            exerciseId: input.exerciseId,
            exerciseName: input.exerciseName,
            isPrimary: input.isPrimary,
            coachNote: input.coachNote,
            videoId: null,
            uploadUrl: null,
            uploadUrlExpiresAt: null,
            status: "queued",
            progress: 0,
            loadedBytes: 0,
            startedAt: null,
            errorCause: null,
            errorMessage: null,
          };
          set((state) => ({ items: addItem(state.items, item) }));
          processNext();
          return id;
        },

        updateMetadata(id, changes) {
          const item = get().items.find((i) => i.id === id);
          patch(id, changes);
          // Reservado significa que POST /videos/uploads já rodou com o título
          // antigo — mantém o backend em sincronia quando o coach edita depois.
          if (
            item?.videoId &&
            changes.title !== undefined &&
            changes.title !== item.title
          ) {
            void updateVideo(item.videoId, { title: changes.title }).catch(
              () => {},
            );
          }
        },

        cancel(id) {
          activeUploads.get(id)?.abort();
          activeUploads.delete(id);
          fileById.delete(id);
          set((state) => ({ items: removeItem(state.items, id) }));
          processNext();
        },

        retry(id, file) {
          fileById.set(id, file);
          patch(id, {
            fileName: file.name,
            fileSizeBytes: file.size,
            status: "queued",
            progress: 0,
            loadedBytes: 0,
            errorCause: null,
            errorMessage: null,
          });
          processNext();
        },

        dismiss(id) {
          fileById.delete(id);
          set((state) => ({ items: removeItem(state.items, id) }));
        },

        reset() {
          activeUploads.forEach((handle) => handle.abort());
          activeUploads.clear();
          fileById.clear();
          set({ items: [] });
        },
      };
    },
    {
      name: "ironforge-upload-queue",
      partialize: (state) => ({ items: state.items }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        state.items = state.items.map((item) =>
          item.status === "done" ||
          item.status === "error" ||
          item.status === "interrupted"
            ? item
            : { ...item, status: "interrupted", progress: 0 },
        );
      },
    },
  ),
);
