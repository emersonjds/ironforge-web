import { z } from "zod";

// Réplica de ../ironforge-api/docs/openapi.json (schemas de medidas e fotos de
// progresso, endpoints /athletes/{id}/measurements, /measurements/*, /photos/*).

const circumferenceCm = z.number().positive().max(300);

/** GET/POST/PATCH de medida — a API devolve null em todo campo não preenchido. */
export const MeasurementSchema = z.object({
  id: z.string(),
  athleteId: z.string(),
  recordedBy: z.string(),
  measuredAt: z.string().datetime(),
  weightKg: z.number().nullable(),
  bodyFatPercent: z.number().nullable(),
  chestCm: z.number().nullable(),
  waistCm: z.number().nullable(),
  hipCm: z.number().nullable(),
  rightArmCm: z.number().nullable(),
  leftArmCm: z.number().nullable(),
  rightThighCm: z.number().nullable(),
  leftThighCm: z.number().nullable(),
  calfCm: z.number().nullable(),
  notes: z.string().nullable(),
  version: z.number().int(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type Measurement = z.infer<typeof MeasurementSchema>;

/** GET /athletes/{id}/measurements — array puro, mais recente primeiro. */
export const MeasurementListSchema = z.array(MeasurementSchema);

/** POST /athletes/{id}/measurements — só a data é obrigatória. */
export const CreateMeasurementInputSchema = z.object({
  measuredAt: z.string().datetime(),
  weightKg: z.number().positive().max(500).optional(),
  bodyFatPercent: z.number().min(0).max(100).optional(),
  chestCm: circumferenceCm.optional(),
  waistCm: circumferenceCm.optional(),
  hipCm: circumferenceCm.optional(),
  rightArmCm: circumferenceCm.optional(),
  leftArmCm: circumferenceCm.optional(),
  rightThighCm: circumferenceCm.optional(),
  leftThighCm: circumferenceCm.optional(),
  calfCm: circumferenceCm.optional(),
  notes: z.string().max(2000).optional(),
});
export type CreateMeasurementInput = z.infer<
  typeof CreateMeasurementInputSchema
>;

/** PATCH /measurements/{id} — mesma forma, tudo opcional. */
export const UpdateMeasurementInputSchema =
  CreateMeasurementInputSchema.partial();
export type UpdateMeasurementInput = z.infer<
  typeof UpdateMeasurementInputSchema
>;

export const PhotoAngleSchema = z.enum(["front", "back", "side"]);
export type PhotoAngle = z.infer<typeof PhotoAngleSchema>;

/**
 * `url` é assinada pela API e expira em 5 minutos. Não guarde: peça de novo.
 * Vem null enquanto o upload não foi confirmado.
 */
export const ProgressPhotoSchema = z.object({
  id: z.string(),
  athleteId: z.string(),
  measurementId: z.string().nullable(),
  angle: PhotoAngleSchema,
  status: z.enum(["pending", "ready"]),
  takenAt: z.string().datetime(),
  url: z.string().url().nullable(),
  createdAt: z.string().datetime(),
});
export type ProgressPhoto = z.infer<typeof ProgressPhotoSchema>;

export const ProgressPhotoListSchema = z.array(ProgressPhotoSchema);

export const PHOTO_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
export const MAX_PHOTO_BYTES = 15 * 1024 * 1024;

/** POST /measurements/{id}/photos/uploads — reserva a foto e devolve a URL de PUT. */
export const CreatePhotoUploadInputSchema = z.object({
  angle: PhotoAngleSchema,
  takenAt: z.string().datetime(),
  contentType: z.enum(PHOTO_MIME_TYPES),
  sizeBytes: z.number().int().positive().max(MAX_PHOTO_BYTES),
});
export type CreatePhotoUploadInput = z.infer<
  typeof CreatePhotoUploadInputSchema
>;

export const PhotoUploadTicketSchema = z.object({
  photoId: z.string(),
  uploadUrl: z.string().url(),
  expiresAt: z.string().datetime(),
});
export type PhotoUploadTicket = z.infer<typeof PhotoUploadTicketSchema>;
