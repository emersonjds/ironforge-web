import { describe, expect, it } from "vitest";
import { filterAthletes } from "@/entities/athlete";
import { makeAthlete } from "@/test/msw/handlers";

const ana = makeAthlete({ id: "a", displayName: "Ana Personal", goal: "hypertrophy", status: "active" });
const bruno = makeAthlete({ id: "b", displayName: "Bruno Aluno", goal: "strength", status: "pending" });
const carla = makeAthlete({ id: "c", displayName: "Carla Inácio", goal: "cutting", status: "suspended" });
const items = [ana, bruno, carla];

describe("filterAthletes", () => {
  it("busca por nome ignorando acento e caixa", () => {
    const r = filterAthletes(items, { search: "INACIO", quickFilter: { kind: "all" } });
    expect(r.map((a) => a.id)).toEqual(["c"]);
  });

  it("quickFilter status filtra por status", () => {
    const r = filterAthletes(items, { search: "", quickFilter: { kind: "status", status: "pending" } });
    expect(r.map((a) => a.id)).toEqual(["b"]);
  });

  it("quickFilter goal filtra por objetivo", () => {
    const r = filterAthletes(items, { search: "", quickFilter: { kind: "goal", goal: "strength" } });
    expect(r.map((a) => a.id)).toEqual(["b"]);
  });

  it("combina busca e filtro de status", () => {
    const r = filterAthletes(items, { search: "a", quickFilter: { kind: "status", status: "suspended" } });
    expect(r.map((a) => a.id)).toEqual(["c"]);
  });

  it("kind 'all' retorna todos", () => {
    const r = filterAthletes(items, { search: "", quickFilter: { kind: "all" } });
    expect(r).toHaveLength(3);
  });
});
