import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Athlete } from "@/entities/athlete";
import type { Video } from "@/entities/video";
import { StudentsTable } from "@/features/students/ui/students-table";
import { RowMenu } from "@/features/videos/ui/row-menu";
import { VideosTable } from "@/features/videos/ui/videos-table";

const MENU_WIDTH = 208;
const VIEWPORT_MARGIN = 8;

const video: Video = {
  id: "v1",
  coachId: "c1",
  source: "youtube",
  title: "Agachamento livre",
  status: "ready",
  errorReason: null,
  youtubeVideoId: "abc",
  durationSeconds: 95,
  thumbnailUrl: null,
  performerGender: "all",
  verifiedAt: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const athlete: Athlete = {
  id: "a1",
  email: "ana@example.com",
  displayName: "Ana Personal",
  avatarUrl: null,
  status: "active",
  goal: "hypertrophy",
  experienceLevel: "intermediate",
  unitSystem: "kg",
  bodyweightKg: 62,
  restrictions: [],
  startedAt: "2026-01-01T00:00:00.000Z",
  terminatedAt: null,
  phone: null,
};

function openMenuWithTriggerRight(triggerRight: number) {
  const spy = vi
    .spyOn(HTMLButtonElement.prototype, "getBoundingClientRect")
    .mockReturnValue({
      ...new DOMRect(),
      right: triggerRight,
      bottom: 100,
      top: 60,
    } as DOMRect);

  render(
    <RowMenu
      video={video}
      onEdit={vi.fn()}
      onLink={vi.fn()}
      onDelete={vi.fn()}
      onPreview={vi.fn()}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: /ações para/i }));
  spy.mockRestore();
  return screen.getByRole("menu");
}

describe("RowMenu — posição dentro da viewport", () => {
  afterEach(() => {
    window.innerWidth = 1024;
  });

  it("não deixa o menu sair pela borda esquerda", () => {
    window.innerWidth = 360;
    expect(openMenuWithTriggerRight(50)).toHaveStyle({
      left: `${VIEWPORT_MARGIN}px`,
    });
  });

  it("não deixa o menu sair pela borda direita", () => {
    window.innerWidth = 360;
    expect(openMenuWithTriggerRight(2000)).toHaveStyle({
      left: `${360 - MENU_WIDTH - VIEWPORT_MARGIN}px`,
    });
  });

  it("alinha o menu à direita do gatilho quando há espaço", () => {
    window.innerWidth = 1024;
    expect(openMenuWithTriggerRight(600)).toHaveStyle({
      left: `${600 - MENU_WIDTH}px`,
    });
  });
});

describe("Tabelas com colunas secundárias ocultas no mobile", () => {
  it("StudentsTable resume objetivo e peso na linha do aluno", () => {
    render(<StudentsTable items={[athlete]} onRemove={vi.fn()} />);

    expect(screen.getByText("Hipertrofia · 62 kg")).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Objetivo" })).toHaveClass(
      "hidden",
    );
    expect(screen.getByRole("columnheader", { name: "Aluno" })).not.toHaveClass(
      "hidden",
    );
  });

  it("VideosTable resume origem e duração na linha do vídeo", () => {
    render(
      <VideosTable
        items={[video]}
        selectedIds={new Set()}
        onToggleSelect={vi.fn()}
        onToggleSelectAll={vi.fn()}
        onEdit={vi.fn()}
        onLink={vi.fn()}
        onDelete={vi.fn()}
        onPreview={vi.fn()}
      />,
    );

    expect(screen.getAllByText("YouTube · 1:35").length).toBeGreaterThan(0);
    expect(screen.getByRole("columnheader", { name: "Miniatura" })).toHaveClass(
      "hidden",
    );
    expect(
      screen.getByRole("columnheader", { name: "Título" }),
    ).not.toHaveClass("hidden");
  });
});
