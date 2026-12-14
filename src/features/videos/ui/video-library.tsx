"use client";

import { useEffect, useMemo, useState } from "react";
import InputField from "@/components/form/input/InputField";
import Select from "@/components/form/Select";
import Button from "@/components/ui/button/Button";
import type {
  PerformerGender,
  Video,
  VideoSource,
  VideoStatus,
} from "@/entities/video";
import { extractYoutubeVideoId } from "@/entities/video";
import { PlusIcon } from "@/icons";
import { Card } from "@/shared/ui/card";
import { LoadMore } from "@/shared/ui/load-more";
import { TabList } from "@/shared/ui/tabs";
import { useVideos } from "../api/use-videos";
import { AddVideoSheet } from "./add-video-sheet";
import { BulkLinkModal } from "./bulk-link-modal";
import { CatalogGrid } from "./catalog-grid";
import { DeleteVideoDialog } from "./delete-video-dialog";
import { EditVideoModal } from "./edit-video-modal";
import { LinkVideoModal } from "./link-video-modal";
import { VideoPreviewModal } from "./video-preview-modal";
import { VideosTable } from "./videos-table";

type Tab = "mine" | "catalog";

function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(true);
  useEffect(() => {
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
  const [performerFilter, setPerformerFilter] = useState<PerformerGender | "">(
    "",
  );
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

  const filters = {
    search: search.trim() || undefined,
    performerGender: performerFilter || undefined,
    status: statusFilter || undefined,
    source: sourceFilter || undefined,
  };
  const mine = useVideos({ ...filters, owner: "mine" });
  const catalog = useVideos({ ...filters, owner: "catalog" });
  const videos = tab === "mine" ? mine : catalog;
  const { data, isLoading, isError, refetch } = videos;

  const visibleItems = useMemo(
    () => data?.pages.flatMap((page) => page.items) ?? [],
    [data],
  );
  const mineTotal = mine.data?.pages[0]?.total ?? 0;
  const catalogTotal = catalog.data?.pages[0]?.total ?? 0;
  const hasAnyFilter = Boolean(
    search.trim() || performerFilter || statusFilter || sourceFilter,
  );
  const isTrulyEmpty =
    mine.isSuccess &&
    catalog.isSuccess &&
    mineTotal + catalogTotal === 0 &&
    !hasAnyFilter;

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
      visibleItems.every((v) => prev.has(v.id))
        ? new Set()
        : new Set(visibleItems.map((v) => v.id)),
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

  const selectedVideos = visibleItems.filter((v) => selectedIds.has(v.id));

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">
            Biblioteca de vídeos
          </h1>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
            Demonstrações que seus alunos veem dentro do treino.
          </p>
        </div>
        <Button
          size="sm"
          startIcon={<PlusIcon className="size-4" />}
          onClick={() => setIsAddOpen(true)}
        >
          Adicionar vídeo
        </Button>
      </header>

      {!isOnline && (
        <div
          role="status"
          className="rounded-lg border border-warning-200 bg-warning-50 px-4 py-2.5 text-theme-sm text-warning-700 dark:border-warning-500/30 dark:bg-warning-500/10 dark:text-warning-400"
        >
          Você está sem conexão. Os envios continuam quando a conexão voltar.
        </div>
      )}

      <AddVideoSheet
        isOpen={isAddOpen}
        onClose={closeAddSheet}
        initialUrl={pastedUrl}
      />
      <EditVideoModal video={editTarget} onClose={() => setEditTarget(null)} />
      <DeleteVideoDialog
        video={deleteTarget}
        onClose={() => setDeleteTarget(null)}
      />
      <LinkVideoModal video={linkTarget} onClose={() => setLinkTarget(null)} />
      <BulkLinkModal
        videos={bulkLinkVideos}
        onClose={() => setBulkLinkVideos([])}
        onDone={() => {
          setBulkLinkVideos([]);
          setSelectedIds(new Set());
        }}
      />
      <VideoPreviewModal
        videoId={previewId}
        onClose={() => setPreviewId(null)}
      />

      {isError && !data ? (
        <Card variant="alert" role="alert" className="p-6 text-center">
          <p className="text-theme-sm text-error-600 dark:text-error-400">
            Não foi possível carregar seus vídeos.
          </p>
          <Button size="sm" className="mt-3" onClick={() => refetch()}>
            Tentar de novo
          </Button>
        </Card>
      ) : isTrulyEmpty ? (
        <Card className="p-10 text-center">
          <p className="text-theme-sm font-medium text-gray-800 dark:text-white/90">
            Sua biblioteca começa com um link
          </p>
          <p className="mx-auto mt-1 max-w-md text-theme-sm text-gray-500 dark:text-gray-400">
            Cole o link de um vídeo do YouTube (5 segundos) ou grave sua própria
            execução — é o que diferencia o seu trabalho.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <Button
              size="sm"
              startIcon={<PlusIcon className="size-4" />}
              onClick={() => setIsAddOpen(true)}
            >
              Adicionar vídeo
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setTab("catalog")}
            >
              Ver o catálogo
            </Button>
          </div>
        </Card>
      ) : (
        <>
          <TabList
            idPrefix="video-library"
            label="Origem dos vídeos"
            activeId={tab}
            onChange={(id) => setTab(id as Tab)}
            tabs={[
              { id: "mine", label: `Meus vídeos (${mineTotal})` },
              { id: "catalog", label: `Catálogo IronForge (${catalogTotal})` },
            ]}
          />

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <label className="sr-only" htmlFor="video-search">
              Buscar por título
            </label>
            <InputField
              id="video-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por título…"
              className="w-full sm:w-64"
            />
            <label className="sr-only" htmlFor="video-performer-filter">
              Filtrar por executante
            </label>
            <Select
              id="video-performer-filter"
              placeholder="Executante"
              value={performerFilter}
              onChange={(value) =>
                setPerformerFilter(value as PerformerGender | "")
              }
              className="w-full sm:w-44"
              options={[
                { value: "male", label: "Masculino" },
                { value: "female", label: "Feminino" },
                { value: "all", label: "Ambos" },
              ]}
            />
            {tab === "mine" && (
              <>
                <label className="sr-only" htmlFor="video-status-filter">
                  Filtrar por status
                </label>
                <Select
                  id="video-status-filter"
                  placeholder="Status"
                  value={statusFilter}
                  onChange={(value) =>
                    setStatusFilter(value as VideoStatus | "")
                  }
                  className="w-full sm:w-44"
                  options={[
                    { value: "pending", label: "Enviando" },
                    { value: "ready", label: "Pronto" },
                    { value: "error", label: "Erro" },
                  ]}
                />
                <label className="sr-only" htmlFor="video-source-filter">
                  Filtrar por origem
                </label>
                <Select
                  id="video-source-filter"
                  placeholder="Origem"
                  value={sourceFilter}
                  onChange={(value) =>
                    setSourceFilter(value as VideoSource | "")
                  }
                  className="w-full sm:w-44"
                  options={[
                    { value: "upload", label: "Arquivo" },
                    { value: "youtube", label: "YouTube" },
                  ]}
                />
              </>
            )}
          </div>

          {tab === "mine" && selectedIds.size > 0 && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-brand-200 bg-brand-50 px-4 py-2.5 dark:border-brand-500/30 dark:bg-brand-500/10">
              <span className="text-theme-sm font-medium text-brand-600 dark:text-brand-accent">
                {selectedIds.size} selecionado{selectedIds.size > 1 ? "s" : ""}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setBulkLinkVideos(selectedVideos)}
                >
                  Vincular a exercício
                </Button>
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  aria-label="Cancelar seleção"
                  title="Cancelar seleção"
                  className="rounded-full p-1.5 text-gray-500 hover:bg-white/60 dark:hover:bg-white/10"
                >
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
                <CatalogGrid
                  items={[]}
                  isLoading
                  onUse={setLinkTarget}
                  onPreview={(v) => setPreviewId(v.id)}
                />
              )}
            </>
          ) : visibleItems.length === 0 ? (
            <Card role="status" aria-live="polite" className="p-10 text-center">
              {hasAnyFilter ? (
                <>
                  <p className="text-theme-sm text-gray-600 dark:text-gray-300">
                    Nenhum vídeo corresponde aos filtros.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={clearFilters}
                  >
                    Limpar filtros
                  </Button>
                </>
              ) : tab === "mine" ? (
                <>
                  <p className="text-theme-sm text-gray-600 dark:text-gray-300">
                    Você ainda não adicionou nenhum vídeo.
                  </p>
                  <Button
                    size="sm"
                    className="mt-3"
                    startIcon={<PlusIcon className="size-4" />}
                    onClick={() => setIsAddOpen(true)}
                  >
                    Adicionar vídeo
                  </Button>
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
                Demonstrações prontas para usar enquanto você grava as suas.
                Gratuitas, de todos os planos.
              </p>
              <CatalogGrid
                items={visibleItems}
                onUse={setLinkTarget}
                onPreview={(v) => setPreviewId(v.id)}
              />
            </>
          )}

          <LoadMore {...videos} />
        </>
      )}
    </div>
  );
}
