import type { Metadata } from "next";
import { ExerciseLibrary } from "@/features/exercises";

export const metadata: Metadata = {
  title: "Exercícios | IronForge",
  description: "Catálogo de exercícios e exercícios próprios do personal.",
};

export default function ExercisesPage() {
  return <ExerciseLibrary />;
}
