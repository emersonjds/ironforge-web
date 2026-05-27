"use client";

import { useState } from "react";
import { useVideos } from "../api/use-videos";
import { PERFORMER_LABEL, VIDEO_STATUS_LABEL, type Video } from "@/entities/video";

const STATUS_CLS: Record<Video["status"], string> = {
  ready: "bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-400",
  processing: "bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-400",
  pending: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
  error: "bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-400",
};

function duration(seconds: number | null): string {
  if (seconds === null) return "—";
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

type Filter = "todos" | Video["performerGender"];
const FILTERS: { key: Filter; label: string }[] = [
  { key: "todos", label: "Todos os vídeos" },
  { key: "male", label: "Masculino" },
  { key: "female", label: "Feminino" },
  { key: "all", label: "Universal" },
];

export function VideoLibrary() {
  const { data, isLoading, isError, refetch } = useVideos();
  const [filter, setFilter] = useState<Filter>("todos");
  const items = data?.items ?? [];
  const list = filter === "todos" ? items : items.filter((v) => v.performerGender === filter);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">Biblioteca de vídeos</h1>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
            Suba demonstrações por exercício; entrega por executante (masculino/feminino/universal).
          </p>
        </div>
        <button type="button" className="rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white hover:bg-brand-600">
          + Enviar vídeo
        </button>
      </header>

      <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center dark:border-gray-700 dark:bg-white/[0.02]">
        <p className="text-theme-sm font-medium text-gray-700 dark:text-gray-200">Arraste um vídeo aqui para enviar</p>
        <p className="mt-1 text-theme-xs text-gray-500">Upload direto e seguro (pre-signed URL) · transcodificação automática para HLS</p>
      </div>

      {isError ? (
        <div role="alert" className="rounded-xl border border-error-200 bg-error-50 p-6 text-center dark:border-error-500/30 dark:bg-error-500/10">
          <p className="text-theme-sm text-error-600 dark:text-error-400">Não foi possível carregar seus vídeos.</p>
          <button type="button" onClick={() => refetch()} className="mt-3 rounded-lg bg-brand-500 px-4 py-2 text-theme-sm font-medium text-white hover:bg-brand-600">
            Tentar de novo
          </button>
        </div>
      ) : isLoading ? (
        <div role="status" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <span className="sr-only">Carregando vídeos…</span>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-56 animate-pulse rounded-2xl border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/[0.03]" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center dark:border-gray-800 dark:bg-white/[0.03]">
          <p className="text-theme-sm font-medium text-gray-800 dark:text-white/90">Nenhum vídeo ainda</p>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">Envie sua primeira demonstração de exercício.</p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar por executante">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                aria-pressed={filter === f.key}
                onClick={() => setFilter(f.key)}
                className={filter === f.key
                  ? "rounded-full bg-brand-500 px-3 py-1.5 text-theme-sm font-medium text-white"
                  : "rounded-full border border-gray-200 bg-white px-3 py-1.5 text-theme-sm font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((v) => (
              <article key={v.id} className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
                <div className="flex aspect-video items-center justify-center bg-gray-100 dark:bg-gray-800">
                  <span aria-hidden className="text-3xl text-gray-300">▶</span>
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-theme-sm font-medium text-gray-800 dark:text-white/90">{v.title}</h2>
                    <span className="text-theme-xs text-gray-400">{duration(v.durationSeconds)}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-theme-xs font-medium ${STATUS_CLS[v.status]}`}>
                      {VIDEO_STATUS_LABEL[v.status]}
                    </span>
                    <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-theme-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                      {PERFORMER_LABEL[v.performerGender]}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
