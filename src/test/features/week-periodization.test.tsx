import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { WeekConfig } from "@/entities/plan";
import {
  AssignModal,
  BulkAssignModal,
  CurrentPlanCard,
  WeekConfigsEditor,
} from "@/features/plans";
import { API_BASE } from "@/shared/lib/api/client";
import { resetAthletes } from "@/shared/lib/msw/handlers";
import {
  resetAssignments,
  resetPlanTemplates,
} from "@/shared/lib/msw/plan-handlers";
import { server } from "../msw/server";
import { renderWithProviders, renderWithToasts } from "../test-utils";

afterEach(() => {
  resetAthletes();
  resetPlanTemplates();
  resetAssignments();
  vi.useRealTimers();
});

function captureBodies(method: "post" | "patch", path: string): unknown[] {
  const bodies: unknown[] = [];
  server.use(
    http[method](`${API_BASE}${path}`, async ({ request }) => {
      bodies.push(await request.clone().json());
    }),
  );
  return bodies;
}

const deloadWeekTwo: WeekConfig = {
  weekNumber: 2,
  volumeMultiplier: 0.8,
  rir: null,
  intensityNote: null,
};

describe("WeekConfigsEditor", () => {
  it("renders one block per week", () => {
    renderWithProviders(
      <WeekConfigsEditor weeks={3} value={[]} onChange={() => {}} />,
    );
    expect(
      screen.getByText("Periodização semanal (opcional)"),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/^Semana \d+$/)).toHaveLength(3);
    expect(screen.getByLabelText("Volume da semana 3")).toBeInTheDocument();
    expect(screen.getByLabelText("RIR alvo da semana 3")).toBeInTheDocument();
    expect(screen.getByLabelText("Nota da semana 3")).toBeInTheDocument();
  });

  it("emits only the weeks that differ from the default", () => {
    const onChange = vi.fn();
    renderWithProviders(
      <WeekConfigsEditor weeks={3} value={[]} onChange={onChange} />,
    );
    fireEvent.change(screen.getByLabelText("Volume da semana 2"), {
      target: { value: "0.8" },
    });
    expect(onChange).toHaveBeenLastCalledWith([deloadWeekTwo]);
  });

  it("marks changed weeks and drops a week reset to default", () => {
    const onChange = vi.fn();
    renderWithProviders(
      <WeekConfigsEditor
        weeks={3}
        value={[deloadWeekTwo]}
        onChange={onChange}
      />,
    );
    expect(screen.getAllByText("ajustada")).toHaveLength(1);
    fireEvent.change(screen.getByLabelText("Volume da semana 2"), {
      target: { value: "1" },
    });
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("keeps rir and note edits", () => {
    const onChange = vi.fn();
    renderWithProviders(
      <WeekConfigsEditor weeks={2} value={[]} onChange={onChange} />,
    );
    fireEvent.change(screen.getByLabelText("RIR alvo da semana 1"), {
      target: { value: "2" },
    });
    expect(onChange).toHaveBeenLastCalledWith([
      { weekNumber: 1, volumeMultiplier: 1, rir: 2, intensityNote: null },
    ]);
    fireEvent.change(screen.getByLabelText("Nota da semana 1"), {
      target: { value: "deload" },
    });
    expect(onChange).toHaveBeenLastCalledWith([
      {
        weekNumber: 1,
        volumeMultiplier: 1,
        rir: null,
        intensityNote: "deload",
      },
    ]);
  });
});

async function submitAssign(changeWeek: boolean) {
  const bodies = captureBodies("post", "/plan-templates/:id/assign");
  renderWithProviders(
    <AssignModal
      templateId="t1"
      templateName="Hipertrofia"
      weeks={3}
      onClose={() => {}}
    />,
  );
  await screen.findByRole("option", { name: "Ana Personal" });
  fireEvent.change(screen.getByLabelText(/^Aluno$/), {
    target: { value: "ath_1" },
  });
  if (changeWeek) {
    fireEvent.change(screen.getByLabelText("Volume da semana 2"), {
      target: { value: "0.8" },
    });
  }
  fireEvent.click(screen.getByRole("button", { name: /^atribuir$/i }));
  await waitFor(() => expect(bodies).toHaveLength(1));
  return bodies[0];
}

describe("AssignModal periodization", () => {
  it("omits weekConfigs when nothing changed", async () => {
    expect(await submitAssign(false)).not.toHaveProperty("weekConfigs");
  });

  it("sends the changed weeks", async () => {
    expect(await submitAssign(true)).toMatchObject({
      weekConfigs: [deloadWeekTwo],
    });
  });
});

async function submitBulk(changeWeek: boolean) {
  const bodies = captureBodies("post", "/plan-templates/:id/bulk-assign");
  renderWithProviders(
    <BulkAssignModal
      templateId="t1"
      templateName="Hipertrofia"
      weeks={3}
      onClose={() => {}}
    />,
  );
  await screen.findByText("Ana Personal");
  fireEvent.click(screen.getByRole("button", { name: /selecionar todos/i }));
  fireEvent.click(screen.getByRole("button", { name: /próximo/i }));
  await screen.findByRole("button", { name: /confirmar/i });
  if (changeWeek) {
    fireEvent.change(screen.getByLabelText("Volume da semana 2"), {
      target: { value: "0.8" },
    });
  }
  fireEvent.click(screen.getByRole("button", { name: /confirmar/i }));
  await waitFor(() => expect(bodies).toHaveLength(1));
  return bodies[0];
}

describe("BulkAssignModal periodization", () => {
  it("omits weekConfigs when nothing changed", async () => {
    expect(await submitBulk(false)).not.toHaveProperty("weekConfigs");
  });

  it("sends the changed weeks", async () => {
    expect(await submitBulk(true)).toMatchObject({
      weekConfigs: [deloadWeekTwo],
    });
  });
});

describe("CurrentPlanCard periodization", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 5, 10, 12));
  });

  it("shows the current week and saves the periodization with PATCH", async () => {
    const bodies = captureBodies("patch", "/assignments/:id");
    renderWithToasts(<CurrentPlanCard athleteId="ath_1" athleteName="Ana" />);

    expect(await screen.findByText("Semana 2 de 8")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Editar periodização" }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Editar periodização",
    });
    fireEvent.change(within(dialog).getByLabelText("Volume da semana 2"), {
      target: { value: "0.8" },
    });
    fireEvent.change(within(dialog).getByLabelText("RIR alvo da semana 2"), {
      target: { value: "2" },
    });
    fireEvent.change(within(dialog).getByLabelText("Nota da semana 2"), {
      target: { value: "deload" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Salvar" }));

    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Editar periodização" }),
      ).not.toBeInTheDocument(),
    );
    expect(bodies[0]).toEqual({
      weekConfigs: [
        {
          weekNumber: 2,
          volumeMultiplier: 0.8,
          rir: 2,
          intensityNote: "deload",
        },
      ],
    });
    expect(screen.getByText("Periodização salva.")).toBeInTheDocument();
    expect(
      await screen.findByText("Semana 2 de 8 · Volume 80% · RIR 2 · deload"),
    ).toBeInTheDocument();
  });

  it("shows a fixed error when saving fails", async () => {
    server.use(
      http.patch(`${API_BASE}/assignments/:id`, () =>
        HttpResponse.json(
          { error: { code: "BOOM", message: "server text", details: {} } },
          { status: 500 },
        ),
      ),
    );
    renderWithToasts(<CurrentPlanCard athleteId="ath_1" athleteName="Ana" />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Editar periodização" }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Editar periodização",
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Salvar" }));

    expect(
      await within(dialog).findByText(
        "Não foi possível salvar a periodização.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("server text")).not.toBeInTheDocument();
  });
});
