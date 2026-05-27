"use client";

import { useQuery } from "@tanstack/react-query";
import { getBillingOverview } from "@/shared/lib/api/billing";

export function useBillingOverview() {
  return useQuery({ queryKey: ["coach", "billing"], queryFn: getBillingOverview });
}
