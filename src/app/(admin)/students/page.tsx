import type { Metadata } from "next";
import { StudentsScreen } from "@/features/students";

export const metadata: Metadata = {
  title: "Alunos | IronForge",
  description: "Gerencie seus alunos, planos e acompanhamento.",
};

export default function StudentsPage() {
  return <StudentsScreen />;
}
