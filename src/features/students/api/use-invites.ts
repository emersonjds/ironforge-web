"use client";

import { useQuery } from "@tanstack/react-query";
import { getInvites } from "@/shared/lib/api/invitations";

export function useInvites(enabled = true) {
  return useQuery({
    queryKey: ["invites"],
    queryFn: getInvites,
    enabled,
  });
}
