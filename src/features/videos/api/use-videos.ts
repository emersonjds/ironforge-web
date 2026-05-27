"use client";

import { useQuery } from "@tanstack/react-query";
import { getVideos } from "@/shared/lib/api/video";

export function useVideos() {
  return useQuery({ queryKey: ["coach", "videos"], queryFn: getVideos });
}
