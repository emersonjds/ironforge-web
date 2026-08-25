"use client";

import { useQuery } from "@tanstack/react-query";
import { getVideos } from "@/shared/lib/api/video";
import type { VideoFilters } from "@/entities/video";

export function useVideos(filters: VideoFilters = {}) {
  return useQuery({
    queryKey: ["videos", filters],
    queryFn: () => getVideos(filters),
  });
}
