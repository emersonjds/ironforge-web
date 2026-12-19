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
  phone: "5511987654321",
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

  it("mostra o WhatsApp formatado e envia o novo número no PATCH", async () => {
    let sentBody: unknown;
    server.use(
      http.patch(`${API_BASE}/athletes/:id`, async ({ request }) => {
        sentBody = await request.json();
        return HttpResponse.json({ ...athlete, phone: "5521999998888" });
      }),
    );
    renderWithToasts(<Harness />);

    const phoneInput = screen.getByLabelText("WhatsApp do aluno");
    expect(phoneInput).toHaveValue("(11) 98765-4321");

    fireEvent.change(phoneInput, { target: { value: "(21) 99999-8888" } });
    fireEvent.click(screen.getByRole("button", { name: /salvar alterações/i }));

    await screen.findByText(/alterações salvas/i);
    expect(sentBody).toMatchObject({ phone: "(21) 99999-8888" });
  });

  it("apagar o WhatsApp envia phone null", async () => {
    let sentBody: unknown;
    server.use(
      http.patch(`${API_BASE}/athletes/:id`, async ({ request }) => {
        sentBody = await request.json();
        return HttpResponse.json({ ...athlete, phone: null });
      }),
    );
    renderWithToasts(<Harness />);

    fireEvent.change(screen.getByLabelText("WhatsApp do aluno"), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByRole("button", { name: /salvar alterações/i }));

    await screen.findByText(/alterações salvas/i);
    expect(sentBody).toMatchObject({ phone: null });
  });

  it("mostra 'Confira o número com DDD.' quando a API recusa o telefone", async () => {
    server.use(
      http.patch(`${API_BASE}/athletes/:id`, () =>
        HttpResponse.json(
          { error: { code: "VALIDATION_ERROR", message: "phone" } },
          { status: 422 },
        ),
      ),
    );
    renderWithProviders(<Harness />);

    fireEvent.change(screen.getByLabelText("WhatsApp do aluno"), {
      target: { value: "(11) 91234-5678" },
    });
    fireEvent.click(screen.getByRole("button", { name: /salvar alterações/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Confira o número com DDD.",
    );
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
