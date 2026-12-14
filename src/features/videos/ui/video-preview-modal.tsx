"use client";

import { Modal } from "@/components/ui/modal";
import { VideoPlayer } from "@/entities/video";
import { useVideo } from "../api/use-video";

interface VideoPreviewModalProps {
  videoId: string | null;
  onClose: () => void;
}

export function VideoPreviewModal({
  videoId,
  onClose,
}: VideoPreviewModalProps) {
  const { data, isLoading, isError } = useVideo(videoId);

  return (
    <Modal
      isOpen={videoId !== null}
      onClose={onClose}
      className="max-w-2xl mx-4"
    >
      <div className="p-6 sm:p-8">
        {isLoading ? (
          <div
            role="status"
            className="flex aspect-video items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-800"
          >
            <span className="sr-only">Carregando vídeo…</span>
          </div>
        ) : isError || !data ? (
          <div
            role="alert"
            className="flex aspect-video flex-col items-center justify-center gap-2 rounded-lg bg-gray-100 text-center dark:bg-gray-800"
          >
            <p className="text-theme-sm text-gray-700 dark:text-gray-200">
              Não consegui carregar este vídeo.
            </p>
          </div>
        ) : (
          <>
            <h2 className="mb-4 pr-10 text-title-sm sm:pr-14 font-semibold text-gray-800 dark:text-white/90">
              {data.title}
            </h2>
            <VideoPlayer playback={data.playback} title={data.title} />
          </>
        )}
      </div>
    </Modal>
  );
}
