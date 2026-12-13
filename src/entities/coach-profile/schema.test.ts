import { describe, expect, it } from "vitest";
import { CoachProfileSchema, PublicCoachProfileSchema } from "./schema";

const profile = {
  id: "coach-1",
  email: "coach@example.com",
  displayName: "João Personal",
  avatarUrl: null,
  slug: "joao-personal",
  bio: "a".repeat(1500),
  cref: null,
  specialties: [],
  maxAthletes: null,
  activeAthleteCount: 0,
  createdAt: "2026-01-01T00:00:00.000Z",
};

describe("CoachProfileSchema", () => {
  it("accepts a bio longer than the edit form limit, up to the API write limit", () => {
    expect(CoachProfileSchema.parse(profile).bio).toHaveLength(1500);
  });

  it("accepts a long bio on the public profile", () => {
    expect(PublicCoachProfileSchema.parse(profile).bio).toHaveLength(1500);
  });
});
