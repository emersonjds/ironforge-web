/**
 * Inicia o mock MSW no browser quando habilitado em desenvolvimento.
 * Habilite com `NEXT_PUBLIC_API_MOCK=enabled npm run dev`.
 * Em produção (ou com o flag desligado) é no-op — quando o backend existir,
 * basta apontar NEXT_PUBLIC_API_URL e não habilitar o mock.
 */
let started: Promise<void> | undefined;

export function startMocksInDev(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (process.env.NEXT_PUBLIC_API_MOCK !== "enabled") return Promise.resolve();

  // StrictMode monta o efeito duas vezes em desenvolvimento, e o segundo
  // worker.start() estoura com "cannot configure an already enabled network".
  started ??= import("./browser").then(async ({ worker }) => {
    await worker.start({ onUnhandledRequest: "bypass" });
  });

  return started;
}
