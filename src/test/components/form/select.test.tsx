import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Select from "@/components/form/Select";

const OPTIONS = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
];

describe("Select", () => {
  it("uncontrolled: mantém a própria seleção quando não recebe value", () => {
    const onChange = vi.fn();
    render(
      <Select options={OPTIONS} defaultValue="a" onChange={onChange} id="s" />,
    );

    const select = screen.getByRole("combobox") as HTMLSelectElement;
    expect(select).toHaveValue("a");

    fireEvent.change(select, { target: { value: "b" } });
    expect(select).toHaveValue("b");
    expect(onChange).toHaveBeenCalledWith("b");
  });

  it("controlado: reflete o value do pai e não muda sozinho", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <Select options={OPTIONS} value="a" onChange={onChange} id="s" />,
    );

    const select = screen.getByRole("combobox") as HTMLSelectElement;
    expect(select).toHaveValue("a");

    fireEvent.change(select, { target: { value: "b" } });
    expect(onChange).toHaveBeenCalledWith("b");
    expect(select).toHaveValue("a");

    rerender(<Select options={OPTIONS} value="b" onChange={onChange} id="s" />);
    expect(select).toHaveValue("b");
  });
});
