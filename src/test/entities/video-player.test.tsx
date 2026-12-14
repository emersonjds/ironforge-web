import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { VideoPlayer } from "@/entities/video";

describe("VideoPlayer", () => {
  it("embeds a YouTube video with the title as its accessible name", () => {
    render(
      <VideoPlayer
        title="Agachamento"
        playback={{
          kind: "youtube",
          youtubeVideoId: "abc12345678",
          watchUrl: "https://www.youtube.com/watch?v=abc12345678",
          embedUrl: "https://www.youtube.com/embed/abc12345678",
          thumbnailUrl: "https://i.ytimg.com/vi/abc12345678/hqdefault.jpg",
        }}
      />,
    );
    expect(screen.getByTitle("Agachamento")).toHaveAttribute(
      "src",
      "https://www.youtube.com/embed/abc12345678",
    );
  });

  it("plays an uploaded file with its poster, or without one", () => {
    const playback = {
      kind: "file" as const,
      url: "https://cdn.ironforge.test/remada.mp4",
      expiresAt: "2026-12-13T12:00:00.000Z",
      thumbnailUrl: "https://cdn.ironforge.test/remada.jpg",
    };
    const { container, rerender } = render(
      <VideoPlayer title="Remada" playback={playback} />,
    );
    expect(container.querySelector("video")).toHaveAttribute(
      "poster",
      "https://cdn.ironforge.test/remada.jpg",
    );
    expect(container.querySelector("source")).toHaveAttribute(
      "src",
      "https://cdn.ironforge.test/remada.mp4",
    );

    rerender(
      <VideoPlayer
        title="Remada"
        playback={{ ...playback, thumbnailUrl: null }}
      />,
    );
    expect(container.querySelector("video")).not.toHaveAttribute("poster");
  });

  it("explains why a video is unavailable", () => {
    render(
      <VideoPlayer
        title="Supino"
        playback={{
          kind: "unavailable",
          reason: "O envio ainda está em processamento.",
        }}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Vídeo indisponível");
    expect(
      screen.getByText("O envio ainda está em processamento."),
    ).toBeInTheDocument();
  });
});
