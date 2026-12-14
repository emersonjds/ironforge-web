import type { ReactNode } from "react";

type InlineErrorProps = {
  children: ReactNode;
};

export function InlineError({ children }: InlineErrorProps) {
  return (
    <p
      role="alert"
      className="mt-4 text-theme-sm text-error-600 dark:text-error-400"
    >
      {children}
    </p>
  );
}
