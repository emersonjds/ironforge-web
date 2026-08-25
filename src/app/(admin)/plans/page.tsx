import type { Metadata } from "next";
import { PlansScreen } from "@/features/plans";

export const metadata: Metadata = { title: "Treinos | IronForge" };

export default function PlansPage() {
  return <PlansScreen />;
}
