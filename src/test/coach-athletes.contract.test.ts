import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { z } from "zod";
import { server } from "./msw/server";
import { makeAthlete } from "./msw/handlers";
import { API_BASE, ApiError } from "@/shared/lib/api/client";
import { getCoachAthletes } from "@/shared/lib/api/coach";
import { AthleteListItemSchema } from "@/entities/athlete";

/**
 * Teste de integração de CONTRATO: valida o endpoint GET /coach/athletes pelo
 * lado do cliente (MSW + parse Zod na borda), mesmo sem backend real.
 * É o padrão que as specs referenciam ("Teste MSW: ...").
 */
describe("GET /coach/athletes (contrato)", () => {
  it("retorna alunos do tenant e conforma ao schema Zod", async () => {
    const page = await getCoachAthletes({ token: "coach-jwt" });

    expect(page.items.length).toBeGreaterThanOrEqual(2);
    expect(page.nextCursor).toBeNull();
    // parse na borda já garantiu o shape; reforço explícito do contrato:
    for (const item of page.items) {
      expect(() => AthleteListItemSchema.parse(item)).not.toThrow();
    }
    expect(page.items[0].displayName).toBe("Ana Personal");
  });

  it("propaga 401 como ApiError quando não há token (isolamento multi-tenant)", async () => {
    await expect(getCoachAthletes({ token: "" })).rejects.toMatchObject({
      status: 401,
    });
    await expect(getCoachAthletes({ token: "" })).rejects.toBeInstanceOf(ApiError);
  });

  it("trata lista vazia (coach novo)", async () => {
    server.use(
      http.get(`${API_BASE}/coach/athletes`, () =>
        HttpResponse.json({ items: [], nextCursor: null }),
      ),
    );
    const page = await getCoachAthletes({ token: "coach-jwt" });
    expect(page.items).toEqual([]);
  });

  it("falha o parse quando o servidor quebra o contrato (shape inválido)", async () => {
    server.use(
      http.get(`${API_BASE}/coach/athletes`, () =>
        HttpResponse.json({
          items: [{ ...makeAthlete(), goal: "powerlifting" }], // enum inválido
          nextCursor: null,
        }),
      ),
    );
    await expect(getCoachAthletes({ token: "coach-jwt" })).rejects.toBeInstanceOf(
      z.ZodError,
    );
  });

  it("repassa o cursor de paginação na query", async () => {
    let seenUrl = "";
    server.use(
      http.get(`${API_BASE}/coach/athletes`, ({ request }) => {
        seenUrl = request.url;
        return HttpResponse.json({ items: [makeAthlete()], nextCursor: "c2" });
      }),
    );
    const page = await getCoachAthletes({ token: "coach-jwt", cursor: "c1" });
    expect(seenUrl).toContain("cursor=c1");
    expect(page.nextCursor).toBe("c2");
  });
});
