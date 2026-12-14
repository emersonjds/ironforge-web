import type { z } from "zod";
import { getAccessToken } from "@/shared/lib/auth/session";

/**
 * Cliente HTTP do painel do personal, contra o backend real (contrato em
 * ironforge-api/docs/openapi.json). Em teste é exercido contra handlers MSW
 * (docs/frontend-architecture.md §Testes).
 *
 * Invariante: TODO dado que entra é validado com o schema Zod na borda.
 */
export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3333";

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

/** Registrado pelo AuthProvider: derruba a sessão e manda para o login. */
export function setUnauthorizedHandler(fn: UnauthorizedHandler | null): void {
  unauthorizedHandler = fn;
}

type RefreshFn = () => Promise<{ accessToken: string }>;
let refreshFn: RefreshFn | null = null;
let inFlightRefresh: Promise<{ accessToken: string }> | null = null;

export const REFRESH_TIMEOUT_MS = 10_000;

/** Registrado pelo AuthProvider para evitar um ciclo de import com a entidade. */
export function setRefreshHandler(fn: RefreshFn | null): void {
  refreshFn = fn;
}

/**
 * Rotas que não carregam access token. Um 401 vindo delas é a resposta em si —
 * senha errada, refresh vencido — e não um token a renovar. Deixá-las no
 * caminho de renovação faria /auth/refresh chamar a si mesmo e travar de vez,
 * e faria uma senha errada contar duas tentativas no bloqueio do servidor.
 * /auth/me fica de fora da lista de propósito: essa é autenticada.
 */
const ROUTES_WITHOUT_ACCESS_TOKEN = new Set([
  "/auth/login",
  "/auth/refresh",
  "/auth/logout",
  "/auth/forgot-password",
  "/auth/reset-password",
]);

/**
 * Uma renovação por vez enquanto houver requisições esperando: o backend
 * rotaciona o par e revoga a família inteira ao detectar reuso, então duas
 * renovações concorrentes derrubariam a sessão que a renovação existe para
 * preservar. Ondas sequenciais renovam de novo, e devem — a segunda já parte
 * do token que a primeira gravou.
 */
export function refreshOnce(): Promise<{ accessToken: string }> {
  if (inFlightRefresh) return inFlightRefresh;

  const run = refreshFn;
  if (!run) return Promise.reject(new ApiError(401, "No session to renew"));

  const signal = AbortSignal.timeout(REFRESH_TIMEOUT_MS);
  const runWithTimeout = () =>
    Promise.race([
      run(),
      new Promise<never>((_resolve, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason), {
          once: true,
        });
      }),
    ]);
  const locked =
    typeof navigator !== "undefined" && navigator.locks
      ? navigator.locks.request("ironforge-refresh", { signal }, runWithTimeout)
      : runWithTimeout();

  inFlightRefresh = locked.finally(() => {
    inFlightRefresh = null;
  });

  return inFlightRefresh;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    // código estável do backend (ex.: STORAGE_UNAVAILABLE) — ver shared/http/errors.ts
    // no ironforge-api. Undefined quando a resposta não seguiu o formato de erro.
    public readonly code?: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type RequestOpts = {
  token?: string;
  signal?: AbortSignal;
  headers?: Record<string, string>;
};

/**
 * Runs the request, and on 401 renews the session once and runs it again. Only
 * when the renewal itself fails does the session drop — an expired access token
 * is routine, not a reason to sign the coach out mid-task.
 */
async function fetchWithRenewal(
  path: string,
  run: (token?: string) => Promise<Response>,
  explicitToken: string | undefined,
): Promise<Response> {
  const first = await run(explicitToken);
  if (
    first.status !== 401 ||
    explicitToken ||
    ROUTES_WITHOUT_ACCESS_TOKEN.has(path)
  ) {
    return first;
  }

  let renewed: string;
  try {
    renewed = (await refreshOnce()).accessToken;
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 401)) throw error;
    unauthorizedHandler?.();
    return first;
  }

  const second = await run(renewed);
  if (second.status === 401) unauthorizedHandler?.();

  return second;
}

function authHeaders(token?: string): Record<string, string> {
  const resolved = token ?? getAccessToken();
  return resolved ? { Authorization: `Bearer ${resolved}` } : {};
}

