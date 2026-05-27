import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
import { server } from "./msw/server";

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
afterEach(() => {
  server.resetHandlers();
  cleanup(); // sem globals:true, o auto-cleanup do RTL não roda — limpamos manualmente
});
afterAll(() => server.close());
