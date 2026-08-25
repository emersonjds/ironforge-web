"use client";

import { Modal } from "@/components/ui/modal";
import type { Video } from "@/entities/video";
import { useDeleteVideo } from "../api/use-delete-video";

interface DeleteVideoDialogProps {
  video: Video | null;
  onClose: () => void;
}

export function DeleteVideoDialog({ video, onClose }: DeleteVideoDialogProps) {
  const mutation = useDeleteVideo();

  async function handleConfirm() {
    if (!video) return;
    await mutation.mutateAsync(video.id);
    mutation.reset();
    onClose();
  }

  return (
    <Modal isOpen={video !== null} onClose={onClose} className="max-w-md mx-4">
      <div className="p-6 sm:p-8">
        <h2 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">Excluir vídeo</h2>
        <p className="mt-2 text-theme-sm text-gray-500 dark:text-gray-400">
          Tem certeza que quer excluir{" "}
          <span className="font-semibold text-gray-800 dark:text-white/90">{video?.title}</span>? Ele deixa de
          aparecer nos exercícios vinculados. Esta ação não pode ser desfeita.
        </p>

        {mutation.isError && (
          <p role="alert" className="mt-4 text-theme-sm text-error-600 dark:text-error-400">
            Não foi possível excluir. Tente novamente.
          </p>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} disabled={mutation.isPending} className="btn-outline px-4 py-2.5 text-theme-sm disabled:opacity-50">
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={mutation.isPending}
            className="rounded-lg bg-error-600 px-4 py-2.5 text-theme-sm font-medium text-white hover:bg-error-700 disabled:opacity-50 dark:bg-error-500 dark:hover:bg-error-600"
          >
            {mutation.isPending ? "Excluindo…" : "Excluir"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
