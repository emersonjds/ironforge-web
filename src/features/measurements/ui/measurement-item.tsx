"use client";

import { useState } from "react";
import type { Measurement } from "@/entities/measurement";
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

export function MeasurementItem({ measurement, previous, onEdit, onDelete }: MeasurementItemProps) {
  const [showPhotos, setShowPhotos] = useState(false);

  const weightDelta = formatDelta(measurement.weightKg, previous?.weightKg ?? null, "kg");
  const waistDelta = formatDelta(measurement.waistCm, previous?.waistCm ?? null, "cm");

  return (
    <li className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
            {formatDate(measurement.measuredAt)}
          </p>
          <p className="mt-0.5 text-theme-xs text-gray-500 dark:text-gray-400">
            {formatMetric(measurement.weightKg, "kg")}
            {weightDelta && <span className="ml-1 text-gray-400 dark:text-gray-500">({weightDelta})</span>}
            {" · "}
            {formatMetric(measurement.bodyFatPercent, "% gordura")}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => onEdit(measurement)}
            aria-label={`Editar medida de ${formatDate(measurement.measuredAt)}`}
            title="Editar medida"
            className="inline-flex min-h-11 items-center rounded-lg px-2 text-theme-xs font-medium text-brand-500 hover:text-brand-600"
          >
            Editar
          </button>
          <button
            type="button"
            onClick={() => onDelete(measurement)}
            aria-label={`Apagar medida de ${formatDate(measurement.measuredAt)}`}
            title="Apagar medida"
            className="inline-flex min-h-11 items-center rounded-lg px-2 text-theme-xs font-medium text-error-500 hover:text-error-600"
          >
            Apagar
          </button>
        </div>
      </div>

      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-theme-xs text-gray-500 dark:text-gray-400">
        {CIRCUMFERENCE_FIELDS.map((field) => (
          <div key={field.key} className="flex items-center justify-between">
            <dt>{field.label}</dt>
            <dd>
              {formatMetric(measurement[field.key] as number | null, "cm")}
              {field.key === "waistCm" && waistDelta && (
                <span className="ml-1 text-gray-400 dark:text-gray-500">({waistDelta})</span>
              )}
            </dd>
          </div>
        ))}
      </dl>

      {measurement.notes && (
        <p className="mt-2 text-theme-xs text-gray-500 dark:text-gray-400">{measurement.notes}</p>
      )}

      <button
        type="button"
        onClick={() => setShowPhotos((v) => !v)}
        aria-expanded={showPhotos}
        className="mt-3 text-theme-xs font-medium text-brand-500 hover:text-brand-600"
      >
        {showPhotos ? "Ocultar fotos" : "Ver fotos"}
      </button>

      {showPhotos && (
        <div className="mt-3">
          <MeasurementPhotos measurementId={measurement.id} />
        </div>
      )}
    </li>
  );
}
