import { screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { PublicCoachScreen } from "@/features/public-coach";
import { API_BASE } from "@/shared/lib/api/client";
import { getPublicCoachProfile } from "@/shared/lib/api/public-coach";
import { server } from "../msw/server";
import { renderWithProviders } from "../test-utils";

const PATH = (slug: string) => `${API_BASE}/coaches/by-slug/${slug}`;

describe("PublicCoachScreen (integração MSW)", () => {
  it("slug válido: renderiza nome, especialidade e CTA com href correto", async () => {
    renderWithProviders(<PublicCoachScreen slug="emerson-coach" />);

    // Loading skeleton deve aparecer primeiro
    expect(screen.getByRole("status")).toBeInTheDocument();

    // Dados do coach carregados
    expect(
      await screen.findByRole("heading", { name: "Emerson Coach" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Peito")).toBeInTheDocument();

    // CTA aponta para /signup?coach=emerson-coach
    const cta = screen.getByRole("link", { name: /treinar com emerson/i });
    expect(cta).toBeInTheDocument();
    expect(cta).toHaveAttribute("href", "/signup?coach=emerson-coach");
  });

  it("slug inválido: renderiza estado not-found branded", async () => {
    renderWithProviders(<PublicCoachScreen slug="nao-existe" />);

    expect(
      await screen.findByRole("heading", { name: /personal não encontrado/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/o link pode estar errado/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /voltar para a ironforge/i }),
    ).toHaveAttribute("href", "/");
  });

  it("slug válido bia-fit: renderiza nome correto", async () => {
    renderWithProviders(<PublicCoachScreen slug="bia-fit" />);

    expect(
      await screen.findByRole("heading", { name: "Bia Fit" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Glúteos")).toBeInTheDocument();

    const cta = screen.getByRole("link", { name: /treinar com bia/i });
    expect(cta).toHaveAttribute("href", "/signup?coach=bia-fit");
  });

  it("erro de API (500): renderiza estado not-found", async () => {
    server.use(
      http.get(
        PATH("emerson-coach"),
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    renderWithProviders(<PublicCoachScreen slug="emerson-coach" />);

    expect(
      await screen.findByRole("heading", { name: /personal não encontrado/i }),
    ).toBeInTheDocument();
  });

  it("contrato público NÃO vaza campos privados (id, email, maxAthletes, activeAthleteCount)", async () => {
    const profile = await getPublicCoachProfile("emerson-coach");
    expect(profile).not.toHaveProperty("id");
    expect(profile).not.toHaveProperty("email");
    expect(profile).not.toHaveProperty("maxAthletes");
    expect(profile).not.toHaveProperty("activeAthleteCount");
    expect(profile.displayName).toBe("Emerson Coach");
  });

  it("edge: specialties vazias e bio null não quebram a vitrine", async () => {
    server.use(
      http.get(PATH("emerson-coach"), () =>
        HttpResponse.json({
          displayName: "Sem Extras",
          avatarUrl: null,
          bio: null,
          cref: null,
          specialties: [],
        }),
      ),
    );

    renderWithProviders(<PublicCoachScreen slug="emerson-coach" />);

    // Nome e CTA presentes mesmo sem chips/bio/cref
    expect(
      await screen.findByRole("heading", { name: "Sem Extras" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /treinar com sem/i }),
    ).toHaveAttribute("href", "/signup?coach=emerson-coach");
  });
});
