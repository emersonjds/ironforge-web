"use client";

import { useMutation } from "@tanstack/react-query";
import { resendInvite } from "@/shared/lib/api/coach";

export function useResendInvite() {
  return useMutation({
    mutationFn: (athleteId: string) => resendInvite(athleteId),
  });
}
