"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { nextPageOffset } from "@/shared/lib/api/paging";
import { getWorkoutSessions } from "@/shared/lib/api/workout-sessions";

const PAGE_SIZE = 20;

/** Treinos executados pelo aluno, mais recente primeiro, paginados. */
export function useWorkoutSessions(athleteId: string) {
  const query = useInfiniteQuery({
    queryKey: ["coach", "workout-sessions", athleteId],
    queryFn: ({ pageParam }) =>
      getWorkoutSessions(athleteId, { limit: PAGE_SIZE, offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: nextPageOffset,
    enabled: athleteId !== "",
  });
  const items = [
    ...new Map(
      (query.data?.pages ?? [])
        .flatMap((page) => page.items)
        .map((session) => [session.id, session]),
    ).values(),
  ];
  return { ...query, items };
}
