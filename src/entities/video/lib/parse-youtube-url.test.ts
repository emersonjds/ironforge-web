import { describe, expect, it } from "vitest";
import {
  extractYoutubeVideoId,
  youtubeThumbnailUrl,
} from "./parse-youtube-url";

describe("extractYoutubeVideoId", () => {
  it("aceita um id bruto de 11 caracteres", () => {
    expect(extractYoutubeVideoId("dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
  });

  it("extrai de watch, youtu.be, embed e shorts", () => {
    expect(
      extractYoutubeVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    ).toBe("dQw4w9WgXcQ");
    expect(extractYoutubeVideoId("https://youtu.be/dQw4w9WgXcQ")).toBe(
      "dQw4w9WgXcQ",
    );
    expect(
      extractYoutubeVideoId("https://www.youtube.com/embed/dQw4w9WgXcQ"),
    ).toBe("dQw4w9WgXcQ");
    expect(
      extractYoutubeVideoId("https://www.youtube.com/shorts/dQw4w9WgXcQ"),
    ).toBe("dQw4w9WgXcQ");
  });

  it("extrai mantendo outros parâmetros de query", () => {
    expect(
      extractYoutubeVideoId(
        "https://www.youtube.com/watch?list=abc&v=dQw4w9WgXcQ&t=10s",
      ),
    ).toBe("dQw4w9WgXcQ");
  });

  it("retorna null para URL que não é do YouTube", () => {
    expect(extractYoutubeVideoId("https://vimeo.com/12345")).toBeNull();
    expect(extractYoutubeVideoId("não é uma url")).toBeNull();
  });

  it("extrai de youtube-nocookie.com, /v/ e /live/", () => {
    expect(
      extractYoutubeVideoId(
        "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
      ),
    ).toBe("dQw4w9WgXcQ");
    expect(extractYoutubeVideoId("https://www.youtube.com/v/dQw4w9WgXcQ")).toBe(
      "dQw4w9WgXcQ",
    );
    expect(
      extractYoutubeVideoId("https://www.youtube.com/live/dQw4w9WgXcQ"),
    ).toBe("dQw4w9WgXcQ");
  });

  it("extrai de link de playlist mantendo o v=", () => {
    expect(
      extractYoutubeVideoId(
        "https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PLxxxxx&index=3",
      ),
    ).toBe("dQw4w9WgXcQ");
  });

  it("não lança exceção para entrada que não é URL válida", () => {
    expect(extractYoutubeVideoId("")).toBeNull();
    expect(extractYoutubeVideoId("v=dQw4w9WgXcQ")).toBeNull();
  });

  it("retorna null quando o host é do youtube mas não há v= nem path reconhecido", () => {
    expect(
      extractYoutubeVideoId("https://www.youtube.com/results?search_query=x"),
    ).toBeNull();
  });

  it("retorna null quando v= tem tamanho inválido", () => {
    expect(
      extractYoutubeVideoId("https://www.youtube.com/watch?v=curto"),
    ).toBeNull();
  });

  it("não trava com backtracking catastrófico em query longa sem v=", () => {
    const maliciousQuery = "a".repeat(50000) + "&".repeat(50000);
    const start = performance.now();
    expect(
      extractYoutubeVideoId(`https://www.youtube.com/watch?${maliciousQuery}`),
    ).toBeNull();
    expect(performance.now() - start).toBeLessThan(200);
  });
});

describe("youtubeThumbnailUrl", () => {
  it("monta a URL de miniatura padrão", () => {
    expect(youtubeThumbnailUrl("dQw4w9WgXcQ")).toBe(
      "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
    );
  });
});
