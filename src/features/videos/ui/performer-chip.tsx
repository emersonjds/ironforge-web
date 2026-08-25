import { PERFORMER_LABEL, PERFORMER_LETTER, type PerformerGender } from "@/entities/video";

// Duas silhuetas abstratas e distintas — proporções diferentes, sem qualquer
// marcador cultural (regra de produto: nunca a palavra gênero na UI).
function SilhouetteGlyph({ value }: { value: PerformerGender }) {
  if (value === "female") {
    return (
      <svg aria-hidden viewBox="0 0 16 16" width="14" height="14" fill="currentColor">
        <circle cx="8" cy="4" r="2.4" />
        <path d="M8 7.2c-2.4 0-4.2 1.8-4.2 4.4V14h8.4v-2.4c0-2.6-1.8-4.4-4.2-4.4Z" />
      </svg>
    );
  }
  return (
    <svg aria-hidden viewBox="0 0 16 16" width="14" height="14" fill="currentColor">
      <circle cx="8" cy="3.6" r="2.2" />
      <path d="M4.4 14 5.6 7.6h4.8L11.6 14h-2L9 9.6 8 14 7 9.6 6.4 14Z" />
    </svg>
  );
}

interface PerformerChipProps {
  value: PerformerGender;
  variant?: "compact" | "full";
  className?: string;
}

/** Status/executante nunca só por cor — glifo + letra + texto (WCAG 2.2 AA). */
export function PerformerChip({ value, variant = "full", className }: PerformerChipProps) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-0.5 text-theme-xs font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-200",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <SilhouetteGlyph value={value} />
      <span aria-hidden>{PERFORMER_LETTER[value]}</span>
      {variant === "full" ? PERFORMER_LABEL[value] : <span className="sr-only">{PERFORMER_LABEL[value]}</span>}
    </span>
  );
}
