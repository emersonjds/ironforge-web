// Espelha ironforge-api/src/shared/storage/youtube.ts — usado só para preview
// no cliente (miniatura ao digitar a URL). Quem cria o vídeo de fato é o
// backend; se este parser divergir do dele, o pior caso é a preview não
// aparecer, nunca um vídeo criado errado.
const YOUTUBE_ID = /^[\w-]{11}$/;

const PATTERNS = [
  /(?:youtube\.com|youtube-nocookie\.com)\/watch\?(?:.*&)?v=([\w-]{11})/,
  /youtu\.be\/([\w-]{11})/,
  /(?:youtube\.com|youtube-nocookie\.com)\/embed\/([\w-]{11})/,
  /(?:youtube\.com|youtube-nocookie\.com)\/shorts\/([\w-]{11})/,
  /(?:youtube\.com|youtube-nocookie\.com)\/v\/([\w-]{11})/,
  /(?:youtube\.com|youtube-nocookie\.com)\/live\/([\w-]{11})/,
];

export function extractYoutubeVideoId(input: string): string | null {
  const value = input.trim();

  if (YOUTUBE_ID.test(value)) {
    return value;
  }

  for (const pattern of PATTERNS) {
    const match = pattern.exec(value);
    if (match?.[1]) return match[1];
  }

  return null;
}

export function youtubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}
