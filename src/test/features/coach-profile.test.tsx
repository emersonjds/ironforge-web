import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { delay, HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { CoachProfileScreen } from "@/features/coach-profile";
import { API_BASE } from "@/shared/lib/api/client";
import { server } from "../msw/server";
import { renderWithProviders, renderWithToasts } from "../test-utils";

describe("CoachProfileScreen (integração MSW)", () => {
  it("carrega os dados do personal no formulário", async () => {
    renderWithProviders(<CoachProfileScreen />);

    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(
      await screen.findByDisplayValue("Emerson Coach"),
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue("emerson-coach")).toBeInTheDocument();
    expect(screen.getByDisplayValue("012345-G/SP")).toBeInTheDocument();
  });

  it("mostra o total de alunos ativos", async () => {
    renderWithProviders(<CoachProfileScreen />);

    expect(await screen.findByText(/12 alunos ativos/i)).toBeInTheDocument();
  });

  it("marca as especialidades já cadastradas do personal", async () => {
    renderWithProviders(<CoachProfileScreen />);

    const chest = await screen.findByLabelText("Peito");
    const backUpper = screen.getByLabelText("Costas (superior)");
    const glutes = screen.getByLabelText("Glúteos");

    expect(chest).toBeChecked();
    expect(backUpper).toBeChecked();
    expect(glutes).not.toBeChecked();
  });

  it("marcar/desmarcar uma especialidade habilita salvar e atualiza a prévia", async () => {
    renderWithProviders(<CoachProfileScreen />);

    const glutes = await screen.findByLabelText("Glúteos");
    const save = screen.getByRole("button", { name: /salvar/i });
    expect(save).toBeDisabled();

    fireEvent.click(glutes);

    await waitFor(() => expect(save).toBeEnabled());
    const preview = screen.getByRole("region", {
      name: /como o aluno vê você/i,
    });
    expect(within(preview).getByText(/Glúteos/)).toBeInTheDocument();
  });

  it("aponta a vitrine para o slug atual", async () => {
    renderWithProviders(<CoachProfileScreen />);

    const link = await screen.findByRole("link", { name: /abrir vitrine/i });

    expect(link).toHaveAttribute("href", "/p/emerson-coach");
  });

  it("só habilita salvar depois de uma alteração", async () => {
    renderWithProviders(<CoachProfileScreen />);

    const save = await screen.findByRole("button", { name: /salvar/i });
    expect(save).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/^nome$/i), {
      target: { value: "Emerson Silva" },
    });

    await waitFor(() => expect(save).toBeEnabled());
  });

  it("salva a alteração e confirma com um toast", async () => {
    renderWithToasts(<CoachProfileScreen />);

    const bio = await screen.findByLabelText(/^bio$/i);
    fireEvent.change(bio, { target: { value: "Nova bio" } });
    fireEvent.click(screen.getByRole("button", { name: /salvar/i }));

    const toastRegion = screen.getByRole("status", { name: "Notificações" });
    expect(
      await within(toastRegion).findByText("Perfil atualizado."),
    ).toBeInTheDocument();
  });

  it("trava o botão com 'Salvando…' enquanto o PATCH não responde", async () => {
    server.use(
      http.patch(`${API_BASE}/coaches/me`, async () => {
        await delay("infinite");
      }),
    );
    renderWithProviders(<CoachProfileScreen />);

    fireEvent.change(await screen.findByLabelText(/^bio$/i), {
      target: { value: "Bio pendente" },
    });
    fireEvent.click(screen.getByRole("button", { name: /salvar/i }));

    expect(
      await screen.findByRole("button", { name: "Salvando…" }),
    ).toBeDisabled();
  });

  it("avisa quando o PATCH falha em vez de voltar a 'Salvar' em silêncio", async () => {
    server.use(
      http.patch(
        `${API_BASE}/coaches/me`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    renderWithProviders(<CoachProfileScreen />);

    const bio = await screen.findByLabelText(/^bio$/i);
    fireEvent.change(bio, { target: { value: "Bio que não salva" } });
    fireEvent.click(screen.getByRole("button", { name: /salvar/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /não foi possível salvar/i,
    );
  });

  it("não envia avatarUrl no PATCH", async () => {
    let sentBody: Record<string, unknown> | null = null;
    server.use(
      http.patch(`${API_BASE}/coaches/me`, async ({ request }) => {
        sentBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          id: "coach_1",
          email: "personal@ironforge.test",
          displayName: "Emerson Coach",
          avatarUrl: null,
          slug: "emerson-coach",
          bio: "Bio sem avatar",
          cref: "012345-G/SP",
          specialties: ["chest"],
          maxAthletes: 50,
          activeAthleteCount: 12,
          createdAt: "2026-01-01T00:00:00.000Z",
        });
      }),
    );

    renderWithProviders(<CoachProfileScreen />);

    const bio = await screen.findByLabelText(/^bio$/i);
    fireEvent.change(bio, { target: { value: "Bio sem avatar" } });
    fireEvent.click(screen.getByRole("button", { name: /salvar/i }));

    await waitFor(() => expect(sentBody).not.toBeNull());
    expect(sentBody).not.toHaveProperty("avatarUrl");
  });

  it("mostra erro com retry quando a API falha", async () => {
    server.use(
      http.get(
        `${API_BASE}/coaches/me`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    renderWithProviders(<CoachProfileScreen />);

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /tentar de novo/i }),
    ).toBeInTheDocument();
  });

  it("retry reloads the profile after a failed load", async () => {
    server.use(
      http.get(
        `${API_BASE}/coaches/me`,
        () => new HttpResponse(null, { status: 500 }),
        { once: true },
      ),
    );
    renderWithProviders(<CoachProfileScreen />);

    fireEvent.click(
      await screen.findByRole("button", { name: /tentar de novo/i }),
    );
    expect(
      await screen.findByDisplayValue("Emerson Coach"),
    ).toBeInTheDocument();
  });

  describe("sparse profile", () => {
    const sparseProfile = {
      id: "coach_2",
      email: "novo@ironforge.test",
      displayName: "Novo Coach",
      avatarUrl: null,
      slug: "novo-coach",
      bio: null,
      cref: null,
      specialties: [],
      maxAthletes: null,
      activeAthleteCount: 1,
      createdAt: "2026-01-01T00:00:00.000Z",
    };

    function serveSparseProfile(onPatch: (body: unknown) => void = () => {}) {
      server.use(
        http.get(`${API_BASE}/coaches/me`, () =>
          HttpResponse.json(sparseProfile),
        ),
        http.patch(`${API_BASE}/coaches/me`, async ({ request }) => {
          const body = await request.json();
          onPatch(body);
          return HttpResponse.json({ ...sparseProfile, ...(body as object) });
        }),
      );
    }

    it("fills empty fields and shows preview placeholders and the singular count", async () => {
      serveSparseProfile();
      renderWithProviders(<CoachProfileScreen />);

      expect(await screen.findByText("1 aluno ativo")).toBeInTheDocument();
      expect(screen.getByLabelText("CREF")).toHaveValue("");
      expect(screen.getByText("CREF —")).toBeInTheDocument();
      expect(screen.getByText("Especialidade")).toBeInTheDocument();

      fireEvent.change(screen.getByLabelText("Nome"), {
        target: { value: "" },
      });
      expect(await screen.findByText("Informe o nome")).toBeInTheDocument();
      expect(screen.getByLabelText("Nome")).toHaveAttribute(
        "aria-describedby",
        "cp-name-error",
      );
      expect(screen.getByText("Seu nome")).toBeInTheDocument();
      expect(screen.getByText("?")).toBeInTheDocument();
    });

    it("validates slug and bio inline", async () => {
      serveSparseProfile();
      renderWithProviders(<CoachProfileScreen />);
      await screen.findByDisplayValue("novo-coach");

      fireEvent.change(screen.getByLabelText("Endereço da sua vitrine"), {
        target: { value: "" },
      });
      expect(
        await screen.findByText("Informe o endereço da sua vitrine"),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Abrir vitrine" }),
      ).toHaveAttribute("href", "/p/");

      fireEvent.change(screen.getByLabelText("Bio"), {
        target: { value: "a".repeat(501) },
      });
      expect(
        await screen.findByText("Máx. 500 caracteres"),
      ).toBeInTheDocument();
    });

    it("sends empty CREF and bio as null and shows the saved state", async () => {
      let sentBody: unknown = null;
      serveSparseProfile((body) => {
        sentBody = body;
      });
      renderWithToasts(<CoachProfileScreen />);
      await screen.findByDisplayValue("novo-coach");

      fireEvent.change(screen.getByLabelText("CREF"), {
        target: { value: "999999-G/SP" },
      });
      fireEvent.change(screen.getByLabelText("CREF"), {
        target: { value: "" },
      });
      fireEvent.click(screen.getByLabelText("Peito"));
      fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

      await waitFor(() => expect(sentBody).not.toBeNull());
      expect(sentBody).toMatchObject({
        cref: null,
        bio: null,
        maxAthletes: null,
        specialties: ["chest"],
      });
      const toastRegion = screen.getByRole("status", { name: "Notificações" });
      expect(
        await within(toastRegion).findByText("Perfil atualizado."),
      ).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
      expect(screen.queryByText("Salvo ✓")).not.toBeInTheDocument();
    });
  });
});
