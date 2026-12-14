import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearLegacySession,
  clearSession,
  getAccessToken,
  getSession,
  type Session,
  saveSession,
} from "./session";

const SESSION: Session = {
  accessToken: "access-token-1",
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

beforeEach(() => {
  clearSession();
  window.localStorage.clear();
});

afterEach(() => {
  clearSession();
  window.localStorage.clear();
});

describe("session in memory", () => {
  it("getSession retorna a sessão salva", () => {
    saveSession(SESSION);
    expect(getSession()).toEqual(SESSION);
  });

  it("não grava nada no localStorage", () => {
    saveSession(SESSION);
    expect(window.localStorage.length).toBe(0);
  });

  it("descarta um refreshToken que venha junto", () => {
    const sessionFromApi = { ...SESSION, refreshToken: "refresh-token-1" };
    saveSession(sessionFromApi);
    expect(getSession()).toEqual(SESSION);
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

  it("um reload perde a sessão em memória", async () => {
    saveSession(SESSION);
    vi.resetModules();
    const fresh = await import("./session");
    expect(fresh.getSession()).toBeNull();
  });

  it("clearLegacySession remove a chave antiga do localStorage", () => {
    window.localStorage.setItem("ironforge:session", JSON.stringify(SESSION));
    window.localStorage.setItem("theme", "dark");
    clearLegacySession();
    expect(window.localStorage.getItem("ironforge:session")).toBeNull();
    expect(window.localStorage.getItem("theme")).toBe("dark");
  });
});
