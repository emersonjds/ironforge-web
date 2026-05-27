"use client";

import { useQuery } from "@tanstack/react-query";
import { getCoachAthletes } from "@/shared/lib/api/coach";

// TODO(auth): token virá da sessão do coach quando o backend existir.
const DEV_TOKEN = "dev-coach";

export function useCoachAthletes() {
  return useQuery({
    queryKey: ["coach", "athletes"],
    queryFn: () => getCoachAthletes({ token: DEV_TOKEN }),
  });
}
