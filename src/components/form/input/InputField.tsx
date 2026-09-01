import React, { FC } from "react";

interface InputProps {
  type?: "text" | "number" | "email" | "password" | "date" | "time" | string;
  id?: string;
  name?: string;
  placeholder?: string;
  defaultValue?: string | number;
  /** Controlled value. When provided, `defaultValue` is ignored. */
  value?: string | number;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  className?: string;
  min?: string;
  max?: string;
  step?: number;
  disabled?: boolean;
  /** Read-only field (e.g. a value the user can copy but not edit). Keeps normal styling, unlike `disabled`. */
  readOnly?: boolean;
  success?: boolean;
  error?: boolean;
  hint?: string; // Optional hint text
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  "aria-describedby"?: string;
  "aria-labelledby"?: string;
  "aria-label"?: string;
}

const Input: FC<InputProps> = ({
  type = "text",
  id,
  name,
  placeholder,
  defaultValue,
  value,
  onChange,
  className = "",
  min,
  max,
  step,
  disabled = false,
  readOnly = false,
  success = false,
  error = false,
  hint,
  inputMode,
  "aria-describedby": ariaDescribedBy,
  "aria-labelledby": ariaLabelledBy,
  "aria-label": ariaLabel,
}) => {
  const isControlled = value !== undefined;
  const valueProps = isControlled ? { value } : { defaultValue };
  // Determine input styles based on state (disabled, success, error)
  // Largura vem do consumidor quando ele passa uma classe `w-`; caso contrário
  // ocupa a linha, que é o comportamento esperado dentro de formulário.
  let inputClasses = `h-11 ${className.includes("w-") ? "" : "w-full"} rounded-lg border appearance-none px-4 py-2.5 text-base shadow-theme-xs sm:text-sm placeholder:text-gray-400 focus:outline-hidden focus:ring-3 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 ${className}`;

  // Add styles for the different states
  if (disabled) {
    inputClasses += ` text-gray-500 border-gray-300 cursor-not-allowed dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700`;
  } else if (error) {
    inputClasses += ` text-error-800 border-error-500 focus:ring-3 focus:ring-error-500/10  dark:text-error-400 dark:border-error-500`;
  } else if (success) {
    inputClasses += ` text-success-500 border-success-400 focus:ring-success-500/10 focus:border-success-300  dark:text-success-400 dark:border-success-500`;
  } else {
    inputClasses += ` bg-transparent text-gray-800 border-gray-300 focus:border-brand-300 focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:focus:border-brand-800`;
  }

  return (
    <div className="relative">
      <input
        type={type}
        id={id}
        name={name}
        placeholder={placeholder}
        {...valueProps}
        onChange={onChange}
        min={min}
        max={max}
        step={step}
        inputMode={inputMode}
        aria-invalid={error || undefined}
        disabled={disabled}
        readOnly={readOnly}
        aria-describedby={ariaDescribedBy}
        aria-labelledby={ariaLabelledBy}
        aria-label={ariaLabel}
        className={inputClasses}
      />

      {/* Optional Hint Text */}
      {hint && (
        <p
          className={`mt-1.5 text-xs ${
            error
              ? "text-error-500"
              : success
              ? "text-success-500"
              : "text-gray-500"
          }`}
        >
          {hint}
        </p>
      )}
    </div>
  );
};

export default Input;