async function toApiError(
  method: string,
  path: string,
  res: Response,
): Promise<ApiError> {
  let message = `${method} ${path} → HTTP ${res.status}`;
  let code: string | undefined;
  let details: Record<string, unknown> | undefined;

  try {
    const body: unknown = await res.json();
    if (body && typeof body === "object" && "error" in body) {
      const err = (
        body as {
          error?: {
            code?: string;
            message?: string;
            details?: Record<string, unknown>;
          };
        }
      ).error;
      if (err?.code) code = err.code;
      if (err?.message) message = err.message;
      if (err?.details) details = err.details;
    }
  } catch {
    // corpo não é JSON — mantém a mensagem genérica
  }

  return new ApiError(res.status, message, code, details);
}

export async function apiGet<T>(
  path: string,
  schema: z.ZodType<T>,
  opts: RequestOpts = {},
): Promise<T> {
  const res = await fetchWithRenewal(
    path,
    (token) =>
      fetch(`${API_BASE}${path}`, {
        headers: {
          Accept: "application/json",
          ...authHeaders(token ?? opts.token),
        },
        signal: opts.signal,
      }),
    opts.token,
  );
  if (!res.ok) {
    throw await toApiError("GET", path, res);
  }
  return schema.parse(await res.json());
}

async function writeJson<T>(
  method: "POST" | "PUT" | "PATCH",
  path: string,
  body: unknown,
  schema: z.ZodType<T>,
  opts: RequestOpts & { idempotencyKey?: string },
): Promise<T> {
  const res = await fetchWithRenewal(
    path,
    (token) =>
      fetch(`${API_BASE}${path}`, {
        method,
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          // idempotência para writes (ver ADR 0006)
          ...(opts.idempotencyKey
            ? { "Idempotency-Key": opts.idempotencyKey }
            : {}),
          ...opts.headers,
          ...authHeaders(token ?? opts.token),
        },
        body: JSON.stringify(body),
        signal: opts.signal,
      }),
    opts.token,
  );
  if (!res.ok) {
    throw await toApiError(method, path, res);
  }
  return schema.parse(await res.json());
}

export function apiPost<T>(
  path: string,
  body: unknown,
  schema: z.ZodType<T>,
  opts: RequestOpts & { idempotencyKey?: string } = {},
): Promise<T> {
  return writeJson("POST", path, body, schema, opts);
}

export function apiPut<T>(
  path: string,
  body: unknown,
  schema: z.ZodType<T>,
  opts: RequestOpts & { idempotencyKey?: string } = {},
): Promise<T> {
  return writeJson("PUT", path, body, schema, opts);
}

export function apiPatch<T>(
  path: string,
  body: unknown,
  schema: z.ZodType<T>,
  opts: RequestOpts & { idempotencyKey?: string } = {},
): Promise<T> {
  return writeJson("PATCH", path, body, schema, opts);
}

/** POST sem corpo de resposta (204), ex.: /auth/logout. */
export async function apiPostVoid(
  path: string,
  body: unknown,
  opts: RequestOpts = {},
): Promise<void> {
  const res = await fetchWithRenewal(
    path,
    (token) =>
      fetch(`${API_BASE}${path}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...opts.headers,
          ...authHeaders(token ?? opts.token),
        },
        body: JSON.stringify(body),
        signal: opts.signal,
      }),
    opts.token,
  );
  if (!res.ok) {
    throw await toApiError("POST", path, res);
  }
}

export async function apiDelete(
  path: string,
  opts: RequestOpts = {},
): Promise<void> {
  const res = await fetchWithRenewal(
    path,
    (token) =>
      fetch(`${API_BASE}${path}`, {
        method: "DELETE",
        headers: authHeaders(token ?? opts.token),
        signal: opts.signal,
      }),
    opts.token,
  );
  if (!res.ok) {
    throw await toApiError("DELETE", path, res);
  }
}

/**
 * POST to the panel's own /api/session/* handlers, which keep the refresh token
 * in an HttpOnly cookie the browser sends and JavaScript never reads.
 */
async function sessionFetch(path: string, body: unknown): Promise<Response> {
  const res = await fetch(
    new URL(`/api/session${path}`, window.location.origin),
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      credentials: "same-origin",
    },
  );
  if (!res.ok) {
    throw await toApiError("POST", `/api/session${path}`, res);
  }
  return res;
}

export async function sessionPost<T>(
  path: string,
  body: unknown,
  schema: z.ZodType<T>,
): Promise<T> {
  const res = await sessionFetch(path, body);
  return schema.parse(await res.json());
}

export async function sessionPostVoid(path: string): Promise<void> {
  await sessionFetch(path, {});
}
