import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RowMenu } from "@/features/videos/ui/row-menu";
import { devVideos } from "@/shared/lib/msw/video-handlers";

const ownVideo = devVideos().find((video) => video.coachId !== null)!;
const catalogVideo = devVideos().find((video) => video.coachId === null)!;

function renderMenu(video = ownVideo) {
  const handlers = {
    onEdit: vi.fn(),
    onLink: vi.fn(),
    onDelete: vi.fn(),
    onPreview: vi.fn(),
  };
  render(<RowMenu video={video} {...handlers} />);
  return handlers;
}

const trigger = (video = ownVideo) =>
  screen.getByRole("button", { name: `Ações para ${video.title}` });

function rect(top: number, height: number, right: number): DOMRect {
  return {
    x: right - 40,
    y: top,
    top,
    height,
    bottom: top + height,
    left: right - 40,
    right,
    width: 40,
    toJSON: () => ({}),
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("RowMenu", () => {
  it("opens and closes from the trigger", () => {
    renderMenu();
    fireEvent.click(trigger());
    expect(screen.getByRole("menu")).toBeInTheDocument();
    expect(trigger()).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(trigger());
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("runs each action and closes", () => {
    const handlers = renderMenu();
    const actions: [string, keyof typeof handlers][] = [
      ["Assistir", "onPreview"],
      ["Vincular a exercício", "onLink"],
      ["Editar", "onEdit"],
      ["Excluir", "onDelete"],
    ];
    for (const [label, handler] of actions) {
      fireEvent.click(trigger());
      fireEvent.click(screen.getByRole("menuitem", { name: label }));
      expect(handlers[handler]).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    }
  });

  it("hides edit and delete for a catalog video", () => {
    renderMenu(catalogVideo);
    fireEvent.click(trigger(catalogVideo));
    expect(
      screen.getByRole("menuitem", { name: "Assistir" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("menuitem", { name: "Editar" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("menuitem", { name: "Excluir" }),
    ).not.toBeInTheDocument();
  });

  it("closes on Escape and returns focus to the trigger, ignoring other keys", () => {
    renderMenu();
    fireEvent.click(trigger());

    fireEvent.keyDown(screen.getByRole("menu"), { key: "ArrowDown" });
    expect(screen.getByRole("menu")).toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  it("closes on scroll, on resize and on a click outside, but not on a click inside", () => {
    renderMenu();

    fireEvent.click(trigger());
    fireEvent.scroll(window);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    fireEvent.click(trigger());
    fireEvent(window, new Event("resize"));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    fireEvent.click(trigger());
    fireEvent.mouseDown(screen.getByRole("menu"));
    fireEvent.mouseDown(trigger());
    expect(screen.getByRole("menu")).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("opens above the trigger when there is no room below", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      rect(window.innerHeight - 20, 200, 300),
    );
    renderMenu();
    fireEvent.click(trigger());

    const expectedTop = window.innerHeight - 20 - 200 - 4;
    expect(screen.getByRole("menu")).toHaveStyle({ top: `${expectedTop}px` });
  });
});
