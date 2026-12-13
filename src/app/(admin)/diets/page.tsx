import type { Metadata } from "next";
import { DietsScreen } from "@/features/diets";

export const metadata: Metadata = { title: "Dietas | IronForge" };

export default function DietsPage() {
  return <DietsScreen />;
}
