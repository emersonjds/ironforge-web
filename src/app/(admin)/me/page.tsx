import type { Metadata } from "next";
import { CoachPageEditor } from "@/features/coach-page";

export const metadata: Metadata = { title: "Página pública | IronForge" };

export default function CoachPagePage() {
  return <CoachPageEditor />;
}
