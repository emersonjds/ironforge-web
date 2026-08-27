// Espelha ironforge-api/src/shared/storage/youtube.ts — usado só para preview
// no cliente (miniatura ao digitar a URL). Quem cria o vídeo de fato é o
// backend; se este parser divergir do dele, o pior caso é a preview não
// aparecer, nunca um vídeo criado errado.
const YOUTUBE_ID = /^[\w-]{11}$/;

const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
  "youtu.be",
]);

const PATH_ID = /^\/(?:embed|shorts|v|live)\/([\w-]{11})/;

export function extractYoutubeVideoId(input: string): string | null {
  const value = input.trim();

  if (YOUTUBE_ID.test(value)) {
    return value;
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.has(host)) {
    return null;
  }

  if (host === "youtu.be") {
    const id = url.pathname.slice(1);
    return YOUTUBE_ID.test(id) ? id : null;
  }

  const queryId = url.searchParams.get("v");
  if (queryId && YOUTUBE_ID.test(queryId)) {
    return queryId;
  }

  const pathMatch = PATH_ID.exec(url.pathname);
  return pathMatch?.[1] ?? null;
}

export function youtubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}
