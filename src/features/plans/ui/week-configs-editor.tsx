"use client";

import { useId } from "react";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Select from "@/components/form/Select";
import type { WeekConfig } from "@/entities/plan";

const VOLUME_OPTIONS = Array.from({ length: 11 }, (_, index) => {
  const percent = 50 + index * 10;
  return { value: String(percent / 100), label: `${percent}%` };
});

const NO_RIR = "none";
const RIR_OPTIONS = [
  { value: NO_RIR, label: "—" },
  ...Array.from({ length: 6 }, (_, rir) => ({
    value: String(rir),
    label: String(rir),
  })),
];

const isDefaultWeek = (config: WeekConfig) =>
  (config.volumeMultiplier ?? 1) === 1 &&
  (config.rir ?? null) === null &&
  !config.intensityNote?.trim();

interface WeekConfigsEditorProps {
  weeks: number;
  value: WeekConfig[];
  onChange: (value: WeekConfig[]) => void;
  defaultOpen?: boolean;
}

export function WeekConfigsEditor({
  weeks,
  value,
  onChange,
  defaultOpen = false,
}: WeekConfigsEditorProps) {
  const baseId = useId();
  const configFor = (weekNumber: number): WeekConfig =>
    value.find((config) => config.weekNumber === weekNumber) ?? {
      weekNumber,
      volumeMultiplier: 1,
      rir: null,
      intensityNote: null,
    };

  function update(weekNumber: number, patch: Partial<WeekConfig>) {
    const merged = { ...configFor(weekNumber), ...patch };
    const updated: WeekConfig = {
      weekNumber,
      volumeMultiplier: merged.volumeMultiplier ?? 1,
      rir: merged.rir ?? null,
      intensityNote: merged.intensityNote || null,
    };
    const others = value.filter((config) => config.weekNumber !== weekNumber);
    onChange(
      (isDefaultWeek(updated) ? others : [...others, updated]).sort(
        (first, second) => first.weekNumber - second.weekNumber,
      ),
    );
  }

  return (
    <details
      open={defaultOpen}
      className="rounded-lg border border-gray-200 dark:border-gray-800"
    >
      <summary className="flex min-h-11 cursor-pointer items-center px-4 text-theme-sm font-medium text-gray-800 dark:text-white/90">
        Periodização semanal (opcional)
      </summary>
      <div className="space-y-4 px-4 pb-4">
        <p className="text-theme-xs text-gray-500 dark:text-gray-400">
          Ajuste volume e esforço de cada semana. Sem ajuste, todas as semanas
          seguem o plano como está.
        </p>
        {Array.from({ length: weeks }, (_, index) => {
          const weekNumber = index + 1;
          const config = configFor(weekNumber);
          const idPrefix = `${baseId}-week-${weekNumber}`;
          return (
            <fieldset
              key={weekNumber}
              className="space-y-3 border-t border-gray-100 pt-3 dark:border-gray-800"
            >
              <legend className="flex items-center gap-2 text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                <span>Semana {weekNumber}</span>
                {!isDefaultWeek(config) && (
                  <span className="rounded-full bg-brand-50 px-2 py-0.5 text-theme-xs font-medium text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                    ajustada
                  </span>
                )}
              </legend>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <Label htmlFor={`${idPrefix}-volume`}>
                    Volume
                    <span className="sr-only"> da semana {weekNumber}</span>
                  </Label>
                  <Select
                    id={`${idPrefix}-volume`}
                    value={String(config.volumeMultiplier ?? 1)}
                    options={VOLUME_OPTIONS}
                    onChange={(volume) =>
                      update(weekNumber, { volumeMultiplier: Number(volume) })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor={`${idPrefix}-rir`}>
                    RIR alvo
                    <span className="sr-only"> da semana {weekNumber}</span>
                  </Label>
                  <Select
                    id={`${idPrefix}-rir`}
                    value={config.rir == null ? NO_RIR : String(config.rir)}
                    options={RIR_OPTIONS}
                    onChange={(rir) =>
                      update(weekNumber, {
                        rir: rir === NO_RIR ? null : Number(rir),
                      })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor={`${idPrefix}-note`}>
                    Nota<span className="sr-only"> da semana {weekNumber}</span>
                  </Label>
                  <Input
                    id={`${idPrefix}-note`}
                    maxLength={80}
                    placeholder="Ex.: semana de deload"
                    value={config.intensityNote ?? ""}
                    onChange={(event) =>
                      update(weekNumber, { intensityNote: event.target.value })
                    }
                  />
                </div>
              </div>
            </fieldset>
          );
        })}
      </div>
    </details>
  );
}
