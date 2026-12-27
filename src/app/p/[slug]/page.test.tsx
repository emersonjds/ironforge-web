import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { API_BASE } from "@/shared/lib/api/client";
import { server } from "@/test/msw/server";
import { generateMetadata } from "./page";

const metadataFor = (slug: string) =>
  generateMetadata({ params: Promise.resolve({ slug }) });

describe("Public coach page metadata", () => {
  it("carries the coach name and bio", async () => {
    const metadata = await metadataFor("bia-fit");

    expect(metadata.title).toBe("Bia Fit | IronForge");
    expect(metadata.description).toBe(
      "Especialista em emagrecimento e condicionamento físico feminino. Treinos funcionais adaptados à sua rotina.",
    );
    expect(metadata.openGraph).toMatchObject({
      title: "Bia Fit | IronForge",
      type: "profile",
    });
  });

  it("omits the description when the coach has no bio", async () => {
    server.use(
      http.get(`${API_BASE}/coaches/by-slug/:slug`, () =>
        HttpResponse.json({
          displayName: "Ana Lima",
          avatarUrl: null,
          bio: null,
          cref: null,
          specialties: [],
        }),
      ),
    );

    const metadata = await metadataFor("ana-lima");

    expect(metadata.title).toBe("Ana Lima | IronForge");
    expect(metadata.description).toBeUndefined();
  });

  it("falls back to the generic title for an unknown slug", async () => {
    expect(await metadataFor("nao-existe")).toEqual({
      title: "Personal | IronForge",
    });
  });

  it("falls back to the generic title when the API is down", async () => {
    server.use(
      http.get(`${API_BASE}/coaches/by-slug/:slug`, () => HttpResponse.error()),
    );

    expect(await metadataFor("bia-fit")).toEqual({
      title: "Personal | IronForge",
    });
  });
});
