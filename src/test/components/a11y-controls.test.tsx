import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SignUpForm from "@/components/auth/SignUpForm";
import MultiSelect from "@/components/form/MultiSelect";
import Switch from "@/components/form/switch/Switch";

describe("Keyboard-reachable controls", () => {
  it("SignUpForm password visibility is a native button that toggles", () => {
    render(<SignUpForm />);
    const toggle = screen.getByRole("button", { name: "Mostrar senha" });
    expect(toggle).toBeInstanceOf(HTMLButtonElement);
    fireEvent.click(toggle);
    expect(
      screen.getByRole("button", { name: "Ocultar senha" }),
    ).toBeInTheDocument();
  });

  it("Switch is a native switch button that reports its state", () => {
    const handleChange = vi.fn();
    render(<Switch label="Notificações" onChange={handleChange} />);
    const control = screen.getByRole("switch", { name: "Notificações" });
    expect(control).toBeInstanceOf(HTMLButtonElement);
    expect(control).toHaveAttribute("aria-checked", "false");
    fireEvent.click(control);
    expect(control).toHaveAttribute("aria-checked", "true");
    expect(handleChange).toHaveBeenCalledWith(true);
  });

  it("MultiSelect removes a chip through a native button", () => {
    const handleChange = vi.fn();
    render(
      <MultiSelect
        label="Grupos"
        options={[
          { value: "a", text: "Peito", selected: false },
          { value: "b", text: "Costas", selected: false },
        ]}
        defaultSelected={["a"]}
        onChange={handleChange}
      />,
    );
    const remove = screen.getByRole("button", { name: "Remover Peito" });
    expect(remove).toBeInstanceOf(HTMLButtonElement);
    fireEvent.click(remove);
    expect(handleChange).toHaveBeenCalledWith([]);
  });
});
