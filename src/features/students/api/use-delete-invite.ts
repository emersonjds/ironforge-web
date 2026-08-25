"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteInvite } from "@/shared/lib/api/invitations";

export function useDeleteInvite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteInvite(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["invites"] }),
  });
}
