import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { ToastViewport } from "@/shared/ui/toast";

/** Render com um QueryClient isolado por teste (retry off → erro falha rápido). */
export function renderWithProviders(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

/**
 * Só para quem afirma algo sobre toast: o viewport traz um `role="status"` e um
 * `role="alert"` próprios, que disputariam a busca por papel com os das telas.
 */
export function renderWithToasts(ui: ReactElement) {
  return renderWithProviders(
    <>
      {ui}
      <ToastViewport />
    </>,
  );
}
