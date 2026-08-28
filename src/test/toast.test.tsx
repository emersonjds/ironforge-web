import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastViewport, useToast } from "@/shared/ui/toast";
import { useToastStore } from "@/shared/ui/toast/toast-store";

beforeEach(() => {
  vi.useFakeTimers();
  useToastStore.setState({ toasts: [] });
});

afterEach(() => {
  vi.useRealTimers();
});

function push(...args: Parameters<ReturnType<typeof useToastStore.getState>["push"]>) {
  let id = "";
  act(() => {
    id = useToastStore.getState().push(...args);
  });
  return id;
}

describe("ToastViewport", () => {
  it("shows a pushed toast", () => {
    render(<ToastViewport />);

    push("success", "Aluno removido.");

    expect(screen.getByText("Aluno removido.")).toBeInTheDocument();
  });

  it("auto-dismisses after its duration", () => {
    render(<ToastViewport />);

    push("success", "Aluno removido.");
    expect(screen.getByText("Aluno removido.")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(4000);
    });

    expect(screen.queryByText("Aluno removido.")).not.toBeInTheDocument();
  });

  it("uses a longer duration for error toasts", () => {
    render(<ToastViewport />);

    push("error", "Falha ao salvar.");

    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getByText("Falha ao salvar.")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.queryByText("Falha ao salvar.")).not.toBeInTheDocument();
  });

  it("dismisses on close button click", () => {
    render(<ToastViewport />);

    push("info", "Convite enviado.");
    const closeButton = screen.getByRole("button", {
      name: "Fechar notificação de informação",
    });

    fireEvent.click(closeButton);

    expect(screen.queryByText("Convite enviado.")).not.toBeInTheDocument();
  });

  it("announces error toasts as assertive and others as polite", () => {
    render(<ToastViewport />);

    push("success", "Salvo com sucesso.");
    push("error", "Não foi possível salvar.");

    const politeRegion = screen.getByRole("status");
    const assertiveRegion = screen.getByRole("alert");

    expect(within(politeRegion).getByText("Salvo com sucesso.")).toBeInTheDocument();
    expect(within(assertiveRegion).getByText("Não foi possível salvar.")).toBeInTheDocument();
  });

  it("keeps at most 3 toasts, dropping the oldest", () => {
    render(<ToastViewport />);

    push("info", "Um");
    push("info", "Dois");
    push("info", "Três");
    push("info", "Quatro");

    expect(screen.queryByText("Um")).not.toBeInTheDocument();
    expect(screen.getByText("Dois")).toBeInTheDocument();
    expect(screen.getByText("Três")).toBeInTheDocument();
    expect(screen.getByText("Quatro")).toBeInTheDocument();
  });

  it("pauses the timer on hover and resumes on mouse leave", () => {
    render(<ToastViewport />);

    push("success", "Aluno removido.");
    const toastText = screen.getByText("Aluno removido.");
    const toastContainer = toastText.closest("div")!;

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    fireEvent.mouseEnter(toastContainer);

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText("Aluno removido.")).toBeInTheDocument();

    fireEvent.mouseLeave(toastContainer);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.queryByText("Aluno removido.")).not.toBeInTheDocument();
  });

  it("does not shorten the toast when hover and focus pause it together", () => {
    render(<ToastViewport />);

    push("success", "Aluno removido.");
    const toastText = screen.getByText("Aluno removido.");
    const toastContainer = toastText.closest("div")!;

    fireEvent.mouseEnter(toastContainer);
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    fireEvent.focus(toastContainer);

    fireEvent.mouseLeave(toastContainer);
    act(() => {
      vi.advanceTimersByTime(3999);
    });

    expect(screen.getByText("Aluno removido.")).toBeInTheDocument();
  });

  it("pauses the timer on focus and resumes on blur", () => {
    render(<ToastViewport />);

    push("success", "Aluno removido.");
    const toastText = screen.getByText("Aluno removido.");
    const toastContainer = toastText.closest("div")!;

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    fireEvent.focus(toastContainer);

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText("Aluno removido.")).toBeInTheDocument();

    fireEvent.blur(toastContainer);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.queryByText("Aluno removido.")).not.toBeInTheDocument();
  });
});

describe("useToast", () => {
  function TestConsumer() {
    const toast = useToast();
    return (
      <div>
        <button onClick={() => toast.success("Sucesso!")}>success</button>
        <button onClick={() => toast.error("Erro!")}>error</button>
        <button onClick={() => toast.warning("Aviso!")}>warning</button>
        <button onClick={() => toast.info("Informação!")}>info</button>
      </div>
    );
  }

  it("pushes a toast per tone through the public hook", () => {
    render(
      <>
        <TestConsumer />
        <ToastViewport />
      </>,
    );

    fireEvent.click(screen.getByText("success"));
    fireEvent.click(screen.getByText("error"));
    fireEvent.click(screen.getByText("warning"));
    fireEvent.click(screen.getByText("info"));

    expect(screen.getByText("Erro!")).toBeInTheDocument();
    expect(screen.getByText("Aviso!")).toBeInTheDocument();
    expect(screen.getByText("Informação!")).toBeInTheDocument();
  });
});
