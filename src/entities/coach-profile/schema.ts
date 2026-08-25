import { z } from "zod";

// 14 grupos musculares que um personal pode marcar como especialidade
// (contrato do backend, ver ironforge-api/docs/openapi.json).
export const SpecialtySchema = z.enum([
  "chest",
  "back_lats",
  "back_upper",
  "back_lower",
  "quads",
  "hamstrings",
  "glutes",
  "calves",
  "shoulders_front",
  "shoulders_side",
  "shoulders_rear",
  "biceps",
  "triceps",
  "forearms",
  "core",
]);
export type Specialty = z.infer<typeof SpecialtySchema>;

// GET /coaches/me — perfil completo do personal autenticado.
export const CoachProfileSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  displayName: z.string().min(1),
  avatarUrl: z.string().url().nullable(),
  slug: z.string().min(1),
  bio: z.string().max(500).nullable(),
  cref: z.string().nullable(),
  specialties: z.array(SpecialtySchema),
  maxAthletes: z.number().int().positive().nullable(),
  activeAthleteCount: z.number().int().nonnegative(),
  createdAt: z.string(),
});
export type CoachProfile = z.infer<typeof CoachProfileSchema>;

// PATCH /coaches/me body — subconjunto editável, todos opcionais.
// avatarUrl/email/id/activeAthleteCount/createdAt não são aceitos pela API.
export const CoachProfileInputSchema = CoachProfileSchema.pick({
  displayName: true,
  bio: true,
  cref: true,
  specialties: true,
  maxAthletes: true,
  slug: true,
}).partial();
export type CoachProfileInput = z.infer<typeof CoachProfileInputSchema>;

// GET /coaches/by-slug/{slug} — vitrine pública, sem auth. Subconjunto
// genuinamente público: sem id/email/maxAthletes/activeAthleteCount/slug.
export const PublicCoachProfileSchema = CoachProfileSchema.pick({
  displayName: true,
  avatarUrl: true,
  bio: true,
  cref: true,
  specialties: true,
});
export type PublicCoachProfile = z.infer<typeof PublicCoachProfileSchema>;
