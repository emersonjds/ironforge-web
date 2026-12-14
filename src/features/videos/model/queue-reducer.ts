import type { PerformerGender } from "@/entities/video/schema";

export type QueueItemStatus =
  | "queued"
  | "reserving"
  | "uploading"
  | "completing"
  | "done"
  | "error"
  | "interrupted";

export type QueueErrorCause =
  | "network"
  | "storage_unavailable"
  | "upload_not_found"
  | "too_large"
  | "invalid_type"
  | "unknown";

export interface QueueItem {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  title: string;
  performerGender: PerformerGender;
  exerciseId: string | null;
  exerciseName: string | null;
  isPrimary: boolean;
  coachNote: string | null;
  videoId: string | null;
  uploadUrl: string | null;
  uploadUrlExpiresAt: string | null;
  status: QueueItemStatus;
  progress: number;
  loadedBytes: number;
  startedAt: number | null;
  errorCause: QueueErrorCause | null;
  errorMessage: string | null;
}

export function addItem(items: QueueItem[], item: QueueItem): QueueItem[] {
  return [...items, item];
}

export function updateItem(
  items: QueueItem[],
  id: string,
  patch: Partial<QueueItem>,
): QueueItem[] {
  return items.map((item) => (item.id === id ? { ...item, ...patch } : item));
}

export function removeItem(items: QueueItem[], id: string): QueueItem[] {
  return items.filter((item) => item.id !== id);
}

const ACTIVE_STATUSES: QueueItemStatus[] = [
  "reserving",
  "uploading",
  "completing",
];

export function isProcessing(items: QueueItem[]): boolean {
  return items.some((item) => ACTIVE_STATUSES.includes(item.status));
}

/** Próximo item pronto para subir — só um PUT por vez (fila serial). */
export function nextQueued(items: QueueItem[]): QueueItem | undefined {
  if (isProcessing(items)) return undefined;
  return items.find((item) => item.status === "queued");
}

export function hasActiveUploads(items: QueueItem[]): boolean {
  return items.some(
    (item) => ACTIVE_STATUSES.includes(item.status) || item.status === "queued",
  );
}

/** Ao reidratar do localStorage após fechar a aba: nada sobrevive além dos metadados. */
export function markInterrupted(items: QueueItem[]): QueueItem[] {
  return items.map((item) =>
    ACTIVE_STATUSES.includes(item.status) || item.status === "queued"
      ? { ...item, status: "interrupted" as const, progress: 0 }
      : item,
  );
}

export function progressPercent(
  loadedBytes: number,
  totalBytes: number,
): number {
  if (totalBytes <= 0) return 0;
  return Math.min(100, Math.round((loadedBytes / totalBytes) * 100));
}
