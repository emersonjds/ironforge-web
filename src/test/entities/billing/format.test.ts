import { describe, expect, it } from "vitest";
import { formatBRL } from "@/entities/billing";

describe("formatBRL", () => {
  it("formata centavos como moeda BRL", () => {
    expect(formatBRL(12000)).toMatch(/120,00/);
    expect(formatBRL(8050)).toMatch(/80,50/);
    expect(formatBRL(0)).toMatch(/0,00/);
  });
});
