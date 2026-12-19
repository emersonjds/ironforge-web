import { fireEvent, screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { RetentionRadar } from "@/features/retention";
import { API_BASE } from "@/shared/lib/api/client";
import type { CoachRetentionData } from "@/shared/lib/api/retention";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";

const RETENTION_URL = `${API_BASE}/coaches/me/retention`;

function retention(
  items: CoachRetentionData["items"] = [
    {
      athleteId: "ath_1",
      athleteName: "Elisa Rocha",
      lastSessionAt: "2026-12-01T10:00:00.000Z",
      phone: "5511987654321",
      reasons: [
        { type: "inactive", days: 9 },
        { type: "plan_ending", endDate: "2026-12-24" },
      ],
    },
    {
      athleteId: "ath_2",
      athleteName: "Fábio Nunes",
      lastSessionAt: null,
      phone: null,
      reasons: [{ type: "inactive", days: null }],
    },
    {
      athleteId: "ath_3",
      athleteName: "Gabi Torres Lima",
      lastSessionAt: "2026-12-18T10:00:00.000Z",
      phone: null,
      reasons: [
        {
          type: "load_stalled",
          exerciseId: "ex_1",
          exerciseName: "Supino reto",
          topWeight: 60,
        },
      ],
    },
    {
      athleteId: "ath_4",
      athleteName: "Diego Martins",
      lastSessionAt: "2026-12-18T10:00:00.000Z",
      phone: null,
      reasons: [{ type: "plan_ending", endDate: "2027-01-05" }],
    },
  ],
): CoachRetentionData {
  return { inactiveDays: 7, items };
}

function serveRetention(data: CoachRetentionData) {
  server.use(http.get(RETENTION_URL, () => HttpResponse.json(data)));
}

function waHref(message: string, phone = "") {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

describe("radar de retenção", () => {
  it("mostra os motivos de cada aluno com link para a página dele", async () => {
    serveRetention(retention());
    renderWithProviders(<RetentionRadar />);

    expect(
      await screen.findByRole("link", { name: "Elisa Rocha" }),
    ).toHaveAttribute("href", "/students/ath_1");
    expect(screen.getByText("Sem treinar há 9 dias")).toBeInTheDocument();
    expect(screen.getByText("Plano termina em 24/12")).toBeInTheDocument();
    expect(screen.getByText("Ainda não treinou")).toBeInTheDocument();
    expect(
      screen.getByText("Carga parada em Supino reto (60 kg)"),
    ).toBeInTheDocument();
    expect(screen.getByText("Plano termina em 05/01")).toBeInTheDocument();
  });

  it("o botão de mensagem abre o WhatsApp com o texto do primeiro motivo", async () => {
    serveRetention(retention());
    renderWithProviders(<RetentionRadar />);

    const message = (name: string) =>
      screen.getByRole("link", {
        name: `Mandar mensagem no WhatsApp para ${name}`,
      });

    expect(await screen.findByText("Ainda não treinou")).toBeInTheDocument();
    expect(message("Elisa Rocha")).toHaveAttribute(
      "href",
      waHref(
        "Oi, Elisa! Senti sua falta nos treinos. Bora voltar esta semana? Qualquer coisa me chama.",
        "5511987654321",
      ),
    );
    expect(message("Elisa Rocha")).toHaveAttribute("target", "_blank");
    expect(message("Elisa Rocha")).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
    expect(message("Fábio Nunes")).toHaveAttribute(
      "href",
      waHref(
        "Oi, Fábio! Seu treino já está no app. Que tal começar hoje? Se tiver dúvida, me chama.",
      ),
    );
    expect(message("Gabi Torres Lima")).toHaveAttribute(
      "href",
      waHref(
        "Oi, Gabi! Vi que a carga no Supino reto estabilizou. Vamos ajustar o treino para voltar a evoluir?",
      ),
    );
    expect(message("Diego Martins")).toHaveAttribute(
      "href",
      waHref(
        "Oi, Diego! Seu plano atual termina em 05/01. Vamos conversar sobre a próxima fase?",
      ),
    );
  });

  it("o seletor de inatividade envia inactiveDays e marca o botão ativo", async () => {
    const requested: (string | null)[] = [];
    const zones: (string | null)[] = [];
    server.use(
      http.get(RETENTION_URL, ({ request }) => {
        const params = new URL(request.url).searchParams;
        requested.push(params.get("inactiveDays"));
        zones.push(params.get("tz"));
        return HttpResponse.json(retention());
      }),
    );
    renderWithProviders(<RetentionRadar />);

    await screen.findByText("Ainda não treinou");
    const selector = screen.getByRole("group", { name: "Dias sem treinar" });
    expect(
      within(selector).getByRole("button", { name: "7 dias" }),
    ).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(within(selector).getByRole("button", { name: "14 dias" }));

    expect(
      await within(selector).findByRole("button", {
        name: "14 dias",
        pressed: true,
      }),
    ).toBeInTheDocument();
    expect(
      within(selector).getByRole("button", { name: "7 dias" }),
    ).toHaveAttribute("aria-pressed", "false");
    await screen.findByText("Ainda não treinou");
    expect(requested).toEqual(["7", "14"]);
    expect(zones[0]).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone);
  });

  it("sem alunos em risco mostra o vazio", async () => {
    serveRetention(retention([]));
    renderWithProviders(<RetentionRadar />);

    expect(
      await screen.findByText("Nenhum aluno em risco com esse filtro."),
    ).toBeInTheDocument();
  });

  it("com falha mostra erro e tenta de novo", async () => {
    server.use(
      http.get(RETENTION_URL, () => new HttpResponse(null, { status: 500 })),
    );
    renderWithProviders(<RetentionRadar />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível carregar o radar.",
    );

    serveRetention(retention());
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(await screen.findByText("Ainda não treinou")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
