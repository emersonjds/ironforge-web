import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, beforeEach } from "vitest";
import { server } from "./msw/server";
import { saveSession, clearSession } from "@/shared/lib/auth/session";
import { resetMockSession, TEST_SESSION } from "./msw/auth-handlers";
import { useToastStore } from "@/shared/ui/toast/toast-store";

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
