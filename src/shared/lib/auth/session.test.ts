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

  it("apos um reload a sessao sobrevive pelo accessToken, sem refreshToken", async () => {
    saveSession(SESSION);
    const key = Object.keys(window.localStorage).find((k) => k.startsWith("ironforge:")) as string;
    expect(window.localStorage.getItem(key)).not.toBeNull();

    // Simula um reload: o módulo recarrega do zero e a variável de módulo com o
    // refreshToken volta a null. O personal segue logado até o accessToken
    // expirar, e só então precisa entrar de novo.
    vi.resetModules();
    const fresh = await import("./session");
    expect(fresh.getAccessToken()).toBe(SESSION.accessToken);
    expect(fresh.getSession()?.refreshToken).toBeNull();
  });
});
