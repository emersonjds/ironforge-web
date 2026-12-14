import type { Playback } from "../schema";

interface VideoPlayerProps {
  playback: Playback;
  title: string;
}

/**
 * Player "burro": só decide como renderizar a partir do `playback` já
 * resolvido pela API. Nunca monta URL de vídeo aqui — youtube usa embedUrl,
 * arquivo usa a URL assinada, unavailable mostra o motivo.
 */
export function VideoPlayer({ playback, title }: VideoPlayerProps) {
  if (playback.kind === "youtube") {
    return (
      <div className="aspect-video overflow-hidden rounded-lg bg-black">
        <iframe
          src={playback.embedUrl}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="h-full w-full"
        />
      </div>
    );
  }

  if (playback.kind === "file") {
    return (
      // biome-ignore lint/a11y/useMediaCaption: user-uploaded video has no caption source
      <video
        controls
        preload="metadata"
        poster={playback.thumbnailUrl ?? undefined}
        className="aspect-video w-full rounded-lg bg-black"
      >
        <source src={playback.url} />
        Seu navegador não suporta a reprodução deste vídeo.
      </video>
    );
  }

  return (
    <div
      role="status"
      className="flex aspect-video flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-gray-300 bg-gray-50 p-6 text-center dark:border-stroke-dark dark:bg-gray-800"
    >
      <p className="text-theme-sm font-medium text-gray-700 dark:text-gray-200">
        Vídeo indisponível
      </p>
      <p className="text-theme-xs text-gray-500 dark:text-gray-400">
        {playback.reason}
      </p>
    </div>
  );
}
