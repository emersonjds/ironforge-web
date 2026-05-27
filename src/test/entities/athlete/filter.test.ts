import { describe, expect, it } from "vitest";
import { filterAthletes } from "@/entities/athlete";
import { makeAthlete } from "@/test/msw/handlers";

const NOW = Date.parse("2026-05-26T12:00:00.000Z");
const days = (n: number) => n * 24 * 60 * 60 * 1000;

const ana = makeAthlete({ athleteId: "a", displayName: "Ana Personal", goal: "hypertrophy", hasActivePlan: true, lastSessionAt: new Date(NOW - days(1)).toISOString() });
const bruno = makeAthlete({ athleteId: "b", displayName: "Bruno Aluno", goal: "strength", hasActivePlan: false, lastSessionAt: null });
const carla = makeAthlete({ athleteId: "c", displayName: "Carla Inácio", goal: "cutting", hasActivePlan: true, lastSessionAt: new Date(NOW - days(10)).toISOString() });
const items = [ana, bruno, carla];

describe("filterAthletes", () => {
  it("busca por nome ignorando acento e caixa", () => {
    const r = filterAthletes(items, { search: "INACIO", quickFilter: { kind: "all" }, now: NOW });
    expect(r.map((a) => a.athleteId)).toEqual(["c"]);
  });

  it("quickFilter no_plan retorna só quem não tem plano ativo", () => {
    const r = filterAthletes(items, { search: "", quickFilter: { kind: "no_plan" }, now: NOW });
    expect(r.map((a) => a.athleteId)).toEqual(["b"]);
  });

  it("quickFilter inactive: sem sessão OU mais de 7 dias", () => {
    const r = filterAthletes(items, { search: "", quickFilter: { kind: "inactive" }, now: NOW });
    expect(r.map((a) => a.athleteId).sort()).toEqual(["b", "c"]);
  });

  it("quickFilter goal filtra por objetivo", () => {
    const r = filterAthletes(items, { search: "", quickFilter: { kind: "goal", goal: "strength" }, now: NOW });
    expect(r.map((a) => a.athleteId)).toEqual(["b"]);
  });

  it("combina busca e filtro", () => {
    const r = filterAthletes(items, { search: "a", quickFilter: { kind: "inactive" }, now: NOW });
    // "a" casa Ana/Carla/Bruno(?) → Bruno tem "u","o"... "a" em "Bruno Aluno" (Aluno) sim; inactive = b,c
    expect(r.map((a) => a.athleteId).sort()).toEqual(["b", "c"]);
  });
});
