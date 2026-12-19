import { screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Athlete } from "@/entities/athlete";
import { StudentProfileHeader } from "@/features/students/ui/student-profile-header";
import { resetWorkoutSessions } from "@/shared/lib/msw/workout-session-handlers";
import { renderWithProviders } from "../test-utils";

afterEach(() => resetWorkoutSessions());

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
  phone: null,
};

// Fixtures do MSW (workout-session-handlers): "ath_1" treinou há 1h (hoje),
// "ath_inactive" treinou há 10 dias.
describe("StudentProfileHeader", () => {
  it("usa h1 para o nome do aluno, dentro do cabeçalho", async () => {
    renderWithProviders(<StudentProfileHeader athlete={baseAthlete} />);

    const heading = await screen.findByRole("heading", {
      level: 1,
      name: "Ana Personal",
    });
    expect(within(screen.getByRole("banner")).getByText("Ana Personal")).toBe(
      heading,
    );
  });

  it("treino de hoje é uma pill de tom success, nunca error", async () => {
    renderWithProviders(<StudentProfileHeader athlete={baseAthlete} />);

    const pill = await screen.findByText("Treinou hoje");
    expect(pill.className).toMatch(/success/);
    expect(pill.className).not.toMatch(/error/);
  });

  it("mais de 7 dias sem treinar vira tom warning, nunca error", async () => {
    const athlete: Athlete = { ...baseAthlete, id: "ath_inactive" };
    renderWithProviders(<StudentProfileHeader athlete={athlete} />);

    const pill = await screen.findByText("10 dias sem treinar");
    expect(pill.className).toMatch(/warning/);
    expect(pill.className).not.toMatch(/error/);
  });
});
