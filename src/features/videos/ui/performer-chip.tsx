import { PERFORMER_LABEL, type PerformerGender } from "@/entities/video";
import Badge from "@/components/ui/badge/Badge";

interface PerformerChipProps {
  value: PerformerGender;
  className?: string;
}

/** Cor nunca é o único sinal: o rótulo diz o executante por extenso. */
const COLOR: Record<PerformerGender, "info" | "primary" | "light"> = {
  male: "info",
  female: "primary",
  all: "light",
};

export function PerformerChip({ value, className }: PerformerChipProps) {
  return (
    <Badge size="sm" color={COLOR[value]} className={className}>
      {PERFORMER_LABEL[value]}
    </Badge>
  );
}
