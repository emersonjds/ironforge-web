"use client";

import { useEffect, useId, useState } from "react";
import { Modal } from "@/components/ui/modal";
import type { PerformerGender, Video } from "@/entities/video";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import { useUpdateVideo } from "../api/use-update-video";
import { PerformerField } from "./performer-field";

interface EditVideoModalProps {
  video: Video | null;
  onClose: () => void;
}

export function EditVideoModal({ video, onClose }: EditVideoModalProps) {
  const titleId = useId();
  const [title, setTitle] = useState("");
  const [performerGender, setPerformerGender] = useState<PerformerGender>("all");
  const [verified, setVerified] = useState(false);
  const toast = useToast();
  const mutation = useUpdateVideo();

  useEffect(() => {
    if (video) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTitle(video.title);
      setPerformerGender(video.performerGender);
      setVerified(video.verifiedAt !== null);
      mutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video?.id]);

  function handleSave() {
    if (!video) return;
    mutation.mutate(
      { id: video.id, input: { title, performerGender, verified } },
      {
        onSuccess: () => {
          toast.success("Vídeo atualizado.");
          onClose();
        },
      },
    );
  }

  return (
    <Modal isOpen={video !== null} onClose={onClose} className="max-w-md mx-4">
      <div className="px-6 py-8 sm:px-8">
        <h2 className="mb-6 text-title-sm font-semibold text-gray-800 dark:text-white/90">Editar vídeo</h2>

        <div className="mb-5">
          <label htmlFor={titleId} className="mb-1.5 block text-theme-sm font-medium text-gray-700 dark:text-gray-300">
            Título
          </label>
          <input
            id={titleId}
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-theme-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-500/30 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
          />
        </div>

        <div className="mb-5">
          <PerformerField name="editPerformerGender" value={performerGender} onChange={setPerformerGender} />
        </div>

        <label className="mb-6 flex items-center gap-2 text-theme-sm text-gray-700 dark:text-gray-300">
          <input
            type="checkbox"
            checked={verified}
            onChange={(e) => setVerified(e.target.checked)}
            className="size-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500/30"
          />
          Marcar como verificado (checklist técnico ok)
        </label>

        {mutation.isError && <InlineError>Não foi possível salvar. Tente novamente.</InlineError>}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button type="button" onClick={onClose} className="btn-outline px-4 py-2.5 text-theme-sm">
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={title.trim().length < 2 || mutation.isPending}
            className="btn-primary px-4 py-2.5 text-theme-sm disabled:opacity-60"
          >
            {mutation.isPending ? "Salvando…" : "Salvar"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
