"use client";

import { type FormEvent, useId, useState } from "react";
import DatePicker from "@/components/form/date-picker";
import Input from "@/components/form/input/InputField";
import TextArea from "@/components/form/input/TextArea";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import { Modal } from "@/components/ui/modal";
import type {
  CreateMeasurementInput,
  Measurement,
} from "@/entities/measurement";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import { useCreateMeasurement } from "../api/use-create-measurement";
import { useUpdateMeasurement } from "../api/use-update-measurement";

interface MeasurementFormModalProps {
  athleteId: string;
  isOpen: boolean;
  onClose: () => void;
  editing: Measurement | null;
}

interface FieldDef {
  key:
    | "weightKg"
    | "bodyFatPercent"
    | "chestCm"
    | "waistCm"
    | "hipCm"
    | "rightArmCm"
    | "leftArmCm"
    | "rightThighCm"
    | "leftThighCm"
    | "calfCm";
  label: string;
  step: string;
}

const FIELDS: FieldDef[] = [
  { key: "weightKg", label: "Peso (kg)", step: "0.1" },
  { key: "bodyFatPercent", label: "% de gordura", step: "0.1" },
  { key: "chestCm", label: "Peitoral (cm)", step: "0.1" },
  { key: "waistCm", label: "Cintura (cm)", step: "0.1" },
  { key: "hipCm", label: "Quadril (cm)", step: "0.1" },
  { key: "rightArmCm", label: "Braço direito (cm)", step: "0.1" },
  { key: "leftArmCm", label: "Braço esquerdo (cm)", step: "0.1" },
  { key: "rightThighCm", label: "Coxa direita (cm)", step: "0.1" },
  { key: "leftThighCm", label: "Coxa esquerda (cm)", step: "0.1" },
  { key: "calfCm", label: "Panturrilha (cm)", step: "0.1" },
];

function toDateInputValue(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

export function MeasurementFormModal({
  athleteId,
  isOpen,
  onClose,
  editing,
}: MeasurementFormModalProps) {
  const dateId = useId();
  const notesId = useId();

  const [measuredAt, setMeasuredAt] = useState(() =>
    editing
      ? toDateInputValue(editing.measuredAt)
      : new Date().toISOString().slice(0, 10),
  );
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      FIELDS.map((f) => [
        f.key,
        editing?.[f.key] != null ? String(editing[f.key]) : "",
      ]),
    ),
  );
  const [notes, setNotes] = useState(editing?.notes ?? "");

  const create = useCreateMeasurement(athleteId);
  const update = useUpdateMeasurement(athleteId);
  const mutation = editing ? update : create;
  const toast = useToast();

  function resetAndClose() {
    mutation.reset();
    onClose();
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (measuredAt === "") return;

    const isoMeasuredAt = new Date(`${measuredAt}T00:00:00.000Z`).toISOString();
    const payload: CreateMeasurementInput = { measuredAt: isoMeasuredAt };

    for (const field of FIELDS) {
      const raw = values[field.key]?.trim();
      if (raw) payload[field.key] = Number(raw);
    }
    if (notes.trim() !== "") payload.notes = notes.trim();

    if (editing) {
      update.mutate(
        { id: editing.id, input: payload },
        {
          onSuccess: () => {
            resetAndClose();
            toast.success("Medida atualizada.");
          },
        },
      );
    } else {
      create.mutate(payload, {
        onSuccess: () => {
          resetAndClose();
          toast.success("Medida registrada.");
        },
      });
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={resetAndClose}
      ariaLabelledBy="measurement-form-title"
      className="max-w-lg mx-4"
    >
      <div className="max-h-[85vh] overflow-y-auto p-6 sm:p-8">
        <h2
          id="measurement-form-title"
          className="text-title-sm font-semibold text-gray-800 dark:text-white/90"
        >
          {editing ? "Editar medida" : "Nova medida"}
        </h2>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          <div>
            <DatePicker
              id={dateId}
              label="Data da medida"
              required
              value={measuredAt}
              onChange={setMeasuredAt}
              disabled={mutation.isPending}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {FIELDS.map((field) => {
              const fieldId = `${dateId}-${field.key}`;
              return (
                <div key={field.key}>
                  <Label htmlFor={fieldId}>{field.label}</Label>
                  <Input
                    id={fieldId}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step={field.step}
                    value={values[field.key] ?? ""}
                    onChange={(e) =>
                      setValues((prev) => ({
                        ...prev,
                        [field.key]: e.target.value,
                      }))
                    }
                    disabled={mutation.isPending}
                  />
                </div>
              );
            })}
          </div>

          <div>
            <Label htmlFor={notesId}>Observações</Label>
            <TextArea
              id={notesId}
              rows={2}
              value={notes}
              onChange={setNotes}
              disabled={mutation.isPending}
            />
          </div>

          {mutation.isError && (
            <InlineError>Não foi possível salvar. Tente novamente.</InlineError>
          )}

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={resetAndClose}
              disabled={mutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={mutation.isPending}
              aria-busy={mutation.isPending}
            >
              {mutation.isPending ? "Salvando…" : "Salvar"}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
