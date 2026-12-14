import { HttpResponse, http } from "msw";
import { API_BASE } from "@/shared/lib/api/client";
import type { ApiSession } from "@/shared/lib/auth/session";

// Sessão de teste/dev — espelha o coach seedado no backend real
// (personal@ironforge.test, ver ironforge-api). Reusada por dev (browser worker)
// e testes (node server + src/test/setup.ts, que a injeta no localStorage).
export const TEST_SESSION: ApiSession = {
  accessToken: "test-access-token",
  refreshToken: "test-refresh-token",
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

let mockSignedIn = true;

export const resetMockSession = () => {
  mockSignedIn = true;
};

function errorBody(code: string, message: string) {
  return { error: { code, message, details: {} } };
}

export const authHandlers = [
  http.post(`${API_BASE}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };
    if (
      body.email !== TEST_SESSION.user.email ||
      body.password !== "demo-ironforge-2026"
    ) {
      return HttpResponse.json(
        errorBody("INVALID_CREDENTIALS", "E-mail ou senha inválidos"),
        {
          status: 401,
        },
      );
    }
    return HttpResponse.json(TEST_SESSION, { status: 200 });
  }),

  http.get(`${API_BASE}/auth/me`, ({ request }) => {
    if (
      request.headers.get("Authorization") !==
      `Bearer ${TEST_SESSION.accessToken}`
    ) {
      return HttpResponse.json(errorBody("UNAUTHORIZED", "Não autenticado"), {
        status: 401,
      });
    }
    return HttpResponse.json(TEST_SESSION.user);
  }),

  http.post(
    `${API_BASE}/auth/logout`,
    () => new HttpResponse(null, { status: 204 }),
  ),

  http.post("*/api/session/login", async ({ request }) => {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };
    if (
      body.email !== TEST_SESSION.user.email ||
      body.password !== "demo-ironforge-2026"
    ) {
      return HttpResponse.json(
        errorBody("INVALID_CREDENTIALS", "E-mail ou senha inválidos"),
        {
          status: 401,
        },
      );
    }
    mockSignedIn = true;
    return HttpResponse.json({
      accessToken: TEST_SESSION.accessToken,
      user: TEST_SESSION.user,
    });
  }),

  http.post("*/api/session/refresh", () =>
    mockSignedIn
      ? HttpResponse.json({
          accessToken: TEST_SESSION.accessToken,
          user: TEST_SESSION.user,
        })
      : HttpResponse.json(errorBody("UNAUTHORIZED", "Não autenticado"), {
          status: 401,
        }),
  ),

  http.post("*/api/session/logout", () => {
    mockSignedIn = false;
    return new HttpResponse(null, { status: 204 });
  }),
];
