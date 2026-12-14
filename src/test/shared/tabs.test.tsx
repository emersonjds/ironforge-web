import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { TabList, TabPanel } from "@/shared/ui/tabs";

const TABS = [
  { id: "treinos", label: "Treinos" },
  { id: "medidas", label: "Medidas" },
  { id: "perfil", label: "Perfil" },
];

function Harness() {
  const [active, setActive] = useState("treinos");
  return (
    <div>
      <TabList
        idPrefix="t"
        label="Seções"
        tabs={TABS}
        activeId={active}
        onChange={setActive}
      />
      <TabPanel idPrefix="t" id={active}>
        conteúdo de {active}
      </TabPanel>
    </div>
  );
}

describe("TabList / TabPanel", () => {
  it("marca a aba ativa com aria-selected e liga a aba ao painel via aria-controls", () => {
    render(<Harness />);

    const treinos = screen.getByRole("tab", { name: "Treinos" });
    expect(treinos).toHaveAttribute("aria-selected", "true");
    expect(treinos).toHaveAttribute(
      "aria-controls",
      treinos.getAttribute("aria-controls"),
    );

    const panel = screen.getByRole("tabpanel");
    expect(panel.id).toBe(treinos.getAttribute("aria-controls"));
    expect(panel).toHaveAttribute("aria-labelledby", treinos.id);
  });

  it("clicar numa aba troca a seleção", () => {
    render(<Harness />);

    fireEvent.click(screen.getByRole("tab", { name: "Medidas" }));

    expect(screen.getByRole("tab", { name: "Medidas" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: "Treinos" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
    expect(screen.getByText("conteúdo de medidas")).toBeInTheDocument();
  });

  it("seta direita move para a próxima aba e foca nela", () => {
    render(<Harness />);

    const treinos = screen.getByRole("tab", { name: "Treinos" });
    treinos.focus();
    fireArrowRight(treinos);

    const medidas = screen.getByRole("tab", { name: "Medidas" });
    expect(medidas).toHaveAttribute("aria-selected", "true");
    expect(document.activeElement).toBe(medidas);
  });

  it("seta direita na última aba dá a volta para a primeira", () => {
    render(<Harness />);

    const perfil = screen.getByRole("tab", { name: "Perfil" });
    fireEvent.click(perfil);
    perfil.focus();
    fireArrowRight(perfil);

    expect(screen.getByRole("tab", { name: "Treinos" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("seta esquerda move para a aba anterior", () => {
    render(<Harness />);

    const medidas = screen.getByRole("tab", { name: "Medidas" });
    fireEvent.click(medidas);
    medidas.focus();
    fireArrowLeft(medidas);

    expect(screen.getByRole("tab", { name: "Treinos" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("End vai para a última aba e Home volta para a primeira", () => {
    render(<Harness />);

    const treinos = screen.getByRole("tab", { name: "Treinos" });
    treinos.focus();
    fireEnd(treinos);
    expect(screen.getByRole("tab", { name: "Perfil" })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    fireHome(screen.getByRole("tab", { name: "Perfil" }));
    expect(screen.getByRole("tab", { name: "Treinos" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("só a aba ativa tem tabIndex 0, as demais ficam fora do fluxo de tab", () => {
    render(<Harness />);

    expect(screen.getByRole("tab", { name: "Treinos" })).toHaveAttribute(
      "tabindex",
      "0",
    );
    expect(screen.getByRole("tab", { name: "Medidas" })).toHaveAttribute(
      "tabindex",
      "-1",
    );
    expect(screen.getByRole("tab", { name: "Perfil" })).toHaveAttribute(
      "tabindex",
      "-1",
    );
  });

  it("onChange é chamado com o id da aba clicada", () => {
    const onChange = vi.fn();
    render(
      <>
        <TabList
          idPrefix="t"
          label="Seções"
          tabs={TABS}
          activeId="treinos"
          onChange={onChange}
        />
        <TabPanel idPrefix="t" id="treinos">
          conteúdo
        </TabPanel>
      </>,
    );

    fireEvent.click(screen.getByRole("tab", { name: "Medidas" }));
    expect(onChange).toHaveBeenCalledWith("medidas");
  });
});

function fireArrowRight(el: HTMLElement) {
  fireEvent.keyDown(el, { key: "ArrowRight" });
}
function fireArrowLeft(el: HTMLElement) {
  fireEvent.keyDown(el, { key: "ArrowLeft" });
}
function fireEnd(el: HTMLElement) {
  fireEvent.keyDown(el, { key: "End" });
}
function fireHome(el: HTMLElement) {
  fireEvent.keyDown(el, { key: "Home" });
}
