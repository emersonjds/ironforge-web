"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { getVideos } from "@/shared/lib/api/video";
import { nextPageOffset } from "@/shared/lib/api/paging";
import type { VideoFilters } from "@/entities/video";

const PAGE_SIZE = 50;

export function useVideos(filters: VideoFilters = {}) {
  return useInfiniteQuery({
    queryKey: ["videos", "list", filters],
    queryFn: ({ pageParam }) => getVideos({ ...filters, limit: PAGE_SIZE, offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: nextPageOffset,
  });
}
