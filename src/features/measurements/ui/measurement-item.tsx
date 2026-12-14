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
import { ChevronDownIcon, PencilIcon, TrashBinIcon } from "@/icons";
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
const ACTION =
  "inline-flex size-11 items-center justify-center rounded-lg transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500";

export function MeasurementItem({
  measurement,
  previous,
  onEdit,
  onDelete,
}: MeasurementItemProps) {
  const [showDetail, setShowDetail] = useState(false);
  const [showPhotos, setShowPhotos] = useState(false);

  const weightDelta = formatDelta(
    measurement.weightKg,
    previous?.weightKg ?? null,
    "kg",
  );
  const waistDelta = formatDelta(
    measurement.waistCm,
    previous?.waistCm ?? null,
    "cm",
  );
  const measuredAt = formatDate(measurement.measuredAt);

  return (
    <>
      <TableRow className="border-t border-gray-100 dark:border-gray-800">
        <TableCell
          className={`${CELL} font-medium text-gray-800 dark:text-white/90`}
        >
          {measuredAt}
        </TableCell>
        <TableCell className={`${CELL} whitespace-nowrap tabular-nums`}>
          {formatMetric(measurement.weightKg, "kg")}
          {weightDelta && (
            <span className="ml-1 text-gray-400 dark:text-gray-500">
              ({weightDelta})
            </span>
          )}
        </TableCell>
        <TableCell className={`${CELL} whitespace-nowrap tabular-nums`}>
          {formatMetric(measurement.bodyFatPercent, "% gordura")}
        </TableCell>
        <TableCell className={`${CELL} whitespace-nowrap text-right`}>
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowDetail((v) => !v)}
              aria-expanded={showDetail}
              aria-label={showDetail ? "Ocultar detalhes" : "Detalhes"}
              title={showDetail ? "Ocultar detalhes" : "Detalhes"}
              className={`${ACTION} text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200`}
            >
              <ChevronDownIcon
                className={`size-5 transition-transform ${showDetail ? "rotate-180" : ""}`}
              />
            </button>
            <button
              type="button"
              onClick={() => onEdit(measurement)}
              aria-label={`Editar medida de ${measuredAt}`}
              title="Editar medida"
              className={`${ACTION} text-gray-500 hover:text-brand-500 dark:text-gray-400`}
            >
              <PencilIcon className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(measurement)}
              aria-label={`Apagar medida de ${measuredAt}`}
              title="Apagar medida"
              className={`${ACTION} text-gray-500 hover:text-error-500 dark:text-gray-400`}
            >
              <TrashBinIcon className="size-5" />
            </button>
          </div>
        </TableCell>
      </TableRow>

      {showDetail && (
        <TableRow>
          <TableCell colSpan={4} className="px-4 pb-4">
            <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-stroke-dark">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50 dark:bg-white/[0.03]">
                    {["Medida", "Valor"].map((label) => (
                      <TableCell
                        key={label}
                        isHeader
                        className="px-3 py-2 text-left text-theme-xs font-medium text-gray-500 dark:text-gray-400"
                      >
                        {label}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {CIRCUMFERENCE_FIELDS.map((field) => (
                    <TableRow
                      key={field.key}
                      className="border-t border-gray-100 dark:border-gray-800"
                    >
                      <TableCell className="px-3 py-2 text-theme-xs text-gray-500 dark:text-gray-400">
                        {field.label}
                      </TableCell>
                      <TableCell className="px-3 py-2 text-theme-xs tabular-nums text-gray-700 dark:text-gray-300">
                        {formatMetric(
                          measurement[field.key] as number | null,
                          "cm",
                        )}
                        {field.key === "waistCm" && waistDelta && (
                          <span className="ml-1 text-gray-400 dark:text-gray-500">
                            ({waistDelta})
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {measurement.notes && (
              <p className="mt-3 text-theme-xs text-gray-500 dark:text-gray-400">
                {measurement.notes}
              </p>
            )}

            <button
              type="button"
              onClick={() => setShowPhotos((v) => !v)}
              aria-expanded={showPhotos}
              className="mt-3 inline-flex min-h-11 items-center rounded-lg text-theme-xs font-medium text-brand-500 transition-colors hover:text-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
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
