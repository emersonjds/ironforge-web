import type { Metadata } from "next";
import { VideoLibrary } from "@/features/videos";

export const metadata: Metadata = {
  title: "Vídeos | IronForge",
  description: "Biblioteca de vídeos de demonstração por exercício.",
};

export default function VideosPage() {
  return <VideoLibrary />;
}
