import type { PerformerGender } from "@/entities/video";
import Radio from "@/components/form/input/Radio";
import { PerformerChip } from "./performer-chip";
import { HelpDisclosure } from "./help-disclosure";

const OPTIONS: PerformerGender[] = ["male", "female", "all"];

interface PerformerFieldProps {
  value: PerformerGender;
  onChange: (value: PerformerGender) => void;
  name: string;
}

export function PerformerField({ value, onChange, name }: PerformerFieldProps) {
  return (
    <fieldset>
      <legend className="mb-1.5 flex items-center gap-1.5 text-theme-sm font-medium text-gray-700 dark:text-gray-300">
        Executante
        <HelpDisclosure text="Ajuda o aluno a ver a execução em um corpo parecido com o dele. Não define para quem é o exercício." />
      </legend>
      <div className="flex flex-wrap gap-2">
        {OPTIONS.map((option) => (
          <Radio
            key={option}
            id={`${name}-${option}`}
            name={name}
            value={option}
            checked={value === option}
            onChange={(v) => onChange(v as PerformerGender)}
            className={[
              "cursor-pointer rounded-full border px-1 py-1 transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-brand-500",
              value === option
                ? "border-brand-500 bg-brand-50 dark:border-brand-accent dark:bg-brand-500/15"
                : "border-gray-200 hover:bg-gray-50 dark:border-stroke-dark dark:hover:bg-white/[0.04]",
            ].join(" ")}
          >
            <PerformerChip value={option} />
          </Radio>
        ))}
      </div>
    </fieldset>
  );
}
