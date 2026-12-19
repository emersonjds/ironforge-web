import { describe, expect, it } from "vitest";
import { formatPhone, isPhone } from "@/shared/lib/phone";

describe("formatPhone", () => {
  it("formata celular com 9 dígitos", () => {
    expect(formatPhone("5511987654321")).toBe("(11) 98765-4321");
  });

  it("formata fixo com 8 dígitos", () => {
    expect(formatPhone("551133334444")).toBe("(11) 3333-4444");
  });

  it("devolve o valor como veio quando não reconhece o formato", () => {
    expect(formatPhone("123")).toBe("123");
  });
});

describe("isPhone", () => {
  it.each(["(11) 98765-4321", "11 3333-4444", "+55 11 98765-4321"])(
    "aceita %s",
    (value) => {
      expect(isPhone(value)).toBe(true);
    },
  );

  it.each(["98765-4321", "+1 415 555 0100 99", "abc"])("recusa %s", (value) => {
    expect(isPhone(value)).toBe(false);
  });
});
