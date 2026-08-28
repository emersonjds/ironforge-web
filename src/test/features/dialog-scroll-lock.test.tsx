import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { renderWithProviders } from "../test-utils";
import { PlansScreen } from "@/features/plans";
import { StudentsScreen } from "@/features/students";
import { resetAthletes } from "@/shared/lib/msw/handlers";
import { resetPlanTemplates, resetAssignments } from "@/shared/lib/msw/plan-handlers";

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

    fireEvent.click(within(article).getByRole("button", { name: /atribuir a um aluno/i }));
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() => expect(document.body.style.overflow).toBe(""));
  });

  it("BulkAssignModal trava o body enquanto aberto e devolve a rolagem ao fechar", async () => {
    renderWithProviders(<PlansScreen />);
    const article = await openPlanCard(/full body 3x/i);

    fireEvent.click(within(article).getByRole("button", { name: /enviar p\/ turma/i }));
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() => expect(document.body.style.overflow).toBe(""));
  });

  it("StudentDrawer trava o body enquanto aberto e devolve a rolagem ao fechar", async () => {
    renderWithProviders(<StudentsScreen />);

    fireEvent.click(await screen.findByRole("button", { name: "Ana Personal" }));
    await waitFor(() => expect(document.body.style.overflow).toBe("hidden"));

    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /fechar/i }));

    await waitFor(() => expect(document.body.style.overflow).toBe(""));
  });
});
