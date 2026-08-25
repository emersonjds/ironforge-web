"use client";

import { useQuery } from "@tanstack/react-query";
import { getCharge } from "@/shared/lib/api/billing";
import type { Charge } from "@/entities/billing";

/** Faz polling de uma cobrança até o status sair de "pending". */
export function usePollCharge(chargeId: string | null) {
  return useQuery<Charge>({
    queryKey: ["coach", "charges", chargeId],
    queryFn: () => getCharge(chargeId!),
    enabled: chargeId !== null,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data || data.status === "pending") return 3000;
      return false; // para o polling quando status !== "pending"
    },
  });
}
