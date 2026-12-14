"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import { Modal } from "@/components/ui/modal";
import {
  extractYoutubeVideoId,
  type PerformerGender,
  youtubeThumbnailUrl,
} from "@/entities/video";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import { useCreateYoutubeVideo } from "../api/use-create-youtube-video";
import { useLinkExerciseDemo } from "../api/use-link-exercise-demo";
import {
  ACCEPTED_VIDEO_EXTENSIONS,
  validateVideoFile,
} from "../lib/validate-video-file";
import { useUploadQueueStore } from "../model/use-upload-queue-store";
import {
  LinkExerciseField,
  type LinkExerciseValue,
} from "./link-exercise-field";
import { PerformerField } from "./performer-field";

interface AddVideoSheetProps {
  isOpen: boolean;
  onClose: () => void;
  initialUrl?: string;
  /** Fluxo builder → biblioteca: exercício pré-preenchido e travado. */
  lockedExercise?: { id: string; name: string } | null;
}

const EMPTY_LINK: LinkExerciseValue = {
  exerciseId: null,
  exerciseName: null,
  isPrimary: false,
  coachNote: null,
};

function titleFromFileName(name: string): string {
  const base = name
    .replace(/\.[^/.]+$/, "")
    .replace(/[-_]+/g, " ")
    .trim();
  return base.charAt(0).toUpperCase() + base.slice(1);
}

