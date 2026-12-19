import { fireEvent, screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Exercise } from "@/entities/exercise";
import { ExercisePicker } from "@/entities/exercise";
import { API_BASE } from "@/shared/lib/api/client";
import { server } from "../msw/server";
import { renderWithToasts } from "../test-utils";

const catalog: Exercise[] = [
  { id: "b1", name: "Supino reto", baseExerciseId: null },
  {
    id: "v1",
    name: "Supino com halteres",
    baseExerciseId: "b1",
    variationType: "Pegada neutra",
    equipmentDetail: "Halter",
  },
  {
    id: "v2",
    name: "Supino inclinado",
    baseExerciseId: "b1",
    variationType: null,
    equipmentDetail: "Máquina articulada",
  },
  { id: "b2", name: "Agachamento livre", baseExerciseId: null },
  { id: "b3", name: "Remada curvada", baseExerciseId: null },
  ...Array.from({ length: 25 }, (_, index) => ({
    id: `x${index + 1}`,
    name: `Base extra ${index + 1}`,
    baseExerciseId: null,
  })),
  { id: "v3", name: "Remada unilateral", baseExerciseId: "b3" },
  { id: "v4", name: "Remada cavalinho", baseExerciseId: "b3" },
];

const withVariationFields = (exercise: Exercise) => ({
  ...exercise,
  variationCount: catalog.filter(
    (candidate) => candidate.baseExerciseId === exercise.id,
  ).length,
  baseName:
    catalog.find((candidate) => candidate.id === exercise.baseExerciseId)
      ?.name ?? null,
});

let variationRequests: string[] = [];

beforeEach(() => {
  variationRequests = [];
  server.use(
    http.get(`${API_BASE}/exercises`, ({ request }) => {
      const url = new URL(request.url);
      const search = url.searchParams.get("search")?.toLowerCase();
      const baseExerciseId = url.searchParams.get("baseExerciseId");
      const limit = Number(url.searchParams.get("limit") ?? "50");
      const offset = Number(url.searchParams.get("offset") ?? "0");
      if (baseExerciseId) variationRequests.push(baseExerciseId);
      const matches = catalog.filter(
        (exercise) =>
          (!search || exercise.name.toLowerCase().includes(search)) &&
          (!baseExerciseId || exercise.baseExerciseId === baseExerciseId),
      );
      return HttpResponse.json({
        items: matches.slice(offset, offset + limit).map(withVariationFields),
        total: matches.length,
        limit,
        offset,
      });
    }),
  );
});

function openPicker(
  props: { onChange?: (id: string) => void; excludeId?: string } = {},
) {
  renderWithToasts(
    <ExercisePicker
      triggerId="picker"
      value=""
      onChange={props.onChange ?? (() => {})}
      excludeId={props.excludeId}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Selecione" }));
}

describe("ExercisePicker variations", () => {
  it("lists only bases with an empty query and a variations toggle under bases that have them", async () => {
    openPicker();
    expect(
      await screen.findByRole("option", { name: "Supino reto" }),
    ).toBeInTheDocument();
    const toggle = screen.getByRole("button", {
      name: "Ver variações de Supino reto",
    });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("option", { name: /Supino com halteres/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: "Ver variações de Agachamento livre",
      }),
    ).not.toBeInTheDocument();
  });

  it("opening the group loads the base's variations with their label", async () => {
    openPicker();
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Ver variações de Supino reto",
      }),
    );
    expect(
      await screen.findByRole("option", {
        name: "Supino com halteres · Pegada neutra · Halter",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", {
        name: "Supino inclinado · Máquina articulada",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Ver variações de Supino reto" }),
    ).toHaveAttribute("aria-expanded", "true");
    expect(variationRequests).toEqual(["b1"]);
  });

  it("selecting a variation works like selecting a base", async () => {
    const onChange = vi.fn();
    openPicker({ onChange });
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Ver variações de Supino reto",
      }),
    );
    fireEvent.click(
      await screen.findByRole("option", { name: /Supino com halteres/ }),
    );
    expect(onChange).toHaveBeenCalledWith("v1");
  });

  it("a query shows flat results naming the base of each variation", async () => {
    openPicker();
    fireEvent.change(screen.getByLabelText("Buscar exercício"), {
      target: { value: "supino" },
    });
    const variation = await screen.findByRole("option", {
      name: /Supino com halteres · Pegada neutra · Halter/,
    });
    expect(
      within(variation).getByText("Variação de Supino reto"),
    ).toBeInTheDocument();
    expect(variationRequests).toEqual([]);
  });

  it("load more still appends pages and groups keep working", async () => {
    openPicker();
    await screen.findByRole("option", { name: "Supino reto" });
    expect(
      screen.queryByRole("option", { name: "Base extra 25" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Carregar mais" }));
    expect(
      await screen.findByRole("option", { name: "Base extra 25" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "Supino reto" }),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Ver variações de Supino reto" }),
    );
    expect(
      await screen.findByRole("option", { name: /Supino inclinado/ }),
    ).toBeInTheDocument();
  });

  it("excludeId is excluded inside groups too", async () => {
    openPicker({ excludeId: "v1" });
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Ver variações de Supino reto",
      }),
    );
    expect(
      await screen.findByRole("option", { name: /Supino inclinado/ }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: /Supino com halteres/ }),
    ).not.toBeInTheDocument();
  });

  it("shows an error when variations fail to load", async () => {
    openPicker();
    const toggle = await screen.findByRole("button", {
      name: "Ver variações de Supino reto",
    });
    server.use(
      http.get(`${API_BASE}/exercises`, () =>
        HttpResponse.json({}, { status: 500 }),
      ),
    );
    fireEvent.click(toggle);
    expect(
      await screen.findByText("Não foi possível carregar as variações."),
    ).toHaveAttribute("role", "alert");
  });

  it("shows the toggle from variationCount and fetches variations not in the page", async () => {
    openPicker();
    await screen.findByRole("option", { name: "Remada curvada" });
    expect(
      screen.queryByRole("option", { name: "Remada unilateral" }),
    ).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Ver variações de Remada curvada" }),
    );
    expect(
      await screen.findByRole("option", { name: "Remada unilateral" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "Remada cavalinho" }),
    ).toBeInTheDocument();
    expect(variationRequests).toEqual(["b3"]);
  });

  it("a base with variationCount 0 has no toggle", async () => {
    openPicker();
    await screen.findByRole("option", { name: "Agachamento livre" });
    expect(
      screen.queryByRole("button", {
        name: "Ver variações de Agachamento livre",
      }),
    ).not.toBeInTheDocument();
  });

  it("a variation hit names its base from baseName even with the base absent", async () => {
    openPicker();
    fireEvent.change(screen.getByLabelText("Buscar exercício"), {
      target: { value: "unilateral" },
    });
    const variation = await screen.findByRole("option", {
      name: /Remada unilateral/,
    });
    expect(
      within(variation).getByText("Variação de Remada curvada"),
    ).toBeInTheDocument();
  });
});
