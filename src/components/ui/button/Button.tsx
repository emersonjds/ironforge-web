import Link from "next/link";
import type React from "react";
import type { ReactNode } from "react";

interface ButtonProps {
  children: ReactNode; // Button text or content
  size?: "sm" | "md"; // Button size
  variant?: "primary" | "outline" | "destructive"; // Button variant
  startIcon?: ReactNode; // Icon before the text
  endIcon?: ReactNode; // Icon after the text
  onClick?: () => void; // Click handler
  disabled?: boolean; // Disabled state
  className?: string; // Disabled state
  href?: string; // When set, renders as a Link instead of a button
  /** HTML button type, ignored when href is set. Defaults to the native "submit" to keep existing forms working. */
  type?: "button" | "submit";
  /** Announces a pending async action to assistive tech. */
  "aria-busy"?: boolean;
}

const Button: React.FC<ButtonProps> = ({
  children,
  size = "md",
  variant = "primary",
  startIcon,
  endIcon,
  onClick,
  className = "",
  disabled = false,
  href,
  type = "submit",
  "aria-busy": ariaBusy,
}) => {
  // Size Classes
  const sizeClasses = {
    sm: "px-4 py-3 text-sm",
    md: "px-5 py-3.5 text-sm",
  };

  // Variant Classes
  const variantClasses = {
    // Light: brand fill + white text. Dark: inverted — light forest fill + dark text (AA 6.14:1).
    // Disabled uses lighter fill (light) or faded fill (dark) + JS opacity-50 for clear "off" state.
    primary:
      "bg-brand-500 text-white shadow-theme-xs hover:bg-brand-600 disabled:bg-brand-300 " +
      "dark:bg-brand-on-dark dark:text-brand-on-dark-text dark:hover:bg-brand-on-dark-hover " +
      "dark:disabled:bg-brand-accent/30 dark:disabled:text-brand-on-dark-text/60",
    // Outline dark: visible ring (stroke-dark) + light text + subtle hover. Disabled = opacity-50 via JS.
    outline:
      "bg-white text-gray-700 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 " +
      "dark:bg-gray-800 dark:text-gray-300 dark:ring-stroke-dark dark:hover:bg-white/[0.04] dark:hover:text-white/90",
    // error-600 in both themes: white on error-500 fails AA (3.6:1), on error-600 it passes (4.98:1).
    destructive:
      "min-h-11 bg-error-600 text-white shadow-theme-xs hover:bg-error-700 " +
      "focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-error-500/30 " +
      "dark:focus-visible:ring-error-400/50",
  };

  const classes = `inline-flex items-center justify-center font-medium gap-2 rounded-lg transition ${className} ${
    sizeClasses[size]
  } ${variantClasses[variant]} ${disabled ? "cursor-not-allowed opacity-50" : ""}`;

  const content = (
    <>
      {startIcon && <span className="flex items-center">{startIcon}</span>}
      {children}
      {endIcon && <span className="flex items-center">{endIcon}</span>}
    </>
  );

  if (href && !disabled) {
    return (
      <Link href={href} className={classes}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      className={classes}
      onClick={onClick}
      disabled={disabled}
      aria-disabled={disabled}
      aria-busy={ariaBusy}
    >
      {content}
    </button>
  );
};

export default Button;
