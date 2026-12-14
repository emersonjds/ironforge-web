"use client";

import { useEffect, useRef } from "react";
import { type Toast, useToastStore } from "./toast-store";

const TONE_CONTAINER_CLASSES: Record<Toast["tone"], string> = {
  success:
    "border-success-500 bg-success-50 dark:border-success-500/30 dark:bg-success-500/15",
  error:
    "border-error-500 bg-error-50 dark:border-error-500/30 dark:bg-error-500/15",
  warning:
    "border-warning-500 bg-warning-50 dark:border-warning-500/30 dark:bg-warning-500/15",
  info: "border-blue-light-500 bg-blue-light-50 dark:border-blue-light-500/30 dark:bg-blue-light-500/15",
};

type ToastItemProps = {
  toast: Toast;
};

export function ToastItem({ toast }: ToastItemProps) {
  const dismiss = useToastStore((state) => state.dismiss);
  const remainingRef = useRef(toast.duration);
  const startedAtRef = useRef(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  useEffect(() => {
    startedAtRef.current = Date.now();
    timeoutRef.current = setTimeout(
      () => dismiss(toast.id),
      remainingRef.current,
    );
    return () => clearTimeout(timeoutRef.current);
  }, [dismiss, toast.id]);

  const pause = () => {
    if (timeoutRef.current === undefined) return;

    clearTimeout(timeoutRef.current);
    timeoutRef.current = undefined;
    remainingRef.current -= Date.now() - startedAtRef.current;
  };

  const resume = () => {
    if (timeoutRef.current !== undefined) return;

    startedAtRef.current = Date.now();
    timeoutRef.current = setTimeout(
      () => dismiss(toast.id),
      remainingRef.current,
    );
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: hover and focus pause the auto-dismiss timer (WCAG 2.2.1)
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: same pause handlers, no activation
    <div
      className={`pointer-events-auto flex w-full items-start justify-between gap-3 rounded-xl border p-4 shadow-theme-lg ${TONE_CONTAINER_CLASSES[toast.tone]}`}
      onMouseEnter={pause}
      onMouseLeave={resume}
      onFocus={pause}
      onBlur={resume}
    >
      <p className="text-theme-sm text-gray-800 dark:text-white/90">
        {toast.message}
      </p>
      <button
        type="button"
        onClick={() => dismiss(toast.id)}
        aria-label="Fechar aviso"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-white"
      >
        <svg
          aria-hidden="true"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M6.04289 16.5418C5.65237 16.9323 5.65237 17.5655 6.04289 17.956C6.43342 18.3465 7.06658 18.3465 7.45711 17.956L11.9987 13.4144L16.5408 17.9565C16.9313 18.347 17.5645 18.347 17.955 17.9565C18.3455 17.566 18.3455 16.9328 17.955 16.5423L13.4129 12.0002L17.955 7.45808C18.3455 7.06756 18.3455 6.43439 17.955 6.04387C17.5645 5.65335 16.9313 5.65335 16.5408 6.04387L11.9987 10.586L7.45711 6.04439C7.06658 5.65386 6.43342 5.65386 6.04289 6.04439C5.65237 6.43491 5.65237 7.06808 6.04289 7.4586L10.5845 12.0002L6.04289 16.5418Z"
            fill="currentColor"
          />
        </svg>
      </button>
    </div>
  );
}
