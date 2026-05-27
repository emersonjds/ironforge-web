"use client";

import { useState } from "react";

type VideoStatus = "ready" | "processing" | "error";
type Performer = "A" | "B" | "todos";
type DemoVideo = { id: string; title: string; status: VideoStatus; performer: Performer; duration: string };

const VIDEOS: DemoVideo[] = [
  { id: "v1", title: "Agachamento livre — técnica", status: "ready", performer: "A", duration: "0:48" },
  { id: "v2", title: "Levantamento terra — setup", status: "ready", performer: "B", duration: "1:12" },
  { id: "v3", title: "Supino reto — pegada", status: "processing", performer: "todos", duration: "—" },
  { id: "v4", title: "Remada curvada — dorsal", status: "ready", performer: "A", duration: "0:55" },
  { id: "v5", title: "Desenvolvimento militar", status: "error", performer: "B", duration: "—" },
];

const STATUS: Record<VideoStatus, { label: string; cls: string }> = {
  ready: { label: "Pronto", cls: "bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-400" },
  processing: { label: "Processando", cls: "bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-400" },
  error: { label: "Erro", cls: "bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-400" },
};

export function VideoLibrary() {
  const [performer, setPerformer] = useState<Performer | "all">("all");
  const list = performer === "all" ? VIDEOS : VIDEOS.filter((v) => v.performer === performer);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">Biblioteca de vídeos</h1>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
            Suba demonstrações por exercício; entrega por executante (silhueta A/B/todos).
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

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar por executante">
        {(["all", "A", "B", "todos"] as const).map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={performer === p}
            onClick={() => setPerformer(p)}
            className={performer === p
              ? "rounded-full bg-brand-500 px-3 py-1.5 text-theme-sm font-medium text-white"
              : "rounded-full border border-gray-200 bg-white px-3 py-1.5 text-theme-sm font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"}
          >
            {p === "all" ? "Todos os vídeos" : p === "todos" ? "Universal" : `Silhueta ${p}`}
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
                <span className="text-theme-xs text-gray-400">{v.duration}</span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-theme-xs font-medium ${STATUS[v.status].cls}`}>
                  {STATUS[v.status].label}
                </span>
                <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-theme-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                  {v.performer === "todos" ? "Universal" : `Silhueta ${v.performer}`}
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
