"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createYoutubeVideo } from "@/shared/lib/api/video";

export function useCreateYoutubeVideo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createYoutubeVideo,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["videos"] }),
  });
}
