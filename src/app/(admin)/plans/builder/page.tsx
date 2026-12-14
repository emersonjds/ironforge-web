import type { Metadata } from "next";
import { Suspense } from "react";
import { PlanBuilder } from "@/features/plans";

export const metadata: Metadata = { title: "Editor de treino | IronForge" };

export default function PlanBuilderPage() {
  return (
    <Suspense
      fallback={
        <p className="text-theme-sm text-gray-400">Carregando editor…</p>
      }
    >
      <PlanBuilder />
    </Suspense>
  );
}
