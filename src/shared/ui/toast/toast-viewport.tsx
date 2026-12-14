"use client";

import { ToastItem } from "./toast-item";
import { useToastStore } from "./toast-store";

export function ToastViewport() {
  const toasts = useToastStore((state) => state.toasts);
  const politeToasts = toasts.filter((toast) => toast.tone !== "error");
  const assertiveToasts = toasts.filter((toast) => toast.tone === "error");

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-99999 flex flex-col items-center gap-2 p-4 sm:inset-x-auto sm:right-4 sm:items-end">
      <div
        role="status"
        aria-live="polite"
        aria-label="Notificações"
        className="flex w-full flex-col gap-2 sm:w-96"
      >
        {politeToasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} />
        ))}
      </div>
      <div
        role="alert"
        aria-live="assertive"
        aria-label="Erros"
        className="flex w-full flex-col gap-2 sm:w-96"
      >
        {assertiveToasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} />
        ))}
      </div>
    </div>
  );
}