export function AddVideoSheet({
  isOpen,
  onClose,
  initialUrl,
  lockedExercise,
}: AddVideoSheetProps) {
  const urlInputId = useId();
  const titleId = useId();
  const urlInputRef = useRef<HTMLInputElement>(null);

  const [url, setUrl] = useState(initialUrl ?? "");
  const [title, setTitle] = useState("");
  const [performerGender, setPerformerGender] =
    useState<PerformerGender>("all");
  const [link, setLink] = useState<LinkExerciseValue>(
    lockedExercise
      ? {
          ...EMPTY_LINK,
          exerciseId: lockedExercise.id,
          exerciseName: lockedExercise.name,
        }
      : EMPTY_LINK,
  );
  const [queueItemId, setQueueItemId] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [storageDown, setStorageDown] = useState(false);

  const youtubeVideoId = extractYoutubeVideoId(url);
  const isYoutubePath = url.trim() !== "" && !queueItemId;
  const isUploadPath = queueItemId !== null;

  const toast = useToast();
  const createYoutube = useCreateYoutubeVideo();
  const linkDemo = useLinkExerciseDemo();
  const enqueue = useUploadQueueStore((s) => s.enqueue);
  const updateMetadata = useUploadQueueStore((s) => s.updateMetadata);
  const dismiss = useUploadQueueStore((s) => s.dismiss);
  const activeItem = useUploadQueueStore((s) =>
    queueItemId ? s.items.find((i) => i.id === queueItemId) : undefined,
  );

  useEffect(() => {
    if (isOpen) {
      setUrl(initialUrl ?? "");
      urlInputRef.current?.focus();
    }
  }, [isOpen, initialUrl]);

  useEffect(() => {
    if (
      activeItem?.status === "error" &&
      activeItem.errorCause === "storage_unavailable"
    ) {
      dismiss(activeItem.id);
      setQueueItemId(null);
      setStorageDown(true);
    }
  }, [activeItem, dismiss]);

  function reset() {
    setUrl("");
    setTitle("");
    setPerformerGender("all");
    setLink(
      lockedExercise
        ? {
            ...EMPTY_LINK,
            exerciseId: lockedExercise.id,
            exerciseName: lockedExercise.name,
          }
        : EMPTY_LINK,
    );
    setQueueItemId(null);
    setFileError(null);
    createYoutube.reset();
    linkDemo.reset();
  }

  function handleClose() {
    reset();
    onClose();
  }

  function handleFileDrop(files: File[]) {
    const file = files[0];
    if (!file) return;
    const validation = validateVideoFile(file);
    if (!validation.ok) {
      setFileError(validation.message);
      return;
    }
    setFileError(null);
    setUrl("");
    const defaultTitle = titleFromFileName(file.name);
    setTitle(defaultTitle);
    const id = enqueue({
      file,
      title: defaultTitle,
      performerGender,
      exerciseId: link.exerciseId,
      exerciseName: link.exerciseName,
      isPrimary: link.isPrimary,
      coachNote: link.coachNote,
    });
    setQueueItemId(id);
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: handleFileDrop,
    accept: ACCEPTED_VIDEO_EXTENSIONS,
    multiple: false,
    disabled: storageDown || isUploadPath,
  });

  function handleTitleChange(value: string) {
    setTitle(value);
    if (queueItemId) updateMetadata(queueItemId, { title: value });
  }

  function handlePerformerChange(value: PerformerGender) {
    setPerformerGender(value);
    if (queueItemId) updateMetadata(queueItemId, { performerGender: value });
  }

  function handleLinkChange(next: LinkExerciseValue) {
    setLink(next);
    if (queueItemId) {
      updateMetadata(queueItemId, {
        exerciseId: next.exerciseId,
        exerciseName: next.exerciseName,
        isPrimary: next.isPrimary,
        coachNote: next.coachNote,
      });
    }
  }

  function handleSave() {
    if (isUploadPath) {
      handleClose();
      return;
    }
    if (!youtubeVideoId) return;

    createYoutube.mutate(
      { url, title, performerGender },
      {
        onSuccess: (created) => {
          if (!link.exerciseId) {
            toast.success("Vídeo adicionado.");
            handleClose();
            return;
          }
          linkDemo.mutate(
            {
              exerciseId: link.exerciseId,
              input: {
                videoId: created.id,
                isPrimary: link.isPrimary,
                coachNote: link.coachNote,
              },
            },
            {
              onSuccess: () => {
                toast.success("Vídeo adicionado.");
                handleClose();
              },
            },
          );
        },
      },
    );
  }

  const showMetadata = isYoutubePath ? Boolean(youtubeVideoId) : isUploadPath;
  const canSave =
    isUploadPath || (Boolean(youtubeVideoId) && title.trim().length >= 2);
  const isSaving = createYoutube.isPending || linkDemo.isPending;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} className="max-w-lg mx-4">
      <div className="flex max-h-[85vh] flex-col overflow-hidden rounded-3xl">
        <div className="flex-1 overflow-y-auto px-6 py-8 sm:px-8">
          <h2 className="mb-6 text-title-sm font-semibold text-gray-800 dark:text-white/90">
            Adicionar vídeo
          </h2>

          <div className="mb-1.5 flex items-center justify-between">
            <Label htmlFor={urlInputId} className="mb-0">
              Link do YouTube
            </Label>
            <span className="text-theme-xs font-medium text-brand-500 dark:text-brand-accent">
              ⚡ Pronto na hora
            </span>
          </div>
          <Input
            id={urlInputId}
            ref={urlInputRef}
            type="url"
            value={url}
            disabled={isUploadPath}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Cole o link aqui"
          />
          {url.trim() !== "" && !youtubeVideoId && (
            <p
              role="alert"
              className="mt-1.5 text-theme-xs text-error-600 dark:text-error-400"
            >
              Não reconheci esse link. Cole o endereço completo do vídeo.
            </p>
          )}
          {youtubeVideoId && (
            <div className="mt-2 flex items-center gap-2">
              {
                // biome-ignore lint/performance/noImgElement: remote thumbnail from an arbitrary host, next/image needs a known domain
                <img
                  src={youtubeThumbnailUrl(youtubeVideoId)}
                  alt="Miniatura do vídeo do YouTube"
                  className="h-12 w-20 rounded-lg object-cover"
                />
              }
              <span className="text-theme-xs text-gray-500 dark:text-gray-400">
                Vídeo reconhecido.
              </span>
            </div>
          )}

          {!isUploadPath && (
            <div
              className="my-5 flex items-center gap-3 text-theme-xs text-gray-400"
              aria-hidden
            >
              <span className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
              ou
              <span className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
            </div>
          )}

          {storageDown ? (
            <div
              role="status"
              className="rounded-xl border border-dashed border-warning-300 bg-warning-50 p-5 text-center dark:border-warning-500/40 dark:bg-warning-500/10"
            >
              <p className="text-theme-sm font-medium text-warning-700 dark:text-warning-400">
                (!) Envio de arquivo indisponível no momento
              </p>
              <p className="mt-1 text-theme-xs text-warning-700/90 dark:text-warning-400/90">
                Estamos com um problema no armazenamento. Links do YouTube
                continuam funcionando normalmente.
              </p>
              <button
                type="button"
                onClick={() => setStorageDown(false)}
                className="btn-outline mt-3 px-3 py-1.5 text-theme-xs"
              >
                Tentar de novo
              </button>
            </div>
          ) : !isUploadPath ? (
            <div
              {...getRootProps()}
              aria-disabled={storageDown}
              className={`rounded-xl border border-dashed p-6 text-center transition-colors ${
                isDragActive
                  ? "border-brand-500 bg-brand-50 dark:bg-brand-500/10"
                  : "border-gray-300 bg-gray-50 dark:border-gray-700 dark:bg-gray-800"
              }`}
            >
              <input
                {...getInputProps()}
                aria-label="Escolher arquivo de vídeo"
              />
              <p className="text-theme-sm font-medium text-gray-700 dark:text-gray-200">
                Seu vídeo, sua execução
              </p>
              <p className="mt-1 text-theme-xs text-gray-500 dark:text-gray-400">
                <span className="font-medium text-brand-500 dark:text-brand-accent">
                  Escolha um vídeo
                </span>{" "}
                do seu dispositivo
              </p>
              <p className="mt-2 text-theme-xs text-gray-400">
                MP4 ou MOV · até 500 MB
              </p>
              <p className="mt-1 text-theme-xs text-gray-400">
                ⏱ Alguns minutos — você pode continuar trabalhando enquanto
                sobe.
              </p>
              {fileError && (
                <p
                  role="alert"
                  className="mt-2 text-theme-xs text-error-600 dark:text-error-400"
                >
                  {fileError}
                </p>
              )}
            </div>
          ) : activeItem ? (
            <div className="flex items-center gap-3 rounded-xl border border-gray-200 p-3 dark:border-stroke-dark">
              <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-theme-xs text-gray-400 dark:bg-gray-700">
                {activeItem.status === "done" ? "✓" : "⏳"}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-theme-sm text-gray-700 dark:text-gray-200">
                  {activeItem.fileName} ·{" "}
                  {Math.round(activeItem.fileSizeBytes / (1024 * 1024))} MB
                </p>
                <div
                  role="progressbar"
                  aria-valuenow={activeItem.progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuetext={`${activeItem.progress} por cento`}
                  className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700"
                >
                  <div
                    className="h-full bg-brand-500 dark:bg-brand-on-dark"
                    style={{ width: `${activeItem.progress}%` }}
                  />
                </div>
                <p className="mt-1 text-theme-xs text-gray-400">
                  Pode fechar esta janela — o envio continua.
                </p>
              </div>
            </div>
          ) : null}

          {showMetadata && (
            <div className="mt-5 space-y-5">
              <div>
                <Label htmlFor={titleId}>Título *</Label>
                <Input
                  id={titleId}
                  type="text"
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                />
              </div>

              <LinkExerciseField
                value={link}
                onChange={handleLinkChange}
                currentVideoId={activeItem?.videoId}
                disabled={Boolean(lockedExercise)}
              />

              <PerformerField
                name="performerGender"
                value={performerGender}
                onChange={handlePerformerChange}
              />

              {(createYoutube.isError || linkDemo.isError) && (
                <InlineError>
                  Não foi possível salvar o vídeo. Tente novamente.
                </InlineError>
              )}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-end gap-3 border-t border-gray-100 bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900 sm:px-8">
          <button
            type="button"
            onClick={handleClose}
            className="btn-outline px-4 py-2.5 text-theme-sm"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!canSave || isSaving}
            className="btn-primary px-4 py-2.5 text-theme-sm disabled:opacity-60"
          >
            {isSaving ? "Salvando…" : "Salvar"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
