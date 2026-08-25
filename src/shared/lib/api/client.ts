import type { z } from "zod";

/**
 * Cliente HTTP mínimo do painel do personal. O contrato real será gerado do
 * OpenAPI do backend (ver docs/adr/0003-api-contract-openapi.md); enquanto o
 * backend é só no papel, este cliente é exercido contra handlers MSW nos
 * testes de integração (docs/frontend-architecture.md §Testes).
 *
 * Invariante: TODO dado que entra é validado com o schema Zod na borda.
 */
export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api";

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

type RequestOpts = { token?: string; signal?: AbortSignal };

function authHeaders(token?: string): Record<string, string> {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function toApiError(method: string, path: string, res: Response): Promise<ApiError> {
  let message = `${method} ${path} → HTTP ${res.status}`;
  let code: string | undefined;
  let details: Record<string, unknown> | undefined;

  try {
    const body: unknown = await res.json();
    if (body && typeof body === "object" && "error" in body) {
      const err = (body as { error?: { code?: string; message?: string; details?: Record<string, unknown> } }).error;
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
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { Accept: "application/json", ...authHeaders(opts.token) },
    signal: opts.signal,
  });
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
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      // idempotência para writes (ver ADR 0006)
      ...(opts.idempotencyKey ? { "Idempotency-Key": opts.idempotencyKey } : {}),
      ...authHeaders(opts.token),
    },
    body: JSON.stringify(body),
    signal: opts.signal,
  });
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

export async function apiDelete(path: string, opts: RequestOpts = {}): Promise<void> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "DELETE",
    headers: authHeaders(opts.token),
    signal: opts.signal,
  });
  if (!res.ok) {
    throw await toApiError("DELETE", path, res);
  }
}
