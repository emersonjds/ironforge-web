"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import type { Video } from "@/entities/video";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import { useLinkExerciseDemo } from "../api/use-link-exercise-demo";
import {
  LinkExerciseField,
  type LinkExerciseValue,
} from "./link-exercise-field";

const EMPTY_LINK: LinkExerciseValue = {
  exerciseId: null,
  exerciseName: null,
  isPrimary: false,
  coachNote: null,
};

interface BulkLinkModalProps {
  videos: Video[];
  onClose: () => void;
  onDone: () => void;
}

/** Vincula o mesmo exercício a vários vídeos selecionados de uma vez (ação em massa). */
export function BulkLinkModal({ videos, onClose, onDone }: BulkLinkModalProps) {
  const [link, setLink] = useState<LinkExerciseValue>(EMPTY_LINK);
  const [failed, setFailed] = useState(0);
  const toast = useToast();
  const mutation = useLinkExerciseDemo();

  async function handleSave() {
    if (!link.exerciseId) return;
    let failures = 0;
    for (const video of videos) {
      try {
        await mutation.mutateAsync({
          exerciseId: link.exerciseId,
          input: {
            videoId: video.id,
            isPrimary: false,
            coachNote: link.coachNote,
          },
        });
      } catch {
        failures += 1;
      }
    }
    setFailed(failures);
    const succeeded = videos.length - failures;
    if (failures === 0) {
      toast.success(
        succeeded > 1 ? `${succeeded} vídeos vinculados.` : "Vídeo vinculado.",
      );
      onDone();
      return;
    }
    toast.warning(`${succeeded} de ${videos.length} vídeos vinculados.`);
  }

  return (
    <Modal
      isOpen={videos.length > 0}
      onClose={onClose}
      className="max-w-md mx-4"
    >
      <div className="px-6 py-8 sm:px-8">
        <h2 className="mb-1 text-title-sm font-semibold text-gray-800 dark:text-white/90">
          Vincular a exercício
        </h2>
        <p className="mb-6 text-theme-sm text-gray-500 dark:text-gray-400">
          {videos.length} vídeos selecionados recebem o mesmo vínculo.
        </p>

        <LinkExerciseField
          value={link}
          onChange={setLink}
          showPrimaryOption={false}
        />

        {failed > 0 && (
          <InlineError>
            {failed} de {videos.length} não puderam ser vinculados. Tente
            novamente.
          </InlineError>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="btn-outline px-4 py-2.5 text-theme-sm"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!link.exerciseId || mutation.isPending}
            className="btn-primary px-4 py-2.5 text-theme-sm disabled:opacity-60"
          >
            {mutation.isPending ? "Vinculando…" : `Vincular ${videos.length}`}
          </button>
        </div>
      </div>
    </Modal>
  );
}
