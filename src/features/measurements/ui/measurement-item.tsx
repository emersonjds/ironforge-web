"use client";

import { useState } from "react";
import type { Measurement } from "@/entities/measurement";
import { TableCell, TableRow } from "@/components/ui/table";
import { formatDate, formatDelta, formatMetric } from "../lib/format";
import { MeasurementPhotos } from "./measurement-photos";

interface MeasurementItemProps {
  measurement: Measurement;
  previous: Measurement | null;
  onEdit: (measurement: Measurement) => void;
  onDelete: (measurement: Measurement) => void;
}

const CIRCUMFERENCE_FIELDS: { key: keyof Measurement; label: string }[] = [
  { key: "chestCm", label: "Peitoral" },
  { key: "waistCm", label: "Cintura" },
  { key: "hipCm", label: "Quadril" },
  { key: "rightArmCm", label: "Braço dir." },
  { key: "leftArmCm", label: "Braço esq." },
  { key: "rightThighCm", label: "Coxa dir." },
  { key: "leftThighCm", label: "Coxa esq." },
  { key: "calfCm", label: "Panturrilha" },
];

const CELL = "px-4 py-3 text-theme-sm text-gray-700 dark:text-gray-300";
const ACTION = "min-h-11 px-2 text-theme-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500";

export function MeasurementItem({ measurement, previous, onEdit, onDelete }: MeasurementItemProps) {
  const [showDetail, setShowDetail] = useState(false);
  const [showPhotos, setShowPhotos] = useState(false);

  const weightDelta = formatDelta(measurement.weightKg, previous?.weightKg ?? null, "kg");
  const waistDelta = formatDelta(measurement.waistCm, previous?.waistCm ?? null, "cm");
  const measuredAt = formatDate(measurement.measuredAt);

  return (
    <>
      <TableRow className="border-t border-gray-100 dark:border-gray-800">
        <TableCell className={`${CELL} font-medium text-gray-800 dark:text-white/90`}>{measuredAt}</TableCell>
        <TableCell className={`${CELL} tabular-nums`}>
          {formatMetric(measurement.weightKg, "kg")}
          {weightDelta && <span className="ml-1 text-gray-400 dark:text-gray-500">({weightDelta})</span>}
        </TableCell>
        <TableCell className={`${CELL} tabular-nums`}>
          {formatMetric(measurement.bodyFatPercent, "% gordura")}
        </TableCell>
        <TableCell className={`${CELL} text-right whitespace-nowrap`}>
          <button
            type="button"
            onClick={() => setShowDetail((v) => !v)}
            aria-expanded={showDetail}
            className={`${ACTION} text-brand-500 hover:text-brand-600`}
          >
            {showDetail ? "Ocultar" : "Detalhes"}
          </button>
          <button
            type="button"
            onClick={() => onEdit(measurement)}
            aria-label={`Editar medida de ${measuredAt}`}
            className={`${ACTION} text-brand-500 hover:text-brand-600`}
          >
            Editar
          </button>
          <button
            type="button"
            onClick={() => onDelete(measurement)}
            aria-label={`Apagar medida de ${measuredAt}`}
            className={`${ACTION} text-error-500 hover:text-error-600`}
          >
            Apagar
          </button>
        </TableCell>
      </TableRow>

      {showDetail && (
        <TableRow>
          <TableCell className="px-4 pb-4">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-theme-xs text-gray-500 sm:grid-cols-4 dark:text-gray-400">
              {CIRCUMFERENCE_FIELDS.map((field) => (
                <div key={field.key} className="flex items-center justify-between gap-2">
                  <dt>{field.label}</dt>
                  <dd className="tabular-nums">
                    {formatMetric(measurement[field.key] as number | null, "cm")}
                    {field.key === "waistCm" && waistDelta && (
                      <span className="ml-1 text-gray-400 dark:text-gray-500">({waistDelta})</span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>

            {measurement.notes && (
              <p className="mt-3 text-theme-xs text-gray-500 dark:text-gray-400">{measurement.notes}</p>
            )}

            <button
              type="button"
              onClick={() => setShowPhotos((v) => !v)}
              aria-expanded={showPhotos}
              className={`mt-3 ${ACTION} -ml-2 text-brand-500 hover:text-brand-600`}
            >
              {showPhotos ? "Ocultar fotos" : "Ver fotos"}
            </button>

            {showPhotos && (
              <div className="mt-3">
                <MeasurementPhotos measurementId={measurement.id} />
              </div>
            )}
          </TableCell>
        </TableRow>
      )}
    </>
  );
}
