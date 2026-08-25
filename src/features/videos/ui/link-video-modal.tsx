"use client";

import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/modal";
import type { Video } from "@/entities/video";
import { useLinkExerciseDemo } from "../api/use-link-exercise-demo";
import { LinkExerciseField, type LinkExerciseValue } from "./link-exercise-field";

const EMPTY_LINK: LinkExerciseValue = { exerciseId: null, exerciseName: null, isPrimary: false, coachNote: null };

interface LinkVideoModalProps {
  video: Video | null;
  onClose: () => void;
}

export function LinkVideoModal({ video, onClose }: LinkVideoModalProps) {
  const [link, setLink] = useState<LinkExerciseValue>(EMPTY_LINK);
  const mutation = useLinkExerciseDemo();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLink(EMPTY_LINK);
    mutation.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video?.id]);

  async function handleSave() {
    if (!video || !link.exerciseId) return;
    await mutation.mutateAsync({
      exerciseId: link.exerciseId,
      input: { videoId: video.id, isPrimary: link.isPrimary, coachNote: link.coachNote },
    });
    onClose();
  }

  return (
    <Modal isOpen={video !== null} onClose={onClose} className="max-w-md mx-4">
      <div className="px-6 py-8 sm:px-8">
        <h2 className="mb-1 text-title-sm font-semibold text-gray-800 dark:text-white/90">Vincular a exercício</h2>
        <p className="mb-6 text-theme-sm text-gray-500 dark:text-gray-400">{video?.title}</p>

        <LinkExerciseField value={link} onChange={setLink} currentVideoId={video?.id} />

        {mutation.isError && (
          <p role="alert" className="mt-4 text-theme-sm text-error-600 dark:text-error-400">
            Não foi possível vincular. Tente novamente.
          </p>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button type="button" onClick={onClose} className="btn-outline px-4 py-2.5 text-theme-sm">
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!link.exerciseId || mutation.isPending}
            className="btn-primary px-4 py-2.5 text-theme-sm disabled:opacity-60"
          >
            {mutation.isPending ? "Vinculando…" : "Vincular"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
