"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { simulatePayment } from "@/shared/lib/api/billing";

export function useSimulatePayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (chargeId: string) => simulatePayment(chargeId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["coach", "billing"] });
    },
  });
}
