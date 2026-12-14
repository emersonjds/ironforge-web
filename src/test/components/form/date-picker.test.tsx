import { render, screen } from "@testing-library/react";
import type { Instance } from "flatpickr/dist/types/instance";
import { describe, expect, it, vi } from "vitest";
import DatePicker from "@/components/form/date-picker";

function pickerOf(input: HTMLElement & { _flatpickr?: Instance }) {
  const instance = input._flatpickr;
  if (!instance) throw new Error("flatpickr not attached");
  return instance;
}

describe("DatePicker", () => {
  it("shows the initial date, the label and the error", () => {
    render(
      <DatePicker
        id="start"
        label="Início"
        value="2026-05-10"
        onChange={vi.fn()}
        error="Data inválida"
      />,
    );

    const input = screen.getByLabelText("Início");
    expect(input).toHaveValue("10/05/2026");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute("aria-describedby", "start-error");
    expect(screen.getByRole("alert")).toHaveTextContent("Data inválida");
  });

  it("follows value changes from the parent, including clearing", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <DatePicker id="start" label="Início" value="" onChange={onChange} />,
    );
    const input = screen.getByLabelText("Início");
    expect(input).toHaveValue("");
    expect(input).not.toHaveAttribute("aria-invalid");

    rerender(
      <DatePicker
        id="start"
        label="Início"
        value="2026-06-01"
        onChange={onChange}
        minDate="2026-01-01"
      />,
    );
    expect(input).toHaveValue("01/06/2026");
    expect(pickerOf(input).config.minDate).toEqual(new Date(2026, 0, 1));

    rerender(
      <DatePicker
        id="start"
        label="Início"
        value="2026-06-01"
        onChange={onChange}
        minDate="2026-01-01"
      />,
    );
    expect(input).toHaveValue("01/06/2026");

    rerender(
      <DatePicker id="start" label="Início" value="" onChange={onChange} />,
    );
    expect(input).toHaveValue("");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("reports the picked date as ISO and an empty string when cleared", () => {
    const onChange = vi.fn();
    render(
      <DatePicker
        id="start"
        placeholder="dd/mm/aaaa"
        value=""
        onChange={onChange}
      />,
    );
    const picker = pickerOf(screen.getByPlaceholderText("dd/mm/aaaa"));

    picker.setDate(new Date(2026, 2, 7), true);
    expect(onChange).toHaveBeenLastCalledWith("2026-03-07");

    picker.clear(true);
    expect(onChange).toHaveBeenLastCalledWith("");
  });
});
