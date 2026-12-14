"use client";

import { useInfiniteQuery, useQueries, useQuery } from "@tanstack/react-query";
import { getAthletes } from "@/shared/lib/api/athletes";
import { nextPageOffset } from "@/shared/lib/api/paging";
import { useDebouncedValue } from "@/shared/lib/use-debounced-value";
import { type AthleteStatus, type Goal, GoalSchema } from "../schema";

const PAGE_SIZE = 50;

export const OPEN_STATUSES: AthleteStatus[] = [
  "active",
  "pending",
  "suspended",
];

/** Paged athletes; `search` is debounced and resolved by the server (`q`). */
export function useAthletes({
  status,
  goal,
  search = "",
}: {
  status?: AthleteStatus | AthleteStatus[];
  goal?: Goal;
  search?: string;
} = {}) {
  const q = useDebouncedValue(search.trim());
  const query = useInfiniteQuery({
    queryKey: ["athletes", "list", { status, goal, q }],
    queryFn: ({ pageParam }) =>
      getAthletes({ status, goal, q, limit: PAGE_SIZE, offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: nextPageOffset,
  });
  const items = [
    ...new Map(
      (query.data?.pages ?? [])
        .flatMap((page) => page.items)
        .map((athlete) => [athlete.id, athlete]),
    ).values(),
  ];
  return { ...query, items, total: query.data?.pages[0]?.total ?? 0 };
}

/** First `limit` athletes plus the envelope `total`: counts without loading the list. */
export function useAthleteCount(status: AthleteStatus, limit = 1) {
  return useQuery({
    queryKey: ["athletes", status, "count", limit],
    queryFn: () => getAthletes({ status, limit }),
  });
}

/** Open athletes per goal, one `limit=1` request each. */
export function useAthleteGoalCounts() {
  return useQueries({
    queries: GoalSchema.options.map((goal) => ({
      queryKey: ["athletes", "goal-count", goal],
      queryFn: () => getAthletes({ status: OPEN_STATUSES, goal, limit: 1 }),
    })),
  });
}
