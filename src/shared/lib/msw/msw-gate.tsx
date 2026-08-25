"use client";

import { useEffect, useState, type ReactNode } from "react";
import { startMocksInDev } from "./init";

/**
 * Em dev com mock habilitado, aguarda o worker MSW iniciar antes de renderizar
 * (evita a 1ª request escapar do mock). Em prod / sem o flag, renderiza direto.
 */
export function MswGate({ children }: { children: ReactNode }) {
  const enabled = process.env.NEXT_PUBLIC_API_MOCK === "enabled";
  const [ready, setReady] = useState(!enabled);

  useEffect(() => {
    if (!enabled) return;
    startMocksInDev().finally(() => setReady(true));
  }, [enabled]);

  if (!ready) return null;
  return <>{children}</>;
}
