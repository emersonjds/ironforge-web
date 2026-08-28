"use client";

import { useEffect, useMemo, useState } from "react";
import { useVideos } from "../api/use-videos";
import type { PerformerGender, Video, VideoSource, VideoStatus } from "@/entities/video";
import { extractYoutubeVideoId } from "@/entities/video";
import { Card } from "@/shared/ui/card";
import { VideosTable } from "./videos-table";
import { CatalogGrid } from "./catalog-grid";
import { AddVideoSheet } from "./add-video-sheet";
import { EditVideoModal } from "./edit-video-modal";
import { DeleteVideoDialog } from "./delete-video-dialog";
import { LinkVideoModal } from "./link-video-modal";
import { BulkLinkModal } from "./bulk-link-modal";
import { VideoPreviewModal } from "./video-preview-modal";

type Tab = "mine" | "catalog";

function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOnline(navigator.onLine);
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);
  return online;
}

export function VideoLibrary() {
  const [tab, setTab] = useState<Tab>("mine");
  const [search, setSearch] = useState("");
  const [performerFilter, setPerformerFilter] = useState<PerformerGender | "">("");
  const [statusFilter, setStatusFilter] = useState<VideoStatus | "">("");
  const [sourceFilter, setSourceFilter] = useState<VideoSource | "">("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [pastedUrl, setPastedUrl] = useState<string | undefined>(undefined);
  const [editTarget, setEditTarget] = useState<Video | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Video | null>(null);
  const [linkTarget, setLinkTarget] = useState<Video | null>(null);
  const [bulkLinkVideos, setBulkLinkVideos] = useState<Video[]>([]);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const isOnline = useOnlineStatus();

  const { data, isLoading, isError, refetch } = useVideos({
    search: search.trim() || undefined,
    performerGender: performerFilter || undefined,
    status: statusFilter || undefined,
    source: sourceFilter || undefined,
  });

  const allItems = useMemo(() => data?.items ?? [], [data]);
  const mineItems = useMemo(() => allItems.filter((v) => v.coachId !== null), [allItems]);
  const catalogItems = useMemo(() => allItems.filter((v) => v.coachId === null), [allItems]);
  const visibleItems = tab === "mine" ? mineItems : catalogItems;
  const hasAnyFilter = Boolean(search.trim() || performerFilter || statusFilter || sourceFilter);
  const isTrulyEmpty = !isLoading && !isError && allItems.length === 0 && !hasAnyFilter;

  // "Colar é global": URL do YouTube colada em qualquer ponto da rota abre o sheet preenchido.
  useEffect(() => {
    function handlePaste(event: ClipboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA"].includes(target.tagName)) return;
      const text = event.clipboardData?.getData("text");
      if (text && extractYoutubeVideoId(text)) {
        setPastedUrl(text);
        setIsAddOpen(true);
      }
    }
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, []);

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    setSelectedIds((prev) =>
      visibleItems.every((v) => prev.has(v.id)) ? new Set() : new Set(visibleItems.map((v) => v.id)),
    );
  }

  function clearFilters() {
    setSearch("");
    setPerformerFilter("");
    setStatusFilter("");
    setSourceFilter("");
  }

  function closeAddSheet() {
    setIsAddOpen(false);
    setPastedUrl(undefined);
  }

  const selectedVideos = allItems.filter((v) => selectedIds.has(v.id));

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">Biblioteca de vídeos</h1>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
            Demonstrações que seus alunos veem dentro do treino.
          </p>
        </div>
        <button type="button" onClick={() => setIsAddOpen(true)} className="btn-primary px-4 py-2.5 text-theme-sm">
          + Adicionar vídeo
        </button>
      </header>

      {!isOnline && (
        <div role="status" className="rounded-lg border border-warning-200 bg-warning-50 px-4 py-2.5 text-theme-sm text-warning-700 dark:border-warning-500/30 dark:bg-warning-500/10 dark:text-warning-400">
          Você está sem conexão. Os envios continuam quando a conexão voltar.
        </div>
      )}

      <AddVideoSheet isOpen={isAddOpen} onClose={closeAddSheet} initialUrl={pastedUrl} />
      <EditVideoModal video={editTarget} onClose={() => setEditTarget(null)} />
      <DeleteVideoDialog video={deleteTarget} onClose={() => setDeleteTarget(null)} />
      <LinkVideoModal video={linkTarget} onClose={() => setLinkTarget(null)} />
      <BulkLinkModal
        videos={bulkLinkVideos}
        onClose={() => setBulkLinkVideos([])}
        onDone={() => {
          setBulkLinkVideos([]);
          setSelectedIds(new Set());
        }}
      />
      <VideoPreviewModal videoId={previewId} onClose={() => setPreviewId(null)} />

      {isError ? (
        <Card variant="alert" role="alert" className="p-6 text-center">
          <p className="text-theme-sm text-error-600 dark:text-error-400">Não foi possível carregar seus vídeos.</p>
          <button type="button" onClick={() => refetch()} className="btn-primary mt-3 px-4 py-2 text-theme-sm">
            Tentar de novo
          </button>
        </Card>
      ) : isTrulyEmpty ? (
        <Card className="p-10 text-center">
          <p className="text-theme-sm font-medium text-gray-800 dark:text-white/90">Sua biblioteca começa com um link</p>
          <p className="mx-auto mt-1 max-w-md text-theme-sm text-gray-500 dark:text-gray-400">
            Cole o link de um vídeo do YouTube (5 segundos) ou grave sua própria execução — é o que diferencia o seu
            trabalho.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={() => setIsAddOpen(true)} className="btn-primary px-4 py-2.5 text-theme-sm">
              + Adicionar vídeo
            </button>
            <button type="button" onClick={() => setTab("catalog")} className="btn-outline px-4 py-2.5 text-theme-sm">
              Ver o catálogo
            </button>
          </div>
        </Card>
      ) : (
        <>
          <div role="tablist" aria-label="Origem dos vídeos" className="inline-flex rounded-lg border border-gray-200 p-1 dark:border-stroke-dark">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "mine"}
              onClick={() => setTab("mine")}
              className={`rounded-md px-3 py-1.5 text-theme-sm font-medium ${
                tab === "mine" ? "bg-brand-500 text-white dark:bg-brand-on-dark dark:text-brand-on-dark-text" : "text-gray-600 dark:text-gray-300"
              }`}
            >
              Meus vídeos ({mineItems.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "catalog"}
              onClick={() => setTab("catalog")}
              className={`rounded-md px-3 py-1.5 text-theme-sm font-medium ${
                tab === "catalog" ? "bg-brand-500 text-white dark:bg-brand-on-dark dark:text-brand-on-dark-text" : "text-gray-600 dark:text-gray-300"
              }`}
            >
              Catálogo IronForge ({catalogItems.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="video-search">
              Buscar por título
            </label>
            <input
              id="video-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por título…"
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-base text-gray-800 placeholder:text-gray-400 sm:w-64 sm:text-theme-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
            />
            <select
              aria-label="Filtrar por executante"
              value={performerFilter}
              onChange={(e) => setPerformerFilter(e.target.value as PerformerGender | "")}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-theme-sm text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
            >
              <option value="">Executante</option>
              <option value="male">Silhueta A</option>
              <option value="female">Silhueta B</option>
              <option value="all">Ambos</option>
            </select>
            {tab === "mine" && (
              <>
                <select
                  aria-label="Filtrar por status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as VideoStatus | "")}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-theme-sm text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                >
                  <option value="">Status</option>
                  <option value="pending">Enviando</option>
                  <option value="ready">Pronto</option>
                  <option value="error">Erro</option>
                </select>
                <select
                  aria-label="Filtrar por origem"
                  value={sourceFilter}
                  onChange={(e) => setSourceFilter(e.target.value as VideoSource | "")}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-theme-sm text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                >
                  <option value="">Origem</option>
                  <option value="upload">Arquivo</option>
                  <option value="youtube">YouTube</option>
                </select>
              </>
            )}
          </div>

          {tab === "mine" && selectedIds.size > 0 && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-brand-200 bg-brand-50 px-4 py-2.5 dark:border-brand-500/30 dark:bg-brand-500/10">
              <span className="text-theme-sm font-medium text-brand-600 dark:text-brand-accent">
                {selectedIds.size} selecionado{selectedIds.size > 1 ? "s" : ""}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBulkLinkVideos(selectedVideos)}
                  className="btn-outline px-3 py-1.5 text-theme-xs"
                >
                  Vincular a exercício
                </button>
                <button type="button" onClick={() => setSelectedIds(new Set())} aria-label="Cancelar seleção" className="rounded-full p-1.5 text-gray-500 hover:bg-white/60 dark:hover:bg-white/10">
                  ✕
                </button>
              </div>
            </div>
          )}

          {isLoading ? (
            <>
              <p role="status" aria-live="polite" className="sr-only">
                Carregando vídeos…
              </p>
              {tab === "mine" ? (
                <VideosTable
                  items={[]}
                  isLoading
                  selectedIds={selectedIds}
                  onToggleSelect={toggleSelect}
                  onToggleSelectAll={toggleSelectAll}
                  onEdit={setEditTarget}
                  onLink={setLinkTarget}
                  onDelete={setDeleteTarget}
                  onPreview={(v) => setPreviewId(v.id)}
                />
              ) : (
                <CatalogGrid items={[]} isLoading onUse={setLinkTarget} onPreview={(v) => setPreviewId(v.id)} />
              )}
            </>
          ) : visibleItems.length === 0 ? (
            <Card role="status" aria-live="polite" className="p-10 text-center">
              {hasAnyFilter ? (
                <>
                  <p className="text-theme-sm text-gray-600 dark:text-gray-300">Nenhum vídeo corresponde aos filtros.</p>
                  <button type="button" onClick={clearFilters} className="btn-outline mt-3 px-4 py-2 text-theme-sm">
                    Limpar filtros
                  </button>
                </>
              ) : tab === "mine" ? (
                <>
                  <p className="text-theme-sm text-gray-600 dark:text-gray-300">
                    Você ainda não adicionou nenhum vídeo.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsAddOpen(true)}
                    className="btn-primary mt-3 px-4 py-2 text-theme-sm"
                  >
                    + Adicionar vídeo
                  </button>
                </>
              ) : (
                <p className="text-theme-sm text-gray-600 dark:text-gray-300">
                  O catálogo IronForge ainda não tem vídeos.
                </p>
              )}
            </Card>
          ) : tab === "mine" ? (
            <VideosTable
              items={visibleItems}
              selectedIds={selectedIds}
              onToggleSelect={toggleSelect}
              onToggleSelectAll={toggleSelectAll}
              onEdit={setEditTarget}
              onLink={setLinkTarget}
              onDelete={setDeleteTarget}
              onPreview={(v) => setPreviewId(v.id)}
            />
          ) : (
            <>
              <p className="text-theme-sm text-gray-500 dark:text-gray-400">
                Demonstrações prontas para usar enquanto você grava as suas. Gratuitas, de todos os planos.
              </p>
              <CatalogGrid items={visibleItems} onUse={setLinkTarget} onPreview={(v) => setPreviewId(v.id)} />
            </>
          )}
        </>
      )}
    </div>
  );
}
