"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { Video } from "@/entities/video";
import { VIDEO_STATUS_LABEL, VIDEO_SOURCE_LABEL } from "@/entities/video";
import { Card } from "@/shared/ui/card";
import { PerformerChip } from "./performer-chip";

const STATUS_CLS: Record<Video["status"], string> = {
  ready: "bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-accent",
  processing: "bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-400",
  pending: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
  error: "bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-400",
};

function duration(seconds: number | null): string {
  if (seconds === null) return "—";
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

interface RowMenuProps {
  video: Video;
  onEdit: () => void;
  onLink: () => void;
  onDelete: () => void;
  onPreview: () => void;
}

function RowMenu({ video, onEdit, onLink, onDelete, onPreview }: RowMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const isOwn = video.coachId !== null;

  useEffect(() => {
    if (!isOpen) return;
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setIsOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [isOpen]);

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      setIsOpen(false);
      triggerRef.current?.focus();
    }
  }

  function run(action: () => void) {
    setIsOpen(false);
    action();
  }

  return (
    <div ref={menuRef} className="relative" onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`Ações para ${video.title}`}
        className="flex size-8 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-gray-500 dark:hover:bg-gray-800 dark:hover:text-gray-300"
      >
        <svg aria-hidden="true" className="size-4" fill="currentColor" viewBox="0 0 20 20">
          <circle cx="10" cy="4" r="1.5" />
          <circle cx="10" cy="10" r="1.5" />
          <circle cx="10" cy="16" r="1.5" />
        </svg>
      </button>
      {isOpen && (
        <div
          role="menu"
          aria-label={`Ações para ${video.title}`}
          className="absolute right-0 z-10 mt-1 w-52 rounded-xl border border-gray-200 bg-white py-1 shadow-lg dark:border-stroke-dark dark:bg-gray-900"
        >
          <button type="button" role="menuitem" onClick={() => run(onPreview)} className="flex w-full px-4 py-2 text-left text-theme-sm text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800">
            Assistir
          </button>
          <button type="button" role="menuitem" onClick={() => run(onLink)} className="flex w-full px-4 py-2 text-left text-theme-sm text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800">
            Vincular a exercício
          </button>
          {isOwn && (
            <>
              <button type="button" role="menuitem" onClick={() => run(onEdit)} className="flex w-full px-4 py-2 text-left text-theme-sm text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800">
                Editar
              </button>
              <div className="my-1 border-t border-gray-100 dark:border-gray-800" />
              <button type="button" role="menuitem" onClick={() => run(onDelete)} className="flex w-full px-4 py-2 text-left text-theme-sm text-error-600 hover:bg-error-50 dark:text-error-400 dark:hover:bg-error-500/10">
                Excluir
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

const COLS = ["", "Miniatura", "Título", "Executante", "Origem", "Status", "Ações"];

export interface VideosTableProps {
  items: Video[];
  isLoading?: boolean;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onEdit: (video: Video) => void;
  onLink: (video: Video) => void;
  onDelete: (video: Video) => void;
  onPreview: (video: Video) => void;
}

export function VideosTable({
  items,
  isLoading,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onEdit,
  onLink,
  onDelete,
  onPreview,
}: VideosTableProps) {
  const headerCheckboxRef = useRef<HTMLInputElement>(null);
  const allSelected = items.length > 0 && items.every((v) => selectedIds.has(v.id));
  const someSelected = items.some((v) => selectedIds.has(v.id));

  useEffect(() => {
    if (headerCheckboxRef.current) {
      headerCheckboxRef.current.indeterminate = someSelected && !allSelected;
    }
  }, [someSelected, allSelected]);

  return (
    <Card className="overflow-x-auto rounded-xl">
      <table className="min-w-full text-left" aria-busy={isLoading ? true : undefined} aria-rowcount={items.length}>
        <caption className="sr-only">Biblioteca de vídeos</caption>
        <thead>
          <tr className="border-b border-gray-200 dark:border-stroke-dark">
            {COLS.map((c, i) => (
              <th key={c || i} scope="col" className="px-4 py-3 text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                {i === 0 ? (
                  <>
                    <input
                      ref={headerCheckboxRef}
                      type="checkbox"
                      checked={allSelected}
                      onChange={onToggleSelectAll}
                      aria-label="Selecionar todos os vídeos"
                      className="size-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500/30"
                    />
                  </>
                ) : c === "Ações" ? (
                  <span className="sr-only">Ações</span>
                ) : (
                  c
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={`sk-${i}`} className="h-16">
                  {COLS.map((c, j) => (
                    <td key={c || j} className="px-4 py-4">
                      <div className="h-4 w-20 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
                    </td>
                  ))}
                </tr>
              ))
            : items.map((video, index) => (
                <tr key={video.id} aria-rowindex={index + 1} className="h-16 hover:bg-gray-50 dark:hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <label className="sr-only" htmlFor={`select-${video.id}`}>
                      Selecionar {video.title}
                    </label>
                    <input
                      id={`select-${video.id}`}
                      type="checkbox"
                      checked={selectedIds.has(video.id)}
                      onChange={() => onToggleSelect(video.id)}
                      className="size-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500/30"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex h-[54px] w-24 items-center justify-center overflow-hidden rounded-lg bg-gray-100 dark:bg-gray-700">
                      {video.thumbnailUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={video.thumbnailUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <span aria-hidden className="text-lg text-gray-300">▶</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => onPreview(video)}
                      className="text-left text-theme-sm font-medium text-brand-500 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-brand-accent"
                    >
                      {video.title}
                    </button>
                    {video.coachId === null && (
                      <span className="ml-2 inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-theme-xs font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                        Catálogo
                      </span>
                    )}
                    {video.status === "error" && (
                      <p className="mt-1 flex items-center gap-1 text-theme-xs text-error-600 dark:text-error-400">
                        <span aria-hidden>(!)</span> {video.errorReason ?? "Falha no envio."}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <PerformerChip value={video.performerGender} variant="compact" />
                  </td>
                  <td className="px-4 py-3 text-theme-sm text-gray-600 dark:text-gray-300">
                    {VIDEO_SOURCE_LABEL[video.source]} · {duration(video.durationSeconds)}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-theme-xs font-medium ${STATUS_CLS[video.status]}`}>
                      {video.status === "error" ? <span aria-hidden>(!)</span> : null}
                      {VIDEO_STATUS_LABEL[video.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <RowMenu
                      video={video}
                      onEdit={() => onEdit(video)}
                      onLink={() => onLink(video)}
                      onDelete={() => onDelete(video)}
                      onPreview={() => onPreview(video)}
                    />
                  </td>
                </tr>
              ))}
        </tbody>
      </table>
    </Card>
  );
}
