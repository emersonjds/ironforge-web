"use client";

import { useId, useState, type FormEvent } from "react";
import { Modal } from "@/components/ui/modal";
import type { CreateMeasurementInput, Measurement } from "@/entities/measurement";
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

export function MeasurementFormModal({ athleteId, isOpen, onClose, editing }: MeasurementFormModalProps) {
  const dateId = useId();
  const notesId = useId();

  const [measuredAt, setMeasuredAt] = useState(() =>
    editing ? toDateInputValue(editing.measuredAt) : new Date().toISOString().slice(0, 10),
  );
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(FIELDS.map((f) => [f.key, editing?.[f.key] != null ? String(editing[f.key]) : ""])),
  );
  const [notes, setNotes] = useState(editing?.notes ?? "");

  const create = useCreateMeasurement(athleteId);
  const update = useUpdateMeasurement(athleteId);
  const mutation = editing ? update : create;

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
      update.mutate({ id: editing.id, input: payload }, { onSuccess: resetAndClose });
    } else {
      create.mutate(payload, { onSuccess: resetAndClose });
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
            <label htmlFor={dateId} className="block text-theme-xs font-medium text-gray-700 dark:text-gray-300">
              Data da medida
            </label>
            <input
              id={dateId}
              type="date"
              required
              value={measuredAt}
              onChange={(e) => setMeasuredAt(e.target.value)}
              disabled={mutation.isPending}
              className="mt-1 block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-theme-sm text-gray-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {FIELDS.map((field) => {
              const fieldId = `${dateId}-${field.key}`;
              return (
                <div key={field.key}>
                  <label htmlFor={fieldId} className="block text-theme-xs font-medium text-gray-700 dark:text-gray-300">
                    {field.label}
                  </label>
                  <input
                    id={fieldId}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step={field.step}
                    value={values[field.key] ?? ""}
                    onChange={(e) => setValues((prev) => ({ ...prev, [field.key]: e.target.value }))}
                    disabled={mutation.isPending}
                    className="mt-1 block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-theme-sm text-gray-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
                  />
                </div>
              );
            })}
          </div>

          <div>
            <label htmlFor={notesId} className="block text-theme-xs font-medium text-gray-700 dark:text-gray-300">
              Observações
            </label>
            <textarea
              id={notesId}
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={mutation.isPending}
              className="mt-1 block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-theme-sm text-gray-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
            />
          </div>

          {mutation.isError && (
            <p role="alert" className="text-theme-xs text-error-600 dark:text-error-400">
              Não foi possível salvar. Tente novamente.
            </p>
          )}

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={resetAndClose}
              disabled={mutation.isPending}
              className="btn-outline px-4 py-2.5 text-theme-sm disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              aria-busy={mutation.isPending}
              className="rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {mutation.isPending ? "Salvando…" : "Salvar"}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
