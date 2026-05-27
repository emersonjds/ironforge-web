"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createInvitation } from "@/shared/lib/api/coach";
import type { InvitationInput } from "@/entities/invitation";

export function useInviteAthlete() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: InvitationInput) => createInvitation(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coach", "athletes"] }),
  });
}
