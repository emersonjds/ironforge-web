import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { InlineError } from "@/shared/ui/inline-error";

describe("InlineError", () => {
  it("renders children inside an alert role", () => {
    render(
      <InlineError>Não foi possível salvar. Tente novamente.</InlineError>,
    );

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(
      "Não foi possível salvar. Tente novamente.",
    );
  });
});
