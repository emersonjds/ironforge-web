import type { Specialty } from "./schema";

/** Rótulos em português exibidos ao personal e ao aluno para cada especialidade. */
export const SPECIALTY_LABELS: Record<Specialty, string> = {
  chest: "Peito",
  back_lats: "Costas (dorsais)",
  back_upper: "Costas (superior)",
  back_lower: "Costas (lombar)",
  quads: "Quadríceps",
  hamstrings: "Posterior de coxa",
  glutes: "Glúteos",
  calves: "Panturrilhas",
  shoulders_front: "Ombro (anterior)",
  shoulders_side: "Ombro (lateral)",
  shoulders_rear: "Ombro (posterior)",
  biceps: "Bíceps",
  triceps: "Tríceps",
  forearms: "Antebraços",
  core: "Core",
};

export const SPECIALTY_OPTIONS = Object.entries(SPECIALTY_LABELS) as [
  Specialty,
  string,
][];
