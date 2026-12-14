"use client";

import { useState } from "react";
import type { QuickFilter } from "@/entities/athlete";

export function useStudentsFilter() {
  const [search, setSearch] = useState("");
  const [quickFilter, setQuickFilter] = useState<QuickFilter>({ kind: "all" });

  const clear = () => {
    setSearch("");
    setQuickFilter({ kind: "all" });
  };

  const isFiltering = search.trim() !== "" || quickFilter.kind !== "all";

  return { search, setSearch, quickFilter, setQuickFilter, clear, isFiltering };
}
