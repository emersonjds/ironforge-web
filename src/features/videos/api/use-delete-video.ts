"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteVideo } from "@/shared/lib/api/video";

export function useDeleteVideo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteVideo(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["videos"] }),
  });
}
