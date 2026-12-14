import { describe, expect, it } from "vitest";
import {
  addItem,
  hasActiveUploads,
  isProcessing,
  markInterrupted,
  nextQueued,
  progressPercent,
  type QueueItem,
  removeItem,
  updateItem,
} from "@/features/videos/model/queue-reducer";

function makeItem(over: Partial<QueueItem> = {}): QueueItem {
  return {
    id: "q_1",
    fileName: "agachamento.mp4",
    fileSizeBytes: 1000,
    title: "Agachamento",
    performerGender: "all",
    exerciseId: null,
    exerciseName: null,
    isPrimary: false,
    coachNote: null,
    videoId: null,
    uploadUrl: null,
    uploadUrlExpiresAt: null,
    status: "queued",
    progress: 0,
    loadedBytes: 0,
    startedAt: null,
    errorCause: null,
    errorMessage: null,
    ...over,
  };
}

describe("queue-reducer", () => {
  it("adiciona, atualiza e remove itens imutavelmente", () => {
    const empty: QueueItem[] = [];
    const withOne = addItem(empty, makeItem());
    expect(empty).toHaveLength(0);
    expect(withOne).toHaveLength(1);

    const updated = updateItem(withOne, "q_1", { progress: 42 });
    expect(withOne[0].progress).toBe(0);
    expect(updated[0].progress).toBe(42);

    expect(removeItem(updated, "q_1")).toHaveLength(0);
  });

  it("fila serial: só devolve o próximo se nada estiver ativo", () => {
    const queue = [makeItem({ id: "a" }), makeItem({ id: "b" })];
    expect(nextQueued(queue)?.id).toBe("a");

    const withActive = updateItem(queue, "a", { status: "uploading" });
    expect(isProcessing(withActive)).toBe(true);
    expect(nextQueued(withActive)).toBeUndefined();
  });

  it("marca itens em voo como interrompidos ao reidratar", () => {
    const queue = [
      makeItem({ id: "a", status: "uploading", progress: 70 }),
      makeItem({ id: "b", status: "done", progress: 100 }),
      makeItem({ id: "c", status: "queued" }),
    ];
    const rehydrated = markInterrupted(queue);
    expect(rehydrated.find((i) => i.id === "a")).toMatchObject({
      status: "interrupted",
      progress: 0,
    });
    expect(rehydrated.find((i) => i.id === "b")?.status).toBe("done");
    expect(rehydrated.find((i) => i.id === "c")?.status).toBe("interrupted");
  });

  it("hasActiveUploads considera queued e em progresso", () => {
    expect(hasActiveUploads([makeItem({ status: "done" })])).toBe(false);
    expect(hasActiveUploads([makeItem({ status: "queued" })])).toBe(true);
    expect(hasActiveUploads([makeItem({ status: "uploading" })])).toBe(true);
  });

  it("progressPercent arredonda e limita a 100", () => {
    expect(progressPercent(50, 100)).toBe(50);
    expect(progressPercent(0, 0)).toBe(0);
    expect(progressPercent(120, 100)).toBe(100);
  });
});
