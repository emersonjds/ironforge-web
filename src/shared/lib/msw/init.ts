/**
 * Inicia o mock MSW no browser quando habilitado em desenvolvimento.
 * Habilite com `NEXT_PUBLIC_API_MOCK=enabled npm run dev`.
 * Em produção (ou com o flag desligado) é no-op — quando o backend existir,
 * basta apontar NEXT_PUBLIC_API_URL e não habilitar o mock.
 */
export async function startMocksInDev(): Promise<void> {
  if (typeof window === "undefined") return;
  if (process.env.NEXT_PUBLIC_API_MOCK !== "enabled") return;
  const { worker } = await import("./browser");
  await worker.start({ onUnhandledRequest: "bypass" });
}
