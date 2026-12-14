import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Button from "@/components/ui/button/Button";

describe("Button destructive variant", () => {
  it("renders an accessible button with the error fill and a 44px target", () => {
    const handleClick = vi.fn();
    render(
      <Button
        variant="destructive"
        size="sm"
        type="button"
        onClick={handleClick}
      >
        Excluir
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Excluir" });
    expect(button).toHaveClass("bg-error-600", "text-white", "min-h-11");
    expect(button).toHaveAttribute("type", "button");

    fireEvent.click(button);
    expect(handleClick).toHaveBeenCalledOnce();
  });

  it("stays announced as disabled and does not fire while pending", () => {
    const handleClick = vi.fn();
    render(
      <Button
        variant="destructive"
        type="button"
        onClick={handleClick}
        disabled
        aria-busy
      >
        Excluindo…
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Excluindo…" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");

    fireEvent.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });
});
