import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import InputField from "@/components/form/input/InputField";

describe("InputField", () => {
  it("uncontrolled: usa defaultValue e edita livremente", () => {
    const onChange = vi.fn();
    render(<InputField id="i" defaultValue="ana" onChange={onChange} />);

    const input = screen.getByRole("textbox") as HTMLInputElement;
    expect(input).toHaveValue("ana");

    fireEvent.change(input, { target: { value: "bia" } });
    expect(input).toHaveValue("bia");
  });

  it("controlado: reflete o value do pai", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <InputField id="i" value="ana" onChange={onChange} />,
    );

    const input = screen.getByRole("textbox") as HTMLInputElement;
    expect(input).toHaveValue("ana");

    fireEvent.change(input, { target: { value: "bia" } });
    expect(onChange).toHaveBeenCalled();
    expect(input).toHaveValue("ana");

    rerender(<InputField id="i" value="bia" onChange={onChange} />);
    expect(input).toHaveValue("bia");
  });
});
