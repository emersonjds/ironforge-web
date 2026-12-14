import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Modal } from "@/components/ui/modal";
import Backdrop from "@/layout/Backdrop";
import { SidebarProvider, useSidebar } from "./SidebarContext";

let pathname = "/";
vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
}));

function DrawerHarness() {
  const { isMobile, isMobileOpen, toggleMobileSidebar } = useSidebar();
  return (
    <>
      <button type="button" onClick={toggleMobileSidebar}>
        Abrir menu
      </button>
      <span data-testid="state">{isMobileOpen ? "open" : "closed"}</span>
      <span data-testid="viewport">{isMobile ? "mobile" : "desktop"}</span>
      <Backdrop />
    </>
  );
}

function renderShell() {
  pathname = "/";
  return render(
    <SidebarProvider>
      <DrawerHarness />
    </SidebarProvider>,
  );
}

function resizeTo(width: number) {
  act(() => {
    window.innerWidth = width;
    fireEvent(window, new Event("resize"));
  });
}

function openDrawer() {
  fireEvent.click(screen.getByRole("button", { name: "Abrir menu" }));
  expect(screen.getByTestId("state")).toHaveTextContent("open");
}

describe("SidebarContext", () => {
  it("fecha o drawer ao navegar para outra rota", () => {
    const { rerender } = renderShell();
    resizeTo(390);
    openDrawer();

    pathname = "/students";
    rerender(
      <SidebarProvider>
        <DrawerHarness />
      </SidebarProvider>,
    );

    expect(screen.getByTestId("state")).toHaveTextContent("closed");
  });

  it("fecha o drawer com Escape", () => {
    renderShell();
    resizeTo(390);
    openDrawer();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.getByTestId("state")).toHaveTextContent("closed");
  });

  it("mantém o drawer aberto na faixa de tablet e fecha a partir de 1024px", () => {
    renderShell();
    resizeTo(900);
    openDrawer();

    resizeTo(1000);
    expect(screen.getByTestId("state")).toHaveTextContent("open");
    expect(screen.getByTestId("viewport")).toHaveTextContent("mobile");

    resizeTo(1100);
    expect(screen.getByTestId("state")).toHaveTextContent("closed");
    expect(screen.getByTestId("viewport")).toHaveTextContent("desktop");
  });

  it("libera a rolagem do body quando o drawer fecha", () => {
    renderShell();
    resizeTo(390);
    openDrawer();
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(document.body.style.overflow).toBe("");
  });

  it("mantém a rolagem travada enquanto o drawer segue aberto sob um modal fechado", () => {
    pathname = "/";
    const { rerender } = render(
      <SidebarProvider>
        <DrawerHarness />
        <Modal isOpen onClose={() => {}} ariaLabel="Teste">
          conteúdo
        </Modal>
      </SidebarProvider>,
    );
    resizeTo(390);
    openDrawer();

    rerender(
      <SidebarProvider>
        <DrawerHarness />
        <Modal isOpen={false} onClose={() => {}} ariaLabel="Teste">
          conteúdo
        </Modal>
      </SidebarProvider>,
    );
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(document.body.style.overflow).toBe("");
  });
});
