import { z } from "zod";

// View do editor da página pública: combina campos de CoachProfile (data-model)
// com displayName/avatarUrl (que no canônico vivem em User). specialties é
// simplificado para string[] no mock (canônico usa MuscleSchema).
export const CoachProfileSchema = z.object({
  userId: z.string(),
  displayName: z.string().min(1),
  avatarUrl: z.string().url().nullable().default(null),
  slug: z.string().min(1),
  bio: z.string().max(500).nullable(),
  cref: z.string().nullable(),
  specialties: z.array(z.string()).default([]),
  maxAthletes: z.number().int().positive().nullable(),
});
export type CoachProfile = z.infer<typeof CoachProfileSchema>;

export const CoachProfileInputSchema = CoachProfileSchema.omit({ userId: true });
export type CoachProfileInput = z.infer<typeof CoachProfileInputSchema>;

/** Subconjunto público do CoachProfile — omite campos privados (userId, maxAthletes). */
export const PublicCoachProfileSchema = CoachProfileSchema.omit({
  userId: true,
  maxAthletes: true,
});
export type PublicCoachProfile = z.infer<typeof PublicCoachProfileSchema>;
