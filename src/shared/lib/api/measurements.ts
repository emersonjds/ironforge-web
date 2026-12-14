import {
  type CreateMeasurementInput,
  CreateMeasurementInputSchema,
  type CreatePhotoUploadInput,
  CreatePhotoUploadInputSchema,
  MeasurementListSchema,
  MeasurementSchema,
  PhotoUploadTicketSchema,
  ProgressPhotoListSchema,
  ProgressPhotoSchema,
  type UpdateMeasurementInput,
  UpdateMeasurementInputSchema,
} from "@/entities/measurement";
import { apiDelete, apiGet, apiPatch, apiPost } from "./client";

/** GET /athletes/{id}/measurements — histórico do aluno, mais recente primeiro. */
export function getMeasurements(athleteId: string) {
  return apiGet(`/athletes/${athleteId}/measurements`, MeasurementListSchema);
}

/** POST /athletes/{id}/measurements */
export function createMeasurement(
  athleteId: string,
  input: CreateMeasurementInput,
) {
  return apiPost(
    `/athletes/${athleteId}/measurements`,
    CreateMeasurementInputSchema.parse(input),
    MeasurementSchema,
  );
}

/** PATCH /measurements/{id} */
export function updateMeasurement(id: string, input: UpdateMeasurementInput) {
  return apiPatch(
    `/measurements/${id}`,
    UpdateMeasurementInputSchema.parse(input),
    MeasurementSchema,
  );
}

/** DELETE /measurements/{id} — soft delete no backend. */
export function deleteMeasurement(id: string) {
  return apiDelete(`/measurements/${id}`);
}

/**
 * GET /measurements/{id}/photos — as URLs vêm assinadas e expiram em 5 minutos.
 * Peça de novo em vez de guardar o resultado.
 */
export function getMeasurementPhotos(measurementId: string) {
  return apiGet(
    `/measurements/${measurementId}/photos`,
    ProgressPhotoListSchema,
  );
}

/**
 * POST /measurements/{id}/photos/uploads — reserva a foto e devolve a URL assinada.
 * O binário sobe direto para `uploadUrl` com PUT e o mesmo Content-Type, sem
 * passar pela API; depois confirme com `completePhotoUpload`.
 */
export function createPhotoUpload(
  measurementId: string,
  input: CreatePhotoUploadInput,
) {
  return apiPost(
    `/measurements/${measurementId}/photos/uploads`,
    CreatePhotoUploadInputSchema.parse(input),
    PhotoUploadTicketSchema,
  );
}

/** POST /photos/{id}/complete — confirma o objeto no storage e marca ready. */
export function completePhotoUpload(photoId: string) {
  return apiPost(`/photos/${photoId}/complete`, {}, ProgressPhotoSchema);
}
