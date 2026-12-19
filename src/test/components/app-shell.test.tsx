import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "@/context/AuthContext";
import { SidebarProvider } from "@/context/SidebarContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import AppHeader from "@/layout/AppHeader";
import AppSidebar from "@/layout/AppSidebar";
import Backdrop from "@/layout/Backdrop";
import { resetNotifications } from "@/shared/lib/msw/notification-handlers";

const pushMock = vi.fn();
let mockPathname = "/students";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn() }),
  usePathname: () => mockPathname,
}));

function Shell() {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <SidebarProvider>
            <AppSidebar />
            <Backdrop />
            <AppHeader />
          </SidebarProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

function setViewport(width: number) {
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    value: width,
  });
}

const sidebar = () => screen.getByRole("complementary");

beforeEach(() => {
  mockPathname = "/students";
  pushMock.mockReset();
  window.localStorage.removeItem("theme");
  document.documentElement.classList.remove("dark");
});

afterEach(() => {
  setViewport(1024);
  resetNotifications();
});

describe("shell do painel — desktop", () => {
  beforeEach(() => setViewport(1280));

  it("lista a navegação e marca a rota atual", () => {
    render(<Shell />);
    const nav = within(sidebar());
    for (const name of [
      "Dashboard",
      "Alunos",
      "Radar de retenção",
      "Treinos",
      "Dietas",
      "Vídeos",
    ]) {
      expect(nav.getByRole("link", { name })).toBeInTheDocument();
    }
    expect(nav.getByRole("link", { name: "Alunos" })).toHaveClass(
      "menu-item-active",
    );
    expect(nav.getByRole("link", { name: "Treinos" })).toHaveClass(
      "menu-item-inactive",
    );
    expect(nav.getByText("Menu")).toBeInTheDocument();
  });

  it("recolhe a sidebar no botão do header e reabre os rótulos no hover", () => {
    render(<Shell />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir menu" }));

    expect(within(sidebar()).queryByText("Alunos")).not.toBeInTheDocument();
    expect(within(sidebar()).queryByText("Menu")).not.toBeInTheDocument();

    fireEvent.mouseEnter(sidebar());
    expect(within(sidebar()).getByText("Alunos")).toBeInTheDocument();

    fireEvent.mouseLeave(sidebar());
    expect(within(sidebar()).queryByText("Alunos")).not.toBeInTheDocument();
  });

  it("Ctrl+K e Cmd+K focam a busca do header", () => {
    render(<Shell />);
    const search = screen.getByPlaceholderText("Search or type command...");

    fireEvent.keyDown(document, { key: "k", ctrlKey: true });
    expect(search).toHaveFocus();

    search.blur();
    fireEvent.keyDown(document, { key: "k", metaKey: true });
    expect(search).toHaveFocus();

    search.blur();
    fireEvent.keyDown(document, { key: "k" });
    expect(search).not.toHaveFocus();
  });
});

describe("shell do painel — mobile", () => {
  beforeEach(() => setViewport(375));

  it("abre o drawer, fecha pelo backdrop e pelo Escape", () => {
    render(<Shell />);
    expect(sidebar()).toHaveAttribute("inert");

    fireEvent.click(screen.getByRole("button", { name: "Abrir menu" }));
    const close = screen.getByRole("button", { name: "Fechar menu" });
    expect(close).toHaveAttribute("aria-expanded", "true");
    expect(sidebar()).not.toHaveAttribute("inert");
    expect(within(sidebar()).getByText("Alunos")).toBeInTheDocument();

    const backdrop = document.querySelector(
      '[aria-hidden="true"].fixed',
    ) as HTMLElement;
    fireEvent.click(backdrop);
    expect(screen.getByRole("button", { name: "Abrir menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );

    fireEvent.click(screen.getByRole("button", { name: "Abrir menu" }));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(
      screen.getByRole("button", { name: "Abrir menu" }),
    ).toBeInTheDocument();
  });

  it("o menu de mais opções fecha com Escape, clique fora e troca de rota", () => {
    const { rerender } = render(<Shell />);
    const more = () => screen.getByRole("button", { name: "Mais opções" });

    fireEvent.click(more());
    expect(more()).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(more()).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(more());
    fireEvent.keyDown(document, { key: "Enter" });
    expect(more()).toHaveAttribute("aria-expanded", "true");
    fireEvent.mouseDown(
      screen.getByPlaceholderText("Search or type command..."),
    );
    expect(more()).toHaveAttribute("aria-expanded", "true");
    fireEvent.mouseDown(document.body);
    expect(more()).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(more());
    mockPathname = "/plans";
    rerender(<Shell />);
    expect(more()).toHaveAttribute("aria-expanded", "false");
  });
});

describe("tema", () => {
  it("começa pelo tema salvo e alterna claro/escuro persistindo a escolha", async () => {
    window.localStorage.setItem("theme", "dark");
    render(<Shell />);
    await waitFor(() => expect(document.documentElement).toHaveClass("dark"));

    fireEvent.click(screen.getByRole("button", { name: "Alternar tema" }));
    expect(document.documentElement).not.toHaveClass("dark");
    expect(window.localStorage.getItem("theme")).toBe("light");

    fireEvent.click(screen.getByRole("button", { name: "Alternar tema" }));
    expect(document.documentElement).toHaveClass("dark");
    expect(window.localStorage.getItem("theme")).toBe("dark");
  });

  it("useTheme fora do provider falha com mensagem clara", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useTheme())).toThrow(
      "useTheme must be used within a ThemeProvider",
    );
  });
});

describe("menus do header", () => {
  it("o menu do usuário mostra a conta e sai para o login", async () => {
    render(<Shell />);
    fireEvent.click(await screen.findByRole("button", { name: /joão/i }));

    expect(screen.getByText("personal@ironforge.test")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Sair"));

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/signin"));
  });

  it("as notificações abrem e fecham pelo botão de fechar", () => {
    render(<Shell />);
    fireEvent.click(screen.getByRole("button", { name: "Notificações" }));
    expect(
      screen.getByRole("button", { name: "Fechar notificações" }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Fechar notificações" }),
    );
    expect(
      screen.queryByRole("button", { name: "Fechar notificações" }),
    ).not.toBeInTheDocument();
  });
});
