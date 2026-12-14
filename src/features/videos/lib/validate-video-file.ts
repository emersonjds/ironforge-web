export const MAX_UPLOAD_BYTES = 500 * 1024 * 1024;
export const ACCEPTED_VIDEO_TYPES = ["video/mp4", "video/quicktime"];
export const ACCEPTED_VIDEO_EXTENSIONS = {
  "video/mp4": [".mp4"],
  "video/quicktime": [".mov"],
};

export type VideoFileValidation = { ok: true } | { ok: false; message: string };

/** Valida tipo e tamanho no cliente, antes do presign (economiza a chamada — ver UX spec §3). */
export function validateVideoFile(file: File): VideoFileValidation {
  if (!ACCEPTED_VIDEO_TYPES.includes(file.type)) {
    return { ok: false, message: "Envie MP4 ou MOV." };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    const mb = Math.round(file.size / (1024 * 1024));
    return { ok: false, message: `Arquivo de ${mb} MB. O limite é 500 MB.` };
  }
  return { ok: true };
}
