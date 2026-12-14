import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PERFORMER_LABEL, PERFORMER_LETTER } from "@/entities/video";
import { PerformerChip } from "@/features/videos/ui/performer-chip";
import { PerformerField } from "@/features/videos/ui/performer-field";

describe("performer labels", () => {
  it("names each performer option explicitly", () => {
    expect(PERFORMER_LABEL).toEqual({
      male: "Masculino",
      female: "Feminino",
      all: "Ambos",
    });
    expect(PERFORMER_LETTER).toEqual({ male: "M", female: "F", all: "M+F" });
  });

  it("renders the explicit label on the chip", () => {
    render(<PerformerChip value="female" />);

    expect(screen.getByText("Feminino")).toBeInTheDocument();
    expect(screen.queryByText(/Silhueta/)).not.toBeInTheDocument();
  });

  it("offers the three options as radios in the form field", () => {
    render(<PerformerField value="all" onChange={vi.fn()} name="performer" />);

    expect(screen.getByRole("radio", { name: /Masculino/ })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: /Feminino/ })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: /Ambos/ })).toBeChecked();
  });
});
