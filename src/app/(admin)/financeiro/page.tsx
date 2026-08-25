import type { Metadata } from "next";
import { BillingScreen } from "@/features/billing";

export const metadata: Metadata = { title: "Financeiro | IronForge" };

export default function FinanceiroPage() {
  return <BillingScreen />;
}
