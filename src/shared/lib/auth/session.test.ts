import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearSession, getAccessToken, getSession, saveSession, type Session } from "./session";

const SESSION: Session = {
  accessToken: "access-token-1",
  refreshToken: "refresh-token-1",
  user: {
    id: "coach-1",
    email: "personal@ironforge.test",
    displayName: "João Personal",
    avatarUrl: null,
    coachId: "coach-1",
    athleteId: null,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
};

function localStorageDump(): string {
  return Object.keys(window.localStorage)
    .map((key) => window.localStorage.getItem(key))
    .join("\n");
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  clearSession();
  window.localStorage.clear();
});

describe("session storage", () => {
  it("getSession retorna a sessão salva", () => {
    saveSession(SESSION);
    expect(getSession()).toEqual(SESSION);
  });

  it("não persiste o refreshToken no localStorage", () => {
    saveSession(SESSION);
    expect(localStorageDump()).not.toContain(SESSION.refreshToken);
  });

  it("getAccessToken lê o accessToken da sessão salva", () => {
    saveSession(SESSION);
    expect(getAccessToken()).toBe(SESSION.accessToken);
  });

  it("clearSession derruba a sessão", () => {
    saveSession(SESSION);
    clearSession();
    expect(getSession()).toBeNull();
    expect(getAccessToken()).toBeUndefined();
  });

  it("sem sessão salva, getSession retorna null", () => {
    expect(getSession()).toBeNull();
  });

  it("localStorage corrompido é tratado como sem sessão", () => {
    saveSession(SESSION);
    const key = Object.keys(window.localStorage).find((k) => k.startsWith("ironforge:"));
    window.localStorage.setItem(key as string, "{not-json");
    expect(getSession()).toBeNull();
  });

  it("localStorage com formato inválido (fora do schema) é tratado como sem sessão", () => {
    saveSession(SESSION);
    const key = Object.keys(window.localStorage).find((k) => k.startsWith("ironforge:")) as string;
    window.localStorage.setItem(key, JSON.stringify({ accessToken: 42 }));
    expect(getSession()).toBeNull();
  });

  it("com accessToken/user no localStorage mas sem refreshToken em memória (reload), a sessão é considerada perdida", async () => {
    saveSession(SESSION);
    const key = Object.keys(window.localStorage).find((k) => k.startsWith("ironforge:")) as string;
    expect(window.localStorage.getItem(key)).not.toBeNull();

    // Simula um reload de página: o módulo recarrega do zero, então a
    // variável de módulo com o refreshToken volta a null — o localStorage
    // continua com accessToken/user, mas isso não basta para restaurar a sessão.
    vi.resetModules();
    const fresh = await import("./session");
    expect(fresh.getSession()).toBeNull();
    expect(fresh.getAccessToken()).toBeUndefined();
  });
});
