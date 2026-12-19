import type { Metadata } from "next";
import { RetentionRadar } from "@/features/retention";

export const metadata: Metadata = { title: "Radar de retenção | IronForge" };

export default function RetentionPage() {
  return <RetentionRadar />;
}
