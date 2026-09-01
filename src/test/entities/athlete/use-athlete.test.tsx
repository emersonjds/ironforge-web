import { afterEach, describe, expect, it } from "vitest";
import { waitFor } from "@testing-library/react";
import { renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useAthlete } from "@/entities/athlete";
import { resetAthletes } from "@/shared/lib/msw/handlers";
import { ApiError } from "@/shared/lib/api/client";

afterEach(() => resetAthletes());

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("useAthlete", () => {
  it("busca o aluno pelo id", async () => {
    const { result } = renderHook(() => useAthlete("ath_1"), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.displayName).toBe("Ana Personal");
  });

  it("propaga 404 como ApiError quando o aluno não existe", async () => {
    const { result } = renderHook(() => useAthlete("nao-existe"), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBeInstanceOf(ApiError);
    expect((result.current.error as ApiError).status).toBe(404);
  });

  it("não busca quando o id é vazio", () => {
    const { result } = renderHook(() => useAthlete(""), { wrapper });
    expect(result.current.fetchStatus).toBe("idle");
  });
});
