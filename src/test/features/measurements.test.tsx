import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { delay, HttpResponse, http } from "msw";
import { afterEach, describe, expect, it } from "vitest";
import { MeasurementsCard } from "@/features/measurements";
import { API_BASE } from "@/shared/lib/api/client";
import {
  clearMeasurements,
  resetMeasurements,
} from "@/shared/lib/msw/measurement-handlers";
import { server } from "../msw/server";
import { renderWithProviders, renderWithToasts } from "../test-utils";

const ATHLETE = "ath_1";

afterEach(() => {
  resetMeasurements();
});

function renderCard(athleteId = ATHLETE) {
  return renderWithProviders(
    <MeasurementsCard athleteId={athleteId} athleteName="Bruno Aluno" />,
  );
}

function renderCardWithToasts(athleteId = ATHLETE) {
  return renderWithToasts(
    <MeasurementsCard athleteId={athleteId} athleteName="Bruno Aluno" />,
  );
}

/** Circunferências, observação e fotos vivem na linha de detalhe da tabela. */
function openDetail(index = 0) {
  fireEvent.click(screen.getAllByRole("button", { name: /detalhes/i })[index]!);
}

describe("medidas do aluno", () => {
  it("lista o histórico com a evolução em relação à medida anterior", async () => {
    renderCard();

    expect(await screen.findByText(/83,2 kg|83.2 kg/)).toBeInTheDocument();
    expect(screen.getByText(/82 kg/)).toBeInTheDocument();
    // 83,2 menos 82: a variação é o que o personal olha primeiro.
    expect(screen.getByText(/\+1,2|\+1\.2/)).toBeInTheDocument();
  });

  it("mostra um traço no campo que o personal não preencheu", async () => {
    renderCard();
    await screen.findByText(/83,2 kg|83.2 kg/);

    openDetail();

    // hipCm e calfCm vêm null do servidor e não podem virar "0" nem "null".
    expect(screen.queryByText(/null/)).not.toBeInTheDocument();
    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });

  it("convida a registrar a primeira quando o aluno não tem nenhuma", async () => {
    clearMeasurements();
    renderCard();

    expect(
      await screen.findByText(/nenhuma medida registrada/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /registrar a primeira medida/i }),
    ).toBeInTheDocument();
  });

  it("registra uma medida omitindo os campos deixados em branco e confirma com um toast", async () => {
    const bodies: Record<string, unknown>[] = [];
    server.use(
      http.post(
        `${API_BASE}/athletes/:id/measurements`,
        async ({ request }) => {
          const body = (await request.json()) as Record<string, unknown>;
          bodies.push(body);

          return HttpResponse.json(
            {
              id: "m9",
              athleteId: ATHLETE,
              recordedBy: "coach-1",
              bodyFatPercent: null,
              chestCm: null,
              waistCm: null,
              hipCm: null,
              rightArmCm: null,
              leftArmCm: null,
              rightThighCm: null,
              leftThighCm: null,
              calfCm: null,
              notes: null,
              version: 1,
              createdAt: "2026-08-25T00:00:00.000Z",
              updatedAt: "2026-08-25T00:00:00.000Z",
              ...body,
            },
            { status: 201 },
          );
        },
      ),
    );

    renderCardWithToasts();
    fireEvent.click(
      await screen.findByRole("button", { name: /nova medida/i }),
    );

    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/data/i), {
      target: { value: "2026-08-25" },
    });
    fireEvent.change(within(dialog).getByLabelText(/peso/i), {
      target: { value: "84" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /salvar/i }));

    await waitFor(() => expect(bodies).toHaveLength(1));
    // O schema de entrada recusa null e trata 0 como valor real, então campo
    // vazio precisa sair do payload em vez de virar zero.
    expect(bodies[0]).not.toHaveProperty("hipCm");
    expect(bodies[0]).not.toHaveProperty("bodyFatPercent");
    expect(bodies[0]!.weightKg).toBe(84);

    const toastRegion = screen.getByRole("status", { name: "Notificações" });
    expect(
      await within(toastRegion).findByText("Medida registrada."),
    ).toBeInTheDocument();
  });

  it("mostra erro inline no modal quando salvar a medida falha", async () => {
    server.use(
      http.post(
        `${API_BASE}/athletes/:id/measurements`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    renderCard();
    fireEvent.click(
      await screen.findByRole("button", { name: /nova medida/i }),
    );

    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/data/i), {
      target: { value: "2026-08-25" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /salvar/i }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      /não foi possível salvar/i,
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("edita uma medida existente e confirma com um toast", async () => {
    renderCardWithToasts();
    fireEvent.click(
      (await screen.findAllByRole("button", { name: /editar medida/i }))[0]!,
    );

    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/peso/i), {
      target: { value: "85" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /salvar/i }));

    const toastRegion = screen.getByRole("status", { name: "Notificações" });
    expect(
      await within(toastRegion).findByText("Medida atualizada."),
    ).toBeInTheDocument();
  });

  it("apaga uma medida só depois da confirmação e mostra um toast", async () => {
    const deletes: string[] = [];
    server.use(
      http.delete(`${API_BASE}/measurements/:id`, ({ params }) => {
        deletes.push(String(params.id));

        return new HttpResponse(null, { status: 204 });
      }),
    );

    renderCardWithToasts();
    fireEvent.click(
      (await screen.findAllByRole("button", { name: /apagar medida/i }))[0]!,
    );

    expect(deletes).toHaveLength(0);

    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: /apagar|confirmar|excluir/i }),
    );

    await waitFor(() => expect(deletes).toEqual(["m2"]));

    const toastRegion = screen.getByRole("status", { name: "Notificações" });
    expect(
      await within(toastRegion).findByText("Medida apagada."),
    ).toBeInTheDocument();
  });

  it("mostra erro inline no modal quando apagar a medida falha", async () => {
    server.use(
      http.delete(
        `${API_BASE}/measurements/:id`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    renderCard();
    fireEvent.click(
      (await screen.findAllByRole("button", { name: /apagar medida/i }))[0]!,
    );

    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: /apagar|confirmar|excluir/i }),
    );

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      /não foi possível apagar/i,
    );
  });

  it("não quebra quando o aluno é de outro personal e a API responde 404", async () => {
    renderCard("ath_outsider");

    expect(
      await screen.findByText(/medidas indisponíveis/i),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("busca as fotos só quando o personal abre a medida", async () => {
    let calls = 0;
    server.use(
      http.get(`${API_BASE}/measurements/:id/photos`, () => {
        calls += 1;

        return HttpResponse.json([]);
      }),
    );

    renderCard();
    await screen.findByText(/83,2 kg|83.2 kg/);

    // A URL assinada vale 5 minutos: pedir as fotos de um histórico inteiro que
    // ninguém vai abrir gasta requisição e espalha link de foto de corpo à toa.
    expect(calls).toBe(0);

    openDetail();
    fireEvent.click(screen.getAllByRole("button", { name: /ver fotos/i })[0]!);

    await waitFor(() => expect(calls).toBe(1));
  });

  it("mostra a foto pronta e trata a pendente como processando", async () => {
    renderCard();
    await screen.findByText(/83,2 kg|83.2 kg/);
    openDetail();
    fireEvent.click(screen.getAllByRole("button", { name: /ver fotos/i })[0]!);

    expect(await screen.findByAltText(/frente/i)).toBeInTheDocument();
    expect(screen.getByText(/processando/i)).toBeInTheDocument();
  });

  it("recusa arquivo maior que o limite antes de falar com a API", async () => {
    let uploads = 0;
    server.use(
      http.post(`${API_BASE}/measurements/:id/photos/uploads`, () => {
        uploads += 1;

        return HttpResponse.json({}, { status: 201 });
      }),
    );

    renderCard();
    await screen.findByText(/83,2 kg|83.2 kg/);
    openDetail();
    fireEvent.click(screen.getAllByRole("button", { name: /ver fotos/i })[0]!);

    const input = await screen.findByLabelText(/enviar foto — lateral/i);
    const tooBig = new File(["x"], "grande.jpg", { type: "image/jpeg" });
    Object.defineProperty(tooBig, "size", { value: 16 * 1024 * 1024 });
    fireEvent.change(input, { target: { files: [tooBig] } });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /15\s?MB|muito grande|tamanho/i,
    );
    expect(uploads).toBe(0);
  });

  it("recusa arquivo que não é imagem aceita", async () => {
    let uploads = 0;
    server.use(
      http.post(`${API_BASE}/measurements/:id/photos/uploads`, () => {
        uploads += 1;

        return HttpResponse.json({}, { status: 201 });
      }),
    );

    renderCard();
    await screen.findByText(/83,2 kg|83.2 kg/);
    openDetail();
    fireEvent.click(screen.getAllByRole("button", { name: /ver fotos/i })[0]!);

    const input = await screen.findByLabelText(/enviar foto — lateral/i);
    fireEvent.change(input, {
      target: {
        files: [new File(["x"], "treino.pdf", { type: "application/pdf" })],
      },
    });

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(uploads).toBe(0);
  });

  it("sobe a foto reservando, enviando ao storage e confirmando", async () => {
    const steps: string[] = [];
    server.use(
      http.post(
        `${API_BASE}/measurements/:id/photos/uploads`,
        async ({ request }) => {
          const body = (await request.json()) as {
            angle: string;
            sizeBytes: number;
          };
          steps.push(`reserve:${body.angle}:${body.sizeBytes}`);

          return HttpResponse.json(
            {
              photoId: "p9",
              uploadUrl: "https://storage.local/upload/p9",
              expiresAt: new Date().toISOString(),
            },
            { status: 201 },
          );
        },
      ),
      http.put("https://storage.local/upload/p9", () => {
        steps.push("put");

        return new HttpResponse(null, { status: 200 });
      }),
      http.post(`${API_BASE}/photos/p9/complete`, () => {
        steps.push("complete");

        return HttpResponse.json({
          id: "p9",
          athleteId: ATHLETE,
          measurementId: "m2",
          angle: "side",
          status: "ready",
          takenAt: new Date().toISOString(),
          url: "https://storage.local/signed/p9.jpg",
          createdAt: new Date().toISOString(),
        });
      }),
    );

    renderCardWithToasts();
    await screen.findByText(/83,2 kg|83.2 kg/);
    openDetail();
    fireEvent.click(screen.getAllByRole("button", { name: /ver fotos/i })[0]!);

    const input = await screen.findByLabelText(/enviar foto — lateral/i);
    const file = new File(["conteudo"], "lateral.jpg", { type: "image/jpeg" });
    Object.defineProperty(file, "size", { value: 8 });
    fireEvent.change(input, { target: { files: [file] } });

    // O binário nunca passa pela API: reserva, PUT direto no storage, confirma.
    await waitFor(() =>
      expect(steps).toEqual(["reserve:side:8", "put", "complete"]),
    );

    const toastRegion = screen.getByRole("status", { name: "Notificações" });
    expect(
      await within(toastRegion).findByText("Foto enviada."),
    ).toBeInTheDocument();
  });

  it("avisa quando a reserva do upload falha no servidor", async () => {
    server.use(
      http.post(
        `${API_BASE}/measurements/:id/photos/uploads`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    renderCard();
    await screen.findByText(/83,2 kg|83.2 kg/);
    openDetail();
    fireEvent.click(screen.getAllByRole("button", { name: /ver fotos/i })[0]!);

    const input = await screen.findByLabelText(/enviar foto — lateral/i);
    const file = new File(["conteudo"], "lateral.jpg", { type: "image/jpeg" });
    Object.defineProperty(file, "size", { value: 8 });
    fireEvent.change(input, { target: { files: [file] } });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /falha no envio/i,
    );
  });

  describe("estado pendente", () => {
    const neverResolves = async () => {
      await delay("infinite");
    };

    it("salvar medida trava o botão com 'Salvando…'", async () => {
      server.use(http.patch(`${API_BASE}/measurements/:id`, neverResolves));
      renderCard();
      fireEvent.click(
        (await screen.findAllByRole("button", { name: /editar medida/i }))[0]!,
      );

      const dialog = await screen.findByRole("dialog");
      fireEvent.change(within(dialog).getByLabelText(/peso/i), {
        target: { value: "85" },
      });
      fireEvent.click(within(dialog).getByRole("button", { name: /salvar/i }));

      expect(
        await within(dialog).findByRole("button", { name: "Salvando…" }),
      ).toBeDisabled();
    });

    it("apagar medida trava o botão com 'Apagando…'", async () => {
      server.use(http.delete(`${API_BASE}/measurements/:id`, neverResolves));
      renderCard();
      fireEvent.click(
        (await screen.findAllByRole("button", { name: /apagar medida/i }))[0]!,
      );

      const dialog = await screen.findByRole("dialog");
      fireEvent.click(
        within(dialog).getByRole("button", { name: /apagar medida/i }),
      );

      expect(
        await within(dialog).findByRole("button", { name: "Apagando…" }),
      ).toBeDisabled();
    });

    it("enviar foto mostra 'Enviando…' enquanto a reserva não responde", async () => {
      server.use(
        http.post(`${API_BASE}/measurements/:id/photos/uploads`, neverResolves),
      );
      renderCard();
      await screen.findByText(/83,2 kg|83.2 kg/);
      openDetail();
      fireEvent.click(
        screen.getAllByRole("button", { name: /ver fotos/i })[0]!,
      );

      const input = await screen.findByLabelText(/enviar foto — lateral/i);
      const file = new File(["conteudo"], "lateral.jpg", {
        type: "image/jpeg",
      });
      Object.defineProperty(file, "size", { value: 8 });
      fireEvent.change(input, { target: { files: [file] } });

      expect(await screen.findByText("Enviando…")).toBeInTheDocument();
    });
  });
});
