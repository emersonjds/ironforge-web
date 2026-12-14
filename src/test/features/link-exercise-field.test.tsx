import { fireEvent, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import {
  LinkExerciseField,
  type LinkExerciseValue,
} from "@/features/videos/ui/link-exercise-field";
import { renderWithProviders } from "../test-utils";

const EMPTY: LinkExerciseValue = {
  exerciseId: null,
  exerciseName: null,
  isPrimary: false,
  coachNote: null,
};

function Harness({
  initial = EMPTY,
  showPrimaryOption,
}: {
  initial?: LinkExerciseValue;
  showPrimaryOption?: boolean;
}) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <LinkExerciseField
        value={value}
        onChange={setValue}
        showPrimaryOption={showPrimaryOption}
      />
      <output data-testid="value">{JSON.stringify(value)}</output>
    </>
  );
}

const combobox = () => screen.getByRole("combobox", { name: "Exercício" });
const current = () =>
  JSON.parse(
    screen.getByTestId("value").textContent ?? "{}",
  ) as LinkExerciseValue;

describe("LinkExerciseField", () => {
  it("navega pelo teclado, escolhe com Enter e fecha com Escape", async () => {
    renderWithProviders(<Harness />);
    expect(
      screen.getByText(/sem exercício este vídeo não aparece/i),
    ).toBeInTheDocument();

    fireEvent.keyDown(combobox(), { key: "ArrowDown" });
    expect(combobox()).toHaveAttribute("aria-expanded", "true");
    await screen.findByRole("option", { name: "Agachamento livre" });

    fireEvent.keyDown(combobox(), { key: "ArrowDown" });
    fireEvent.keyDown(combobox(), { key: "ArrowDown" });
    fireEvent.keyDown(combobox(), { key: "ArrowUp" });
    expect(
      screen.getByRole("option", { name: "Agachamento livre" }),
    ).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(combobox(), { key: "Escape" });
    expect(combobox()).toHaveAttribute("aria-expanded", "false");

    fireEvent.keyDown(combobox(), { key: "ArrowUp" });
    fireEvent.keyDown(combobox(), { key: "Enter" });
    expect(combobox()).toHaveAttribute("aria-expanded", "true");
    expect(current().exerciseId).toBeNull();

    fireEvent.keyDown(combobox(), { key: "ArrowDown" });
    fireEvent.keyDown(combobox(), { key: "Enter" });

    expect(current()).toMatchObject({
      exerciseId: "ex_1",
      exerciseName: "Agachamento livre",
    });
    expect(combobox()).toHaveValue("Agachamento livre");
    expect(combobox()).toHaveAttribute("aria-expanded", "false");
  });

  it("busca sem resultado avisa que nada foi encontrado", async () => {
    renderWithProviders(<Harness />);
    fireEvent.change(combobox(), { target: { value: "zzz-inexistente" } });

    expect(
      await screen.findByText("Nenhum exercício encontrado."),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByText("0 exercícios encontrados")).toBeInTheDocument(),
    );
  });

  it("com exercício escolhido edita nota e principal, e limpa tudo pelo botão ou digitando", () => {
    renderWithProviders(
      <Harness
        initial={{
          exerciseId: "ex_3",
          exerciseName: "Supino reto",
          isPrimary: false,
          coachNote: null,
        }}
      />,
    );

    fireEvent.click(screen.getByLabelText(/usar como demonstração principal/i));
    expect(current().isPrimary).toBe(true);

    const note = screen.getByLabelText(/nota para o aluno/i);
    fireEvent.change(note, { target: { value: "Desça devagar" } });
    expect(current().coachNote).toBe("Desça devagar");
    expect(screen.getByText("13/280")).toBeInTheDocument();
    fireEvent.change(note, { target: { value: "" } });
    expect(current().coachNote).toBeNull();

    fireEvent.click(
      screen.getByRole("button", { name: "Remover exercício selecionado" }),
    );
    expect(current()).toMatchObject({
      exerciseId: null,
      exerciseName: null,
      isPrimary: false,
    });
    expect(combobox()).toHaveValue("");

    fireEvent.change(combobox(), { target: { value: "Remada" } });
    expect(current().exerciseId).toBeNull();
  });

  it("digitar sobre um exercício escolhido desfaz a escolha", () => {
    renderWithProviders(
      <Harness
        initial={{
          exerciseId: "ex_3",
          exerciseName: "Supino reto",
          isPrimary: false,
          coachNote: "x",
        }}
        showPrimaryOption={false}
      />,
    );
    expect(
      screen.queryByLabelText(/usar como demonstração principal/i),
    ).not.toBeInTheDocument();

    fireEvent.change(combobox(), { target: { value: "Supino" } });
    expect(current()).toMatchObject({ exerciseId: null, exerciseName: null });
  });
});
