"use client";

import { useMemo, useState } from "react";
import {
  filterAthletes,
  type AthleteListItem,
  type QuickFilter,
} from "@/entities/athlete";

export function useStudentsFilter(items: AthleteListItem[]) {
  const [search, setSearch] = useState("");
  const [quickFilter, setQuickFilter] = useState<QuickFilter>({ kind: "all" });

  const filtered = useMemo(
    () => filterAthletes(items, { search, quickFilter }),
    [items, search, quickFilter],
  );

  const clear = () => {
    setSearch("");
    setQuickFilter({ kind: "all" });
  };

  return { search, setSearch, quickFilter, setQuickFilter, filtered, clear };
}
