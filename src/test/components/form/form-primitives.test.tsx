import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Checkbox from "@/components/form/input/Checkbox";
import InputField from "@/components/form/input/InputField";
import Radio from "@/components/form/input/Radio";
import TextArea from "@/components/form/input/TextArea";
import { Dropdown } from "@/components/ui/dropdown/Dropdown";
import { DropdownItem } from "@/components/ui/dropdown/DropdownItem";

describe("Radio", () => {
  it("renders the default indicator with its label and reports the value", () => {
    const onChange = vi.fn();
    render(
      <>
        <Radio
          id="r-a"
          name="g"
          value="a"
          label="Opção A"
          checked={false}
          onChange={onChange}
        />
        <Radio
          id="r-b"
          name="g"
          value="b"
          label="Opção B"
          checked
          onChange={onChange}
        />
      </>,
    );
    expect(screen.getByLabelText("Opção B")).toBeChecked();
    fireEvent.click(screen.getByLabelText("Opção A"));
    expect(onChange).toHaveBeenCalledWith("a");
  });

  it("is disabled and ignores clicks when disabled", () => {
    const onChange = vi.fn();
    render(
      <Radio
        id="r-c"
        name="g"
        value="c"
        label="Opção C"
        checked={false}
        disabled
        onChange={onChange}
      />,
    );
    expect(screen.getByLabelText("Opção C")).toBeDisabled();
    fireEvent.click(screen.getByLabelText("Opção C"));
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("TextArea", () => {
  it("works without a change handler and shows a neutral hint", () => {
    render(<TextArea id="t" hint="Até 500 caracteres" />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "oi" } });
    expect(screen.getByText("Até 500 caracteres")).toHaveClass("text-gray-500");
  });

  it("shows the hint as an error and can be disabled", () => {
    const { rerender } = render(<TextArea id="t" error hint="Muito longo" />);
    expect(screen.getByText("Muito longo")).toHaveClass("text-error-500");

    rerender(<TextArea id="t" disabled />);
    expect(screen.getByRole("textbox")).toBeDisabled();
  });
});

describe("InputField", () => {
  it("colors the hint by state", () => {
    const { rerender } = render(<InputField id="i" hint="Dica" />);
    expect(screen.getByText("Dica")).toHaveClass("text-gray-500");

    rerender(<InputField id="i" hint="Dica" success />);
    expect(screen.getByText("Dica")).toHaveClass("text-success-500");

    rerender(<InputField id="i" hint="Dica" error />);
    expect(screen.getByText("Dica")).toHaveClass("text-error-500");
    expect(screen.getByRole("textbox")).toHaveAttribute("aria-invalid", "true");

    rerender(<InputField id="i" disabled />);
    expect(screen.getByRole("textbox")).toBeDisabled();
  });
});

describe("Checkbox", () => {
  it("shows the disabled state and its label", () => {
    render(
      <Checkbox
        id="c"
        label="Aceito"
        checked={false}
        disabled
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByLabelText("Aceito")).toBeDisabled();
  });
});

describe("Dropdown", () => {
  function renderDropdown() {
    const onClose = vi.fn();
    render(
      <>
        <button type="button" className="dropdown-toggle">
          Abrir
        </button>
        <button type="button">Outro</button>
        <Dropdown isOpen onClose={onClose}>
          <DropdownItem>Item</DropdownItem>
        </Dropdown>
      </>,
    );
    return { onClose };
  }

  it("renders nothing while closed", () => {
    const { container } = render(
      <Dropdown isOpen={false} onClose={vi.fn()}>
        <span>Item</span>
      </Dropdown>,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("closes on Escape and on a click outside, but not inside or on the toggle", () => {
    const { onClose } = renderDropdown();

    fireEvent.mouseDown(screen.getByRole("button", { name: "Item" }));
    fireEvent.mouseDown(screen.getByRole("button", { name: "Abrir" }));
    fireEvent.keyDown(document, { key: "Tab" });
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.mouseDown(screen.getByRole("button", { name: "Outro" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("returns focus to the trigger when it closes with focus inside", () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <>
        <button type="button">Gatilho</button>
        <Dropdown isOpen={false} onClose={onClose}>
          <DropdownItem>Item</DropdownItem>
        </Dropdown>
      </>,
    );
    screen.getByRole("button", { name: "Gatilho" }).focus();
    rerender(
      <>
        <button type="button">Gatilho</button>
        <Dropdown isOpen onClose={onClose}>
          <DropdownItem>Item</DropdownItem>
        </Dropdown>
      </>,
    );
    screen.getByRole("button", { name: "Item" }).focus();
    rerender(
      <>
        <button type="button">Gatilho</button>
        <Dropdown isOpen={false} onClose={onClose}>
          <DropdownItem>Item</DropdownItem>
        </Dropdown>
      </>,
    );
    expect(screen.getByRole("button", { name: "Gatilho" })).toHaveFocus();
  });
});

describe("DropdownItem", () => {
  it("runs both click handlers on a button item", () => {
    const onClick = vi.fn();
    const onItemClick = vi.fn();
    render(
      <DropdownItem onClick={onClick} onItemClick={onItemClick}>
        Sair
      </DropdownItem>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Sair" }));
    expect(onClick).toHaveBeenCalled();
    expect(onItemClick).toHaveBeenCalled();
  });

  it("renders a link item that notifies the menu", () => {
    const onItemClick = vi.fn();
    render(
      <DropdownItem tag="a" href="/profile" onItemClick={onItemClick}>
        Perfil
      </DropdownItem>,
    );
    const link = screen.getByRole("link", { name: "Perfil" });
    expect(link).toHaveAttribute("href", "/profile");
    fireEvent.click(link);
    expect(onItemClick).toHaveBeenCalled();
  });
});
