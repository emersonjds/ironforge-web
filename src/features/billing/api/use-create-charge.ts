"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createCharge, type CreateChargeInput } from "@/shared/lib/api/billing";

export function useCreateCharge() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateChargeInput) => createCharge(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["coach", "billing"] });
    },
  });
}
