"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createInvite } from "@/shared/lib/api/invitations";

export function useInviteAthlete() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (email?: string) => createInvite(email),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["invites"] }),
  });
}
