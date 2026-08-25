import { describe, expect, it } from "vitest";
import { extractYoutubeVideoId, youtubeThumbnailUrl } from "./parse-youtube-url";

describe("extractYoutubeVideoId", () => {
  it("aceita um id bruto de 11 caracteres", () => {
    expect(extractYoutubeVideoId("dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
  });

  it("extrai de watch, youtu.be, embed e shorts", () => {
    expect(extractYoutubeVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(extractYoutubeVideoId("https://youtu.be/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(extractYoutubeVideoId("https://www.youtube.com/embed/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(extractYoutubeVideoId("https://www.youtube.com/shorts/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
  });

  it("extrai mantendo outros parâmetros de query", () => {
    expect(extractYoutubeVideoId("https://www.youtube.com/watch?list=abc&v=dQw4w9WgXcQ&t=10s")).toBe(
      "dQw4w9WgXcQ",
    );
  });

  it("retorna null para URL que não é do YouTube", () => {
    expect(extractYoutubeVideoId("https://vimeo.com/12345")).toBeNull();
    expect(extractYoutubeVideoId("não é uma url")).toBeNull();
  });
});

describe("youtubeThumbnailUrl", () => {
  it("monta a URL de miniatura padrão", () => {
    expect(youtubeThumbnailUrl("dQw4w9WgXcQ")).toBe(
      "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
    );
  });
});
