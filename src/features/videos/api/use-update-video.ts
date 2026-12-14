"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UpdateVideoInput } from "@/entities/video";
import { updateVideo } from "@/shared/lib/api/video";

export function useUpdateVideo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateVideoInput }) =>
      updateVideo(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["videos"] }),
  });
}
