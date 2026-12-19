import { HttpResponse, http } from "msw";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { AthleteSchema } from "@/entities/athlete";
import {
  deleteAthlete,
  getAthlete,
  getAthletes,
  updateAthlete,
} from "@/shared/lib/api/athletes";
import { API_BASE, ApiError } from "@/shared/lib/api/client";
import {
  createInvite,
  deleteInvite,
  getInvites,
} from "@/shared/lib/api/invitations";
import { clearSession } from "@/shared/lib/auth/session";
import { makeAthlete, resetAthletes } from "./msw/handlers";
import { server } from "./msw/server";

/**
 * Teste de integração de CONTRATO: valida os endpoints /athletes* e
 * /athletes/invites pelo lado do cliente (MSW + parse Zod na borda).
 */
afterEach(() => resetAthletes());

describe("GET /athletes (contrato)", () => {
  it("retorna o envelope { items, total } e conforma ao schema Zod", async () => {
    const page = await getAthletes();

    expect(page.total).toBeGreaterThanOrEqual(2);
    for (const item of page.items) {
      expect(() => AthleteSchema.parse(item)).not.toThrow();
    }
    expect(page.items[0].displayName).toBe("Ana Personal");
  });

  it("filtra por status via query param", async () => {
    const pending = await getAthletes({ status: "pending" });
    expect(pending.items.every((a) => a.status === "pending")).toBe(true);
    expect(pending.items.length).toBeGreaterThanOrEqual(1);
  });

  it("envia q, limit e offset e devolve o total da busca", async () => {
    let url: URL | null = null;
    server.use(
      http.get(`${API_BASE}/athletes`, ({ request }) => {
        url = new URL(request.url);
        return HttpResponse.json({ items: [makeAthlete()], total: 7 });
      }),
    );
    const page = await getAthletes({ q: "ana", limit: 1, offset: 2 });
    expect(page.total).toBe(7);
    expect(url!.searchParams.get("q")).toBe("ana");
    expect(url!.searchParams.get("limit")).toBe("1");
    expect(url!.searchParams.get("offset")).toBe("2");
  });

  it("propaga 401 como ApiError quando não há sessão", async () => {
    clearSession();
    await expect(getAthletes()).rejects.toBeInstanceOf(ApiError);
    await expect(getAthletes()).rejects.toMatchObject({ status: 401 });
  });

  it("trata lista vazia (coach novo)", async () => {
    server.use(
      http.get(`${API_BASE}/athletes`, () =>
        HttpResponse.json({ items: [], total: 0 }),
      ),
    );
    const page = await getAthletes();
    expect(page).toEqual({ items: [], total: 0 });
  });

  it("falha o parse quando o servidor devolve o array antigo", async () => {
    server.use(
      http.get(`${API_BASE}/athletes`, () =>
        HttpResponse.json([makeAthlete()]),
      ),
    );
    await expect(getAthletes()).rejects.toBeInstanceOf(z.ZodError);
  });

  it("falha o parse quando o servidor quebra o contrato (shape inválido)", async () => {
    server.use(
      http.get(`${API_BASE}/athletes`, () =>
        HttpResponse.json({
          items: [{ ...makeAthlete(), goal: "powerlifting" }],
          total: 1,
        }),
      ),
    );
    await expect(getAthletes()).rejects.toBeInstanceOf(z.ZodError);
  });
});

describe("GET /athletes/{id} (contrato)", () => {
  it("retorna o aluno pelo id", async () => {
    const athlete = await getAthlete("ath_1");
    expect(athlete.displayName).toBe("Ana Personal");
  });

  it("404 quando o aluno não pertence ao coach (isolamento multi-tenant)", async () => {
    await expect(getAthlete("nao-existe")).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe("PATCH /athletes/{id} (contrato)", () => {
  it("atualiza campos editáveis e retorna o aluno completo", async () => {
    const updated = await updateAthlete("ath_1", {
      goal: "cutting",
      bodyweightKg: 70,
    });
    expect(updated.goal).toBe("cutting");
    expect(updated.bodyweightKg).toBe(70);
    expect(updated.displayName).toBe("Ana Personal");
  });

  it("422 quando o body é inválido", async () => {
    server.use(
      http.patch(`${API_BASE}/athletes/ath_1`, () =>
        HttpResponse.json(
          { error: { code: "VALIDATION_ERROR", message: "inválido" } },
          { status: 422 },
        ),
      ),
    );
    await expect(
      updateAthlete("ath_1", { goal: "cutting" }),
    ).rejects.toMatchObject({ status: 422 });
  });

  it("404 quando o aluno não existe", async () => {
    await expect(
      updateAthlete("nao-existe", { goal: "cutting" }),
    ).rejects.toMatchObject({ status: 404 });
  });
});

describe("DELETE /athletes/{id} (contrato)", () => {
  it("remove o aluno (204) e ele some da listagem", async () => {
    await expect(deleteAthlete("ath_1")).resolves.toBeUndefined();
    const athletes = await getAthletes();
    expect(
      athletes.items.find((athlete) => athlete.id === "ath_1"),
    ).toBeUndefined();
  });

  it("404 quando o aluno não existe", async () => {
    await expect(deleteAthlete("nao-existe")).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe("/athletes/invites (contrato)", () => {
  it("lista convites como array puro", async () => {
    await expect(getInvites()).resolves.toEqual([]);
  });

  it("cria convite por link puro (sem e-mail) e retorna token/deepLink", async () => {
    const invite = await createInvite({});
    expect(invite.email).toBeNull();
    expect(invite.token).toBeTruthy();
    expect(invite.deepLink).toContain(invite.token);
  });

  it("cria convite com e-mail e ele aparece na listagem", async () => {
    await createInvite({ email: "novato@academia.com" });
    const invites = await getInvites();
    expect(invites.some((i) => i.email === "novato@academia.com")).toBe(true);
  });

  it("409 ao duplicar convite para o mesmo e-mail", async () => {
    await createInvite({ email: "dup@academia.com" });
    await expect(
      createInvite({ email: "dup@academia.com" }),
    ).rejects.toMatchObject({
      status: 409,
    });
  });

  it("revoga convite (204) e ele some da listagem", async () => {
    const invite = await createInvite({ email: "revogar@academia.com" });
    await expect(deleteInvite(invite.id)).resolves.toBeUndefined();
    const invites = await getInvites();
    expect(invites.find((i) => i.id === invite.id)).toBeUndefined();
  });

  it("404 ao revogar convite inexistente", async () => {
    await expect(deleteInvite("nao-existe")).rejects.toMatchObject({
      status: 404,
    });
  });
});
