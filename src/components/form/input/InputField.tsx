import type React from "react";
import { forwardRef } from "react";

interface InputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "value" | "defaultValue" | "onChange" | "className" | "type"
  > {
  type?:
    | "text"
    | "number"
    | "email"
    | "password"
    | "date"
    | "time"
    | "url"
    | "search"
    | string;
  defaultValue?: string | number;
  /** Controlled value. When provided, `defaultValue` is ignored. */
  value?: string | number;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  className?: string;
  success?: boolean;
  error?: boolean;
  hint?: string; // Optional hint text
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      type = "text",
      placeholder,
      defaultValue,
      value,
      onChange,
      className = "",
      disabled = false,
      readOnly = false,
      success = false,
      error = false,
      hint,
      ...rest
    },
    ref,
  ) => {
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
          ref={ref}
          type={type}
          placeholder={placeholder}
          {...valueProps}
          onChange={onChange}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={error || undefined}
          className={inputClasses}
          {...rest}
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
  },
);

Input.displayName = "Input";

export default Input;
