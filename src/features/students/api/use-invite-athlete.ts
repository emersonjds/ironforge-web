"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateInvitationInput } from "@/entities/invitation";
import { createInvite } from "@/shared/lib/api/invitations";

export function useInviteAthlete() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (recipient: CreateInvitationInput) => createInvite(recipient),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["invites"] }),
  });
}
