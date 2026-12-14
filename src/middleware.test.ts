import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { middleware } from "./middleware";

function request(path = "/videos") {
  return new NextRequest(new URL(path, "http://localhost:3000"));
}

describe("middleware — security headers", () => {
  it("define o Content-Security-Policy sem unsafe-inline/unsafe-eval em script-src", () => {
    const res = middleware(request());
    const csp = res.headers.get("Content-Security-Policy");

    expect(csp).toContain("default-src 'self'");
    expect(csp).toMatch(/script-src 'self' 'nonce-[^']+'/);
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).not.toMatch(/script-src[^;]*unsafe-inline/);
  });

  it("permite frame-src apenas para o youtube", () => {
    const csp = middleware(request()).headers.get("Content-Security-Policy");
    expect(csp).toContain(
      "frame-src https://www.youtube.com https://www.youtube-nocookie.com",
    );
  });

  it("resolve connect-src a partir da origem da API configurada", () => {
    const csp = middleware(request()).headers.get("Content-Security-Policy");
    expect(csp).toContain("connect-src 'self' http://localhost:3333");
  });

  it("bloqueia embedding via frame-ancestors e X-Frame-Options", () => {
    const res = middleware(request());
    expect(res.headers.get("Content-Security-Policy")).toContain(
      "frame-ancestors 'none'",
    );
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");
  });

  it("define os demais headers de segurança", () => {
    const res = middleware(request());
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("Referrer-Policy")).toBe(
      "strict-origin-when-cross-origin",
    );
    expect(res.headers.get("Permissions-Policy")).toBe(
      "camera=(), microphone=(), geolocation=()",
    );
  });

  it("gera um nonce diferente a cada request", () => {
    const cspA = middleware(request()).headers.get("Content-Security-Policy");
    const cspB = middleware(request()).headers.get("Content-Security-Policy");
    const nonceOf = (csp: string | null) => csp?.match(/nonce-([^']+)/)?.[1];

    expect(nonceOf(cspA)).toBeTruthy();
    expect(nonceOf(cspA)).not.toBe(nonceOf(cspB));
  });
});
