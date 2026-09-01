"use client";

import type { Video } from "@/entities/video";
import { Card } from "@/shared/ui/card";
import Button from "@/components/ui/button/Button";
import { PerformerChip } from "./performer-chip";

interface CatalogGridProps {
  items: Video[];
  isLoading?: boolean;
  onUse: (video: Video) => void;
  onPreview: (video: Video) => void;
}

export function CatalogGrid({ items, isLoading, onUse, onPreview }: CatalogGridProps) {
  if (isLoading) {
    return (
      <div role="status" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <span className="sr-only">Carregando catálogo…</span>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-56 animate-pulse rounded-2xl border border-gray-200 bg-gray-50 dark:border-stroke-dark dark:bg-gray-800" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map((video) => (
        <Card key={video.id} as="article" className="flex h-full flex-col overflow-hidden">
          <button
            type="button"
            onClick={() => onPreview(video)}
            aria-label={`Pré-visualizar ${video.title}`}
            className="block w-full"
          >
            <div className="flex aspect-video items-center justify-center bg-gray-100 dark:bg-gray-700">
              {video.thumbnailUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={video.thumbnailUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <span aria-hidden className="text-3xl text-gray-300">▶</span>
              )}
            </div>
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
            <div className="mt-auto flex flex-col gap-2">
              <PerformerChip value={video.performerGender} className="self-start" />
              <Button variant="outline" size="sm" className="w-full" onClick={() => onUse(video)}>
                Usar no treino
              </Button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
