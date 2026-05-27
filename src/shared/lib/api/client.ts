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
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type RequestOpts = { token?: string; signal?: AbortSignal };

function authHeaders(token?: string): Record<string, string> {
  return token ? { Authorization: `Bearer ${token}` } : {};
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
    throw new ApiError(res.status, `GET ${path} → HTTP ${res.status}`);
  }
  return schema.parse(await res.json());
}

async function writeJson<T>(
  method: "POST" | "PUT",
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
    throw new ApiError(res.status, `${method} ${path} → HTTP ${res.status}`);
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
