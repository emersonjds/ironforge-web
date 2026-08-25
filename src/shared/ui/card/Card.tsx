import type { ComponentPropsWithoutRef, ElementType } from "react";

type CardVariant = "default" | "alert";

type CardOwnProps<E extends ElementType = "div"> = {
  /** HTML element to render — semantic choice; default "div". */
  as?: E;
  /** Visual variant: default surface or alert (error) surface. */
  variant?: CardVariant;
};

type CardProps<E extends ElementType = "div"> = CardOwnProps<E> &
  Omit<ComponentPropsWithoutRef<E>, keyof CardOwnProps<E>>;

const VARIANT_CLS: Record<CardVariant, string> = {
  // default: visible border (stroke-dark) + gray-800 surface in dark.
  // Elevation comes from the border, not fill contrast (per design-system.md).
  default:
    "rounded-2xl border border-gray-200 bg-white dark:border-stroke-dark dark:bg-gray-800",
  // alert: error tint — error-200 border light, error-500/30 border dark (AA safe over error-500/10).
  alert:
    "rounded-xl border border-error-200 bg-error-50 dark:border-error-500/30 dark:bg-error-500/10",
};

/**
 * Card — polymorphic surface primitive for IronForge panels.
 *
 * Usage:
 *   <Card className="p-5">…</Card>
 *   <Card as="section" aria-labelledby="heading">…</Card>
 *   <Card variant="alert" role="alert">…</Card>
 *
 * Accessibility: add `role="alert"` + `aria-live="assertive"` when `variant="alert"` is used
 * for dynamic error messages. Static error surfaces do not need aria-live.
 */
export function Card<E extends ElementType = "div">({
  as,
  variant = "default",
  className,
  ...rest
}: CardProps<E>) {
  const Tag = as ?? "div";
  return (
    <Tag
      className={[VARIANT_CLS[variant], className].filter(Boolean).join(" ")}
      {...rest}
    />
  );
}
