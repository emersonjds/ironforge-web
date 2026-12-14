"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { getAthletes } from "@/shared/lib/api/athletes";
import { useDebouncedValue } from "@/shared/lib/use-debounced-value";
import type { AthleteStatus } from "../schema";

const PAGE_SIZE = 50;

/** Paged athletes; `search` is debounced and resolved by the server (`q`). */
export function useAthletes({ status, search = "" }: { status?: AthleteStatus; search?: string } = {}) {
  const q = useDebouncedValue(search.trim());
  const query = useInfiniteQuery({
    queryKey: ["athletes", status ?? "all", q],
    queryFn: ({ pageParam }) => getAthletes({ status, q, limit: PAGE_SIZE, offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => {
      const loaded = pages.reduce((count, page) => count + page.items.length, 0);
      return loaded < lastPage.total ? loaded : undefined;
    },
    placeholderData: (previous) => previous,
  });
  return { ...query, items: query.data?.pages.flatMap((page) => page.items) ?? [] };
}

/** First `limit` athletes plus the envelope `total`: counts without loading the list. */
export function useAthleteCount(status?: AthleteStatus, limit = 1) {
  return useQuery({
    queryKey: ["athletes", status ?? "all", "count", limit],
    queryFn: () => getAthletes({ status, limit }),
  });
}
