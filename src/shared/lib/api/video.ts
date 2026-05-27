import { VideoListSchema, type VideoList } from "@/entities/video";
import { apiGet } from "./client";

// TODO(auth): token virá da sessão do coach quando o backend existir.
const TOKEN = "dev-coach";

/** GET /coach/videos — biblioteca de vídeos do coach (escopada ao tenant). */
export function getVideos(): Promise<VideoList> {
  return apiGet("/coach/videos", VideoListSchema, { token: TOKEN });
}
