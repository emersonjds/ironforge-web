import type { Metadata } from "next";
import { BillingScreen } from "@/features/billing";

export const metadata: Metadata = { title: "Cobrança | IronForge" };

export default function BillingPage() {
  return <BillingScreen />;
}
