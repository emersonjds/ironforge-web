"use client";

import Button from "@/components/ui/button/Button";
import type { Video } from "@/entities/video";
import { EyeIcon, PlusIcon } from "@/icons";
import { Card } from "@/shared/ui/card";
import { PerformerChip } from "./performer-chip";

interface CatalogGridProps {
  items: Video[];
  isLoading?: boolean;
  onUse: (video: Video) => void;
  onPreview: (video: Video) => void;
}

export function CatalogGrid({
  items,
  isLoading,
  onUse,
  onPreview,
}: CatalogGridProps) {
  if (isLoading) {
    return (
      <div role="status" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <span className="sr-only">Carregando catálogo…</span>
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-56 animate-pulse rounded-2xl border border-gray-200 bg-gray-50 dark:border-stroke-dark dark:bg-gray-800"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map((video) => (
        <Card
          key={video.id}
          as="article"
          className="flex h-full flex-col overflow-hidden"
        >
          <button
            type="button"
            onClick={() => onPreview(video)}
            aria-label={`Pré-visualizar ${video.title}`}
            className="group relative block w-full focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-500"
          >
            <div className="flex aspect-video items-center justify-center overflow-hidden bg-gray-100 dark:bg-gray-700">
              {video.thumbnailUrl ? (
                // biome-ignore lint/performance/noImgElement: remote thumbnail from an arbitrary host, next/image needs a known domain
                <img
                  src={video.thumbnailUrl}
                  alt=""
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                />
              ) : (
                <span aria-hidden className="text-3xl text-gray-300">
                  ▶
                </span>
              )}
            </div>
            {/* Só aparece no hover: a grade é para escanear, não para poluir. */}
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-gray-900/0 opacity-0 transition group-hover:bg-gray-900/40 group-hover:opacity-100">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-theme-xs font-medium text-gray-800">
                <EyeIcon className="size-4" />
                Pré-visualizar
              </span>
            </span>
            <PerformerChip
              value={video.performerGender}
              className="absolute left-2 top-2"
            />
          </button>
          <div className="flex flex-1 flex-col gap-3 p-4">
            {/* Altura fixa de duas linhas: sem isso, título curto encurta o card
                e os rodapés da grade deixam de alinhar. */}
            <h3
              title={video.title}
              className="line-clamp-2 min-h-10 text-theme-sm font-medium text-gray-800 dark:text-white/90"
            >
              {video.title}
            </h3>
            <Button
              variant="outline"
              size="sm"
              className="mt-auto w-full"
              startIcon={<PlusIcon className="size-4" />}
              onClick={() => onUse(video)}
            >
              Usar no treino
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}
