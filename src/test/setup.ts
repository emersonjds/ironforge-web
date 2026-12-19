import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, beforeEach, vi } from "vitest";
import { clearSession, saveSession } from "@/shared/lib/auth/session";
import { useToastStore } from "@/shared/ui/toast/toast-store";
import { resetMockSession, TEST_SESSION } from "./msw/auth-handlers";
import { server } from "./msw/server";

// ApexCharts needs ResizeObserver and SVG layout, which JSDOM lacks.
vi.mock("react-apexcharts", () => ({ default: () => null }));

// JSDOM não implementa window.matchMedia — mock mínimo necessário para
// componentes que checam prefers-reduced-motion.
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

// Liga o MSW para todos os testes; requisições não-mapeadas falham (contrato estrito).
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
// Sessão autenticada por padrão — client.ts lê o token do storage. Testes que
// precisam do caminho sem sessão chamam clearSession() explicitamente.
beforeEach(() => saveSession(TEST_SESSION));
afterEach(() => {
  server.resetHandlers();
  clearSession();
  resetMockSession();
  useToastStore.setState({ toasts: [] });
  cleanup(); // sem globals:true, o auto-cleanup do RTL não roda — limpamos manualmente
});
afterAll(() => server.close());
