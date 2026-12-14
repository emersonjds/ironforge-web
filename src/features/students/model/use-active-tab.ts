"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

/**
 * Aba ativa vem da URL (`?tab=`) e some no clique: o estado local move o
 * painel na hora, e a chamada ao router só mantém a URL compartilhável em
 * dia — sem depender de um round-trip pra reagir ao clique do personal.
 */
export function useActiveTab<T extends string>(
  athleteId: string,
  tabs: readonly T[],
  defaultTab: T,
): readonly [T, (tab: T) => void] {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTabState] = useState<T>(() => {
    const fromUrl = searchParams.get("tab");
    return (tabs as readonly string[]).includes(fromUrl ?? "")
      ? (fromUrl as T)
      : defaultTab;
  });

  function setActiveTab(tab: T) {
    setActiveTabState(tab);
    router.replace(`/students/${athleteId}?tab=${tab}`, { scroll: false });
  }

  return [activeTab, setActiveTab] as const;
}
