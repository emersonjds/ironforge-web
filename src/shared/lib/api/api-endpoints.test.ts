import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { server } from "@/test/msw/server";
import { getAssignment, getAssignments } from "./assignments";
import { API_BASE, apiPut } from "./client";
import { getDietTemplate, getDietTemplates } from "./diets";
import { getPlanTemplates } from "./plans";
import { getVideo, unlinkExerciseDemo } from "./video";

let requested: string[] = [];
const record = ({ request }: { request: Request }) => {
  requested.push(`${request.method} ${request.url.replace(API_BASE, "")}`);
};

beforeEach(() => {
  requested = [];
  server.events.on("request:start", record);
});

afterEach(() => {
  server.events.removeListener("request:start", record);
});

const notFound = () =>
  HttpResponse.json(
    { error: { code: "NOT_FOUND", message: "não existe", details: {} } },
    { status: 404 },
  );

describe("filtros na query string", () => {
  it("fichas de treino enviam todos os filtros preenchidos, inclusive limit 0", async () => {
    await getPlanTemplates({
      targetLevel: "beginner",
      targetGoal: "hypertrophy",
      search: "perna",
      limit: 0,
      offset: 20,
    });

    expect(requested).toEqual([
      "GET /plan-templates?targetLevel=beginner&targetGoal=hypertrophy&search=perna&limit=0&offset=20",
    ]);
  });

  it("filtros vazios não geram query string", async () => {
    await getPlanTemplates({});
    await getDietTemplates({});
    await getAssignments({});

    expect(requested).toEqual([
      "GET /plan-templates",
      "GET /diet-templates",
      "GET /assignments",
    ]);
  });

  it("dietas enviam busca e paginação", async () => {
    await getDietTemplates({ search: "low carb", limit: 5, offset: 10 });

    expect(requested).toEqual([
      "GET /diet-templates?search=low+carb&limit=5&offset=10",
    ]);
  });

  it("atribuições filtram por aluno e status", async () => {
    await getAssignments({
      athleteId: "a-1",
      status: "active",
      limit: 1,
      offset: 0,
    });

    expect(requested).toEqual([
      "GET /assignments?athleteId=a-1&status=active&limit=1&offset=0",
    ]);
  });
});

describe("leitura por id e escrita", () => {
  it("dieta, atribuição e vídeo inexistentes rejeitam com ApiError 404", async () => {
    server.use(
      http.get(`${API_BASE}/diet-templates/:id`, notFound),
      http.get(`${API_BASE}/assignments/:id`, notFound),
      http.get(`${API_BASE}/videos/:id`, notFound),
    );

    for (const read of [
      getDietTemplate("x"),
      getAssignment("y"),
      getVideo("z"),
    ]) {
      await expect(read).rejects.toMatchObject({
        status: 404,
        code: "NOT_FOUND",
      });
    }
    expect(requested).toEqual([
      "GET /diet-templates/x",
      "GET /assignments/y",
      "GET /videos/z",
    ]);
  });

  it("desvincular demo chama DELETE no exercício", async () => {
    server.use(
      http.delete(
        `${API_BASE}/exercises/:id/demos/:videoId`,
        () => new HttpResponse(null, { status: 204 }),
      ),
    );

    await unlinkExerciseDemo("ex-1", "vid-1");

    expect(requested).toEqual(["DELETE /exercises/ex-1/demos/vid-1"]);
  });

  it("apiPut envia o corpo e valida a resposta pelo schema", async () => {
    server.use(
      http.put(`${API_BASE}/things/1`, async ({ request }) =>
        HttpResponse.json(await request.json()),
      ),
    );

    await expect(
      apiPut("/things/1", { name: "Supino" }, z.object({ name: z.string() })),
    ).resolves.toEqual({
      name: "Supino",
    });
    await expect(
      apiPut("/things/1", { name: 1 }, z.object({ name: z.string() })),
    ).rejects.toBeInstanceOf(Error);
  });
});
