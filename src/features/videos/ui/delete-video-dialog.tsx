"use client";

import { useId } from "react";
import Button from "@/components/ui/button/Button";
import { Modal } from "@/components/ui/modal";
import type { Video } from "@/entities/video";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import { useDeleteVideo } from "../api/use-delete-video";

interface DeleteVideoDialogProps {
  video: Video | null;
  onClose: () => void;
}

export function DeleteVideoDialog({ video, onClose }: DeleteVideoDialogProps) {
  const headingId = useId();
  const toast = useToast();
  const mutation = useDeleteVideo();

  function handleClose() {
    mutation.reset();
    onClose();
  }

  function handleConfirm() {
    if (!video) return;
    mutation.mutate(video.id, {
      onSuccess: () => {
        toast.success("Vídeo excluído.");
        handleClose();
      },
    });
  }

  return (
    <Modal
      isOpen={video !== null}
      onClose={handleClose}
      ariaLabelledBy={headingId}
      className="max-w-md mx-4"
    >
      <div className="p-6 sm:p-8">
        <h2
          id={headingId}
          className="text-title-sm font-semibold text-gray-800 dark:text-white/90"
        >
          Excluir vídeo
        </h2>
        <p className="mt-2 text-theme-sm text-gray-500 dark:text-gray-400">
          Tem certeza que quer excluir{" "}
          <span className="font-semibold text-gray-800 dark:text-white/90">
            {video?.title}
          </span>
          ? Ele deixa de aparecer nos exercícios vinculados. Esta ação não pode
          ser desfeita.
        </p>

        {mutation.isError && (
          <InlineError>Não foi possível excluir. Tente novamente.</InlineError>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={handleClose}
            disabled={mutation.isPending}
            className="btn-outline px-4 py-2.5 text-theme-sm disabled:opacity-50"
          >
            Cancelar
          </button>
          <Button
            variant="destructive"
            size="sm"
            type="button"
            onClick={handleConfirm}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? "Excluindo…" : "Excluir"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
