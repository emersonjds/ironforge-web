import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type QueueItem, useUploadQueueStore } from "@/features/videos";
import { UploadTray } from "@/widgets/upload-tray";
import { renderWithProviders } from "../test-utils";

const initialState = useUploadQueueStore.getState();
const cancel = vi.fn();
const retry = vi.fn();
const dismiss = vi.fn();

function buildItem(overrides: Partial<QueueItem>): QueueItem {
  return {
    id: "item-1",
    fileName: "agachamento.mp4",
    fileSizeBytes: 1000,
    title: "Agachamento",
    performerGender: "male",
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
    ...overrides,
  };
}

function renderTray(items: QueueItem[]) {
  useUploadQueueStore.setState({ items, cancel, retry, dismiss });
  return renderWithProviders(<UploadTray />);
}

beforeEach(() => {
  cancel.mockReset();
  retry.mockReset();
  dismiss.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  useUploadQueueStore.setState(initialState, true);
});

describe("UploadTray", () => {
  it("renders nothing when the queue is empty", () => {
    const { container } = renderTray([]);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows a queued item and cancels it without confirmation", () => {
    renderTray([buildItem({})]);
    expect(screen.getByText("Na fila")).toBeInTheDocument();
    expect(screen.getByText("Enviando 0 de 1")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Cancelar envio de agachamento.mp4" }),
    );
    expect(cancel).toHaveBeenCalledWith("item-1");
  });

  it("asks before cancelling an upload past half and keeps it when the coach declines", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    renderTray([buildItem({ status: "uploading", progress: 60 })]);
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuetext",
      "60 por cento",
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Cancelar envio de agachamento.mp4" }),
    );
    expect(confirm).toHaveBeenCalled();
    expect(cancel).not.toHaveBeenCalled();

    confirm.mockReturnValue(true);
    fireEvent.click(
      screen.getByRole("button", { name: "Cancelar envio de agachamento.mp4" }),
    );
    expect(cancel).toHaveBeenCalledWith("item-1");
  });

  it("collapses to a summary with the current progress and expands again", () => {
    renderTray([
      buildItem({ status: "uploading", progress: 30 }),
      buildItem({ id: "item-2", fileName: "remada.mp4" }),
    ]);

    fireEvent.click(
      screen.getByRole("button", { name: "Recolher bandeja de envios" }),
    );
    expect(screen.getByText("⬆ 2 enviando · 30%")).toBeInTheDocument();
    expect(screen.queryByText("remada.mp4")).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Expandir bandeja de envios" }),
    );
    expect(screen.getByText("remada.mp4")).toBeInTheDocument();
  });

  it("collapsed summary omits the percentage when nothing is uploading", () => {
    renderTray([buildItem({ status: "reserving" })]);
    fireEvent.click(
      screen.getByRole("button", { name: "Recolher bandeja de envios" }),
    );
    expect(screen.getByText("⬆ 1 enviando")).toBeInTheDocument();
  });

  it("labels each error cause and falls back to the generic message", () => {
    renderTray([
      buildItem({
        id: "a",
        fileName: "a.mp4",
        status: "error",
        errorCause: "network",
      }),
      buildItem({ id: "b", fileName: "b.mp4", status: "error" }),
      buildItem({
        id: "c",
        fileName: "c.mp4",
        status: "error",
        errorMessage: "Arquivo grande demais.",
      }),
    ]);
    expect(screen.getByText("Conexão perdida.")).toBeInTheDocument();
    expect(screen.getByText("Não foi possível enviar.")).toBeInTheDocument();
    expect(screen.getByText("Arquivo grande demais.")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /cancelar envio/i }),
    ).not.toBeInTheDocument();
  });

  it("retries a failed upload with the file the coach picks again", () => {
    const { container } = renderTray([
      buildItem({ status: "error", errorCause: "upload_not_found" }),
    ]);
    expect(
      screen.getByText("O arquivo não chegou completo."),
    ).toBeInTheDocument();

    const fileInput = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    const clickSpy = vi.spyOn(fileInput, "click");
    fireEvent.click(screen.getByRole("button", { name: "Reenviar" }));
    expect(clickSpy).toHaveBeenCalled();

    fireEvent.change(fileInput, { target: { files: [] } });
    expect(retry).not.toHaveBeenCalled();

    const file = new File(["video"], "novo.mp4", { type: "video/mp4" });
    fireEvent.change(fileInput, { target: { files: [file] } });
    expect(retry).toHaveBeenCalledWith("item-1", file);
  });

  it("offers a retry for an interrupted upload", () => {
    renderTray([buildItem({ status: "interrupted" })]);
    expect(
      screen.getByText("Envio interrompido. Seus dados foram salvos."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reenviar" }),
    ).toBeInTheDocument();
  });

  it("dismisses every item five seconds after all uploads finish", () => {
    vi.useFakeTimers();
    renderTray([
      buildItem({ status: "done", progress: 100 }),
      buildItem({
        id: "item-2",
        status: "done",
        progress: 100,
        exerciseId: "exercise-1",
      }),
    ]);
    expect(screen.getByText("Enviando 2 de 2")).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(5000));
    expect(dismiss).toHaveBeenCalledWith("item-1");
    expect(dismiss).toHaveBeenCalledWith("item-2");
  });

  it("warns before leaving the page while an upload is active", () => {
    renderTray([buildItem({ status: "uploading", progress: 10 })]);
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });
});
