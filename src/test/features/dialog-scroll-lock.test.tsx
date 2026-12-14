import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PlansScreen } from "@/features/plans";
import { resetAthletes } from "@/shared/lib/msw/handlers";
import {
  resetAssignments,
  resetPlanTemplates,
} from "@/shared/lib/msw/plan-handlers";
import { renderWithProviders } from "../test-utils";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => ({ get: () => null }),
}));

afterEach(() => {
  resetAthletes();
  resetPlanTemplates();
  resetAssignments();
  document.body.style.overflow = "";
});

async function openPlanCard(name: RegExp) {
  const heading = await screen.findByText(name);
  const article = heading.closest("article");
  if (!article) throw new Error("card do template não encontrado");
  return article;
}

describe("trava de rolagem dos diálogos", () => {
  it("AssignModal trava o body enquanto aberto e devolve a rolagem ao fechar", async () => {
    renderWithProviders(<PlansScreen />);
    const article = await openPlanCard(/full body 3x/i);

    fireEvent.click(
      within(article).getByRole("button", { name: /atribuir a um aluno/i }),
    );
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() => expect(document.body.style.overflow).toBe(""));
  });

  it("BulkAssignModal trava o body enquanto aberto e devolve a rolagem ao fechar", async () => {
    renderWithProviders(<PlansScreen />);
    const article = await openPlanCard(/full body 3x/i);

    fireEvent.click(
      within(article).getByRole("button", { name: /enviar p\/ turma/i }),
    );
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() => expect(document.body.style.overflow).toBe(""));
  });
});
