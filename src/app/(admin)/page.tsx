import type { Metadata } from "next";
import { CoachDashboard } from "@/features/dashboard";

export const metadata: Metadata = {
  title: "Dashboard | IronForge",
  description: "Visão geral da sua operação como personal.",
};

export default function DashboardPage() {
  return <CoachDashboard />;
}
