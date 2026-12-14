"use client";

import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Measurement } from "@/entities/measurement";
import { ApiError } from "@/shared/lib/api/client";
import { Card } from "@/shared/ui/card";
import { useMeasurements } from "../api/use-measurements";
import { DeleteMeasurementModal } from "./delete-measurement-modal";
import { MeasurementFormModal } from "./measurement-form-modal";
import { MeasurementItem } from "./measurement-item";

interface MeasurementsCardProps {
  athleteId: string;
  athleteName: string;
}

export function MeasurementsCard({ athleteId }: MeasurementsCardProps) {
  const { data, isLoading, isError, error, refetch } =
    useMeasurements(athleteId);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<Measurement | null>(null);
  const [deleting, setDeleting] = useState<Measurement | null>(null);

  const measurements = data ?? [];
  const notFound = error instanceof ApiError && error.status === 404;

  function openCreate() {
    setEditing(null);
    setIsFormOpen(true);
  }

  function openEdit(measurement: Measurement) {
    setEditing(measurement);
    setIsFormOpen(true);
  }

  return (
    <Card
      as="section"
      aria-labelledby="measurements-heading"
      className="space-y-4 p-5"
    >
      <div className="flex items-center justify-between">
        <h3
          id="measurements-heading"
          className="text-theme-sm font-semibold text-gray-800 dark:text-white/90"
        >
          Medidas e fotos
        </h3>
        {!isLoading && !isError && (
          <button
            type="button"
            onClick={openCreate}
            className="text-theme-xs font-medium text-brand-500 hover:text-brand-600"
          >
            Nova medida
          </button>
        )}
      </div>

      {isLoading ? (
        <p
          role="status"
          aria-live="polite"
          className="text-theme-sm text-gray-400"
        >
          Carregando medidas…
        </p>
      ) : notFound ? (
        <p className="text-theme-sm text-gray-400 dark:text-gray-500">
          Medidas indisponíveis para este aluno.
        </p>
      ) : isError ? (
        <div className="rounded-lg bg-error-50 px-3 py-2.5 dark:bg-error-500/10">
          <p
            role="alert"
            className="text-theme-xs text-error-600 dark:text-error-400"
          >
            Não foi possível carregar as medidas deste aluno.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-1.5 text-theme-xs font-medium text-brand-500 hover:text-brand-600"
          >
            Tentar de novo
          </button>
        </div>
      ) : measurements.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-200 p-4 text-center dark:border-gray-800">
          <p className="text-theme-sm text-gray-500 dark:text-gray-400">
            Nenhuma medida registrada ainda.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-2 text-theme-xs font-medium text-brand-500 hover:text-brand-600"
          >
            Registrar a primeira medida
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-y border-gray-100 dark:border-gray-800">
                {["Data", "Peso", "Gordura", ""].map((label, index) => (
                  <TableCell
                    key={label || index}
                    isHeader
                    className={`px-4 py-3 text-theme-xs font-medium text-gray-500 dark:text-gray-400 ${
                      index === 3 ? "text-right" : "text-left"
                    }`}
                  >
                    {label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {measurements.map((measurement, index) => (
                <MeasurementItem
                  key={measurement.id}
                  measurement={measurement}
                  previous={measurements[index + 1] ?? null}
                  onEdit={openEdit}
                  onDelete={setDeleting}
                />
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <MeasurementFormModal
        athleteId={athleteId}
        isOpen={isFormOpen}
        editing={editing}
        onClose={() => setIsFormOpen(false)}
      />

      <DeleteMeasurementModal
        athleteId={athleteId}
        measurement={deleting}
        onClose={() => setDeleting(null)}
      />
    </Card>
  );
}
