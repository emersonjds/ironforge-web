import { describe, expect, it } from "vitest";
import { CoachProfileFormSchema } from "./coach-profile-screen";

const values = {
  displayName: "João Personal",
  slug: "joao-personal",
  cref: "",
  specialties: [],
};

describe("CoachProfileFormSchema", () => {
  it("accepts a 500-character bio", () => {
    expect(
      CoachProfileFormSchema.safeParse({ ...values, bio: "a".repeat(500) })
        .success,
    ).toBe(true);
  });

  it("rejects a 501-character bio", () => {
    expect(
      CoachProfileFormSchema.safeParse({ ...values, bio: "a".repeat(501) })
        .success,
    ).toBe(false);
  });
});
