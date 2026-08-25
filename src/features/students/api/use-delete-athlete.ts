"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteAthlete } from "@/shared/lib/api/athletes";

export function useDeleteAthlete() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteAthlete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["athletes"] }),
  });
}
