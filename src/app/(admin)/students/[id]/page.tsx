import type { Metadata } from "next";
import { Suspense } from "react";
import { StudentProfileScreen } from "@/features/students";

export const metadata: Metadata = {
  title: "Aluno | IronForge",
  description: "Perfil, treinos e medidas do aluno.",
};

interface StudentPageProps {
  params: Promise<{ id: string }>;
}

export default async function StudentPage({ params }: StudentPageProps) {
  const { id } = await params;

  return (
    <Suspense
      fallback={
        <p className="text-theme-sm text-gray-400">Carregando aluno…</p>
      }
    >
      <StudentProfileScreen key={id} athleteId={id} />
    </Suspense>
  );
}
