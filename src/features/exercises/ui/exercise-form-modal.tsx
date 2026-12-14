"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId } from "react";
import { useForm } from "react-hook-form";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Select from "@/components/form/Select";
import Button from "@/components/ui/button/Button";
import { Modal } from "@/components/ui/modal";
import {
  EQUIPMENT_LABELS,
  type Exercise,
  type ExerciseInput,
  ExerciseInputSchema,
  ExercisePicker,
  MOVEMENT_PATTERN_LABELS,
  MUSCLE_LABELS,
} from "@/entities/exercise";
import { ApiError } from "@/shared/lib/api/client";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import {
  useCreateExercise,
  useUpdateExercise,
} from "../api/use-exercise-mutations";

const optionsOf = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

const SELECTS = [
  {
    field: "primaryMuscle",
    label: "Músculo principal",
    labels: MUSCLE_LABELS,
    required: "Selecione o músculo principal",
  },
  {
    field: "equipment",
    label: "Equipamento",
    labels: EQUIPMENT_LABELS,
    required: "Selecione o equipamento",
  },
  {
    field: "movementPattern",
    label: "Padrão de movimento",
    labels: MOVEMENT_PATTERN_LABELS,
    required: "Selecione o padrão de movimento",
  },
] as const;

interface ExerciseFormModalProps {
  exercise?: Exercise;
  baseExerciseId?: string;
  onClose: () => void;
}

export function ExerciseFormModal({
  exercise,
  baseExerciseId: initialBaseExerciseId,
  onClose,
}: ExerciseFormModalProps) {
  const headingId = useId();
  const toast = useToast();
  const createMutation = useCreateExercise();
  const updateMutation = useUpdateExercise();
  const mutation = exercise ? updateMutation : createMutation;
  const baseNotFound =
    mutation.error instanceof ApiError &&
    mutation.error.code === "BASE_EXERCISE_NOT_FOUND";

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ExerciseInput>({
    resolver: zodResolver(ExerciseInputSchema),
    defaultValues: {
      name: exercise?.name ?? "",
      primaryMuscle: exercise?.primaryMuscle,
      equipment: exercise?.equipment,
      movementPattern: exercise?.movementPattern,
      baseExerciseId: exercise
        ? (exercise.baseExerciseId ?? null)
        : (initialBaseExerciseId ?? null),
    },
  });

  const baseExerciseId = watch("baseExerciseId");

  const onSubmit = (input: ExerciseInput) => {
    if (exercise) {
      updateMutation.mutate(
        { id: exercise.id, input },
        {
          onSuccess: () => {
            toast.success("Exercício atualizado.");
            onClose();
          },
        },
      );
      return;
    }
    createMutation.mutate(input, {
      onSuccess: () => {
        toast.success("Exercício criado.");
        onClose();
      },
    });
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      ariaLabelledBy={headingId}
      className="max-w-md mx-4"
    >
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex max-h-[90dvh] flex-col"
      >
        <div className="border-b border-gray-200 px-6 py-4 pr-14 dark:border-stroke-dark">
          <h2
            id={headingId}
            className="text-title-sm font-semibold text-gray-800 dark:text-white/90"
          >
            {exercise ? "Editar exercício" : "Novo exercício"}
          </h2>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          <div>
            <Label htmlFor={`${headingId}-name`}>Nome</Label>
            <Input
              id={`${headingId}-name`}
              error={!!errors.name}
              {...register("name")}
            />
            {errors.name && (
              <p
                role="alert"
                className="mt-1 text-theme-xs text-error-500 dark:text-error-400"
              >
                {errors.name.message}
              </p>
            )}
          </div>

          {SELECTS.map(({ field, label, labels, required }) => (
            <div key={field}>
              <Label htmlFor={`${headingId}-${field}`}>{label}</Label>
              <Select
                id={`${headingId}-${field}`}
                value={watch(field) ?? ""}
                onChange={(value) =>
                  setValue(field, value as ExerciseInput[typeof field], {
                    shouldValidate: true,
                  })
                }
                placeholder="Selecione"
                options={optionsOf(labels)}
              />
              {errors[field] && (
                <p
                  role="alert"
                  className="mt-1 text-theme-xs text-error-500 dark:text-error-400"
                >
                  {required}
                </p>
              )}
            </div>
          ))}

          <div>
            <Label htmlFor={`${headingId}-base`}>Variação de</Label>
            <ExercisePicker
              triggerId={`${headingId}-base`}
              value={baseExerciseId ?? ""}
              onChange={(id) => setValue("baseExerciseId", id)}
              invalid={baseNotFound}
              excludeId={exercise?.id}
            />
            {baseExerciseId && (
              <button
                type="button"
                onClick={() => setValue("baseExerciseId", null)}
                className="mt-1 min-h-11 text-theme-sm font-medium text-brand-500 hover:text-brand-600"
              >
                Remover variação
              </button>
            )}
            {baseNotFound && (
              <p
                role="alert"
                className="mt-1 text-theme-xs text-error-500 dark:text-error-400"
              >
                Exercício base não encontrado.
              </p>
            )}
          </div>
          {mutation.isError && !baseNotFound && (
            <InlineError>
              Não foi possível salvar o exercício. Tente novamente.
            </InlineError>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-gray-200 px-6 py-4 dark:border-stroke-dark">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending
              ? "Salvando…"
              : exercise
                ? "Salvar"
                : "Criar exercício"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
