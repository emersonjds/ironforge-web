"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { type QueueItem, useUploadQueueStore } from "@/features/videos";
import { hasActiveUploads } from "@/features/videos/model/queue-reducer";

const CAUSE_LABEL: Record<string, string> = {
  network: "Conexão perdida.",
  upload_not_found: "O arquivo não chegou completo.",
  unknown: "Não foi possível enviar.",
};

function ItemRow({
  item,
  onCancel,
  onRetry,
}: {
  item: QueueItem;
  onCancel: () => void;
  onRetry: (file: File) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isActive =
    item.status === "reserving" ||
    item.status === "uploading" ||
    item.status === "completing";
  const isFailed = item.status === "error" || item.status === "interrupted";

  function handleRetryClick() {
    fileInputRef.current?.click();
  }

  function handleFileChosen(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) onRetry(file);
    e.target.value = "";
  }

  return (
    <li className="border-t border-gray-100 px-4 py-3 first:border-t-0 dark:border-gray-800">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-theme-sm text-gray-700 dark:text-gray-200">
          {item.fileName}
        </p>
        {!isFailed && (
          <button
            type="button"
            onClick={onCancel}
            aria-label={`Cancelar envio de ${item.fileName}`}
            className="relative flex size-6 shrink-0 items-center justify-center rounded-full text-gray-400 after:absolute after:-inset-2.5 after:content-[''] hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700"
          >
            ✕
          </button>
        )}
      </div>

      {item.status === "queued" && (
        <p className="text-theme-xs text-gray-400">Na fila</p>
      )}

      {isActive && (
        <>
          <div
            role="progressbar"
            aria-valuenow={item.progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuetext={`${item.progress} por cento`}
            className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700"
          >
            <div
              className="h-full bg-brand-500 transition-[width] dark:bg-brand-on-dark"
              style={{ width: `${item.progress}%` }}
            />
          </div>
          <p className="mt-1 text-theme-xs text-gray-400">{item.progress}%</p>
        </>
      )}

      {item.status === "error" && (
        <div className="mt-1 flex items-center justify-between gap-2">
          <p className="flex items-center gap-1 text-theme-xs text-error-600 dark:text-error-400">
            <span aria-hidden>(!)</span>{" "}
            {item.errorMessage ?? CAUSE_LABEL[item.errorCause ?? "unknown"]}
          </p>
          <button
            type="button"
            onClick={handleRetryClick}
            className="shrink-0 text-theme-xs font-medium text-brand-500 hover:underline dark:text-brand-accent"
          >
            Reenviar
          </button>
        </div>
      )}

      {item.status === "interrupted" && (
        <div className="mt-1 flex items-center justify-between gap-2">
          <p className="text-theme-xs text-warning-700 dark:text-warning-400">
            Envio interrompido. Seus dados foram salvos.
          </p>
          <button
            type="button"
            onClick={handleRetryClick}
            className="shrink-0 text-theme-xs font-medium text-brand-500 hover:underline dark:text-brand-accent"
          >
            Reenviar
          </button>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/quicktime"
        className="hidden"
        onChange={handleFileChosen}
      />
    </li>
  );
}

export function UploadTray() {
  const items = useUploadQueueStore((s) => s.items);
  const cancel = useUploadQueueStore((s) => s.cancel);
  const retry = useUploadQueueStore((s) => s.retry);
  const dismiss = useUploadQueueStore((s) => s.dismiss);
  const [collapsed, setCollapsed] = useState(false);
  const queryClient = useQueryClient();
  const prevStatuses = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    items.forEach((item) => {
      const prev = prevStatuses.current.get(item.id);
      if (prev !== "done" && item.status === "done") {
        queryClient.invalidateQueries({ queryKey: ["videos"] });
        if (item.exerciseId)
          queryClient.invalidateQueries({
            queryKey: ["exercise-demos", item.exerciseId],
          });
      }
      prevStatuses.current.set(item.id, item.status);
    });
  }, [items, queryClient]);

  useEffect(() => {
    if (items.length === 0 || items.some((i) => i.status !== "done")) return;
    const timer = setTimeout(() => items.forEach((i) => dismiss(i.id)), 5000);
    return () => clearTimeout(timer);
  }, [items, dismiss]);

  useEffect(() => {
    if (!hasActiveUploads(items)) return;
    function handler(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [items]);

  if (items.length === 0) return null;

  function handleCancel(item: QueueItem) {
    if (
      item.progress > 50 &&
      typeof window !== "undefined" &&
      !window.confirm("Cancelar este envio descarta o progresso. Continuar?")
    ) {
      return;
    }
    cancel(item.id);
  }

  const activeCount = items.filter((i) => i.status !== "done").length;
  const current = items.find((i) => i.status === "uploading");

  return (
    <aside
      aria-label="Envios em andamento"
      className="fixed bottom-4 right-4 z-9 w-80 max-w-[calc(100vw-2rem)] scroll-mb-24 rounded-xl border border-gray-200 bg-white shadow-theme-lg dark:border-stroke-dark dark:bg-gray-900 dark:shadow-modal-dark"
    >
      <div className="flex items-center justify-between px-4 py-3">
        <p className="text-theme-sm font-medium text-gray-800 dark:text-white/90">
          {collapsed
            ? `⬆ ${activeCount} enviando${current ? ` · ${current.progress}%` : ""}`
            : `Enviando ${items.length - activeCount} de ${items.length}`}
        </p>
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-label={
            collapsed
              ? "Expandir bandeja de envios"
              : "Recolher bandeja de envios"
          }
          className="relative flex size-6 items-center justify-center rounded-full text-gray-400 after:absolute after:-inset-2.5 after:content-[''] hover:bg-gray-100 dark:hover:bg-gray-800"
        >
          {collapsed ? "⌃" : "⌄"}
        </button>
      </div>
      {!collapsed && (
        <ul>
          {items.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              onCancel={() => handleCancel(item)}
              onRetry={(file) => retry(item.id, file)}
            />
          ))}
        </ul>
      )}
    </aside>
  );
}
