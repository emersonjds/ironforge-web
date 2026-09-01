import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import type { Athlete } from "@/entities/athlete";
import { StudentContextSummary } from "@/features/students/ui/student-context-summary";

const baseAthlete: Athlete = {
  id: "ath_1",
  email: "ana@ironforge.test",
  displayName: "Ana Personal",
  avatarUrl: null,
  status: "active",
  goal: "hypertrophy",
  experienceLevel: "intermediate",
  unitSystem: "kg",
  bodyweightKg: 62,
  restrictions: [],
  startedAt: "2026-05-01T10:00:00.000Z",
  terminatedAt: null,
};

describe("StudentContextSummary", () => {
  it("mostra 'Sem restrições registradas' quando o aluno não tem nenhuma", () => {
    render(<StudentContextSummary athlete={baseAthlete} onEditProfile={() => {}} />);

    expect(screen.getAllByText("Sem restrições registradas").length).toBeGreaterThan(0);
  });

  it("mostra as restrições do aluno quando existem, fora da aba Perfil", () => {
    const athlete: Athlete = { ...baseAthlete, restrictions: ["hérnia de disco"] };
    render(<StudentContextSummary athlete={athlete} onEditProfile={() => {}} />);

    expect(screen.getAllByText(/hérnia de disco/).length).toBeGreaterThan(0);
  });

  it("o botão de editar perfil aciona o callback do dono da tela", () => {
    const onEditProfile = vi.fn();
    render(<StudentContextSummary athlete={baseAthlete} onEditProfile={onEditProfile} />);

    fireEvent.click(screen.getByRole("button", { name: /editar perfil/i }));
    expect(onEditProfile).toHaveBeenCalledTimes(1);
  });
});
