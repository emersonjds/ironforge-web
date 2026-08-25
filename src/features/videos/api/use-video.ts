"use client";

import { useQuery } from "@tanstack/react-query";
import { getVideo } from "@/shared/lib/api/video";

export function useVideo(id: string | null) {
  return useQuery({
    queryKey: ["videos", "detail", id],
    queryFn: () => getVideo(id as string),
    enabled: id !== null,
  });
}
