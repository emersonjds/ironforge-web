import { fireEvent, screen, within } from "@testing-library/react";
import { delay, HttpResponse, http } from "msw";
import { afterEach, describe, expect, it } from "vitest";
import type { Athlete } from "@/entities/athlete";
import {
  StudentProfileForm,
  useStudentProfileForm,
} from "@/features/students/ui/student-profile-form";
import { API_BASE } from "@/shared/lib/api/client";
import { resetAthletes } from "@/shared/lib/msw/handlers";
import { server } from "../msw/server";
import { renderWithProviders, renderWithToasts } from "../test-utils";

afterEach(() => resetAthletes());

const athlete: Athlete = {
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

function Harness() {
  const form = useStudentProfileForm(athlete);
  return <StudentProfileForm form={form} />;
}

describe("StudentProfileForm", () => {
  it("inicia preenchido com os dados atuais do aluno", () => {
    renderWithProviders(<Harness />);

    expect(screen.getByLabelText("Objetivo")).toHaveValue("hypertrophy");
    expect(screen.getByLabelText("Peso corporal (kg)")).toHaveValue(62);
  });

  it("salva alterações via PATCH e mostra toast de sucesso", async () => {
    renderWithToasts(<Harness />);

    fireEvent.change(screen.getByLabelText("Objetivo"), {
      target: { value: "cutting" },
    });
    fireEvent.click(screen.getByRole("button", { name: /salvar alterações/i }));

    const toastRegion = await screen.findByRole("status", {
      name: "Notificações",
    });
    expect(
      within(toastRegion).getByText(/alterações salvas/i),
    ).toBeInTheDocument();
  });

  it("mostra erro inline quando o PATCH falha", async () => {
    server.use(
      http.patch(
        `${API_BASE}/athletes/:id`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    renderWithProviders(<Harness />);

    fireEvent.change(screen.getByLabelText("Objetivo"), {
      target: { value: "cutting" },
    });
    fireEvent.click(screen.getByRole("button", { name: /salvar alterações/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /não foi possível salvar\. tente novamente\./i,
    );
  });

  it("desabilita o salvar com rótulo de progresso enquanto o PATCH roda", async () => {
    server.use(http.patch(`${API_BASE}/athletes/:id`, () => delay("infinite")));

    renderWithProviders(<Harness />);

    fireEvent.change(screen.getByLabelText("Objetivo"), {
      target: { value: "cutting" },
    });
    fireEvent.click(screen.getByRole("button", { name: /salvar alterações/i }));

    expect(
      await screen.findByRole("button", { name: "Salvando…" }),
    ).toBeDisabled();
  });

  it("o botão de salvar começa desabilitado e só libera quando algo muda", () => {
    renderWithProviders(<Harness />);

    expect(
      screen.getByRole("button", { name: /salvar alterações/i }),
    ).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Objetivo"), {
      target: { value: "cutting" },
    });
    expect(
      screen.getByRole("button", { name: /salvar alterações/i }),
    ).toBeEnabled();
  });

  it("o rótulo do peso corporal acompanha o sistema de unidades escolhido", () => {
    renderWithProviders(<Harness />);

    expect(screen.getByLabelText("Peso corporal (kg)")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Sistema de unidades"), {
      target: { value: "lb" },
    });

    expect(screen.getByLabelText("Peso corporal (lb)")).toBeInTheDocument();
  });
});
