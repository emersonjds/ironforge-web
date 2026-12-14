"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import {
  MAX_PHOTO_BYTES,
  PHOTO_MIME_TYPES,
  type PhotoAngle,
  type ProgressPhoto,
} from "@/entities/measurement";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import {
  useMeasurementPhotos,
  useUploadPhoto,
} from "../api/use-measurement-photos";

const ANGLE_LABEL: Record<PhotoAngle, string> = {
  front: "Frente",
  back: "Costas",
  side: "Lateral",
};

const ANGLES: PhotoAngle[] = ["front", "back", "side"];

function latestByAngle(photos: ProgressPhoto[], angle: PhotoAngle) {
  return photos
    .filter((p) => p.angle === angle)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
}

interface MeasurementPhotosProps {
  measurementId: string;
}

export function MeasurementPhotos({ measurementId }: MeasurementPhotosProps) {
  const {
    data: photos,
    isLoading,
    isError,
    refetch,
  } = useMeasurementPhotos(measurementId);
  const upload = useUploadPhoto(measurementId);
  const toast = useToast();
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadingAngle, setUploadingAngle] = useState<PhotoAngle | null>(null);
  const inputRefs = useRef<Record<PhotoAngle, HTMLInputElement | null>>({
    front: null,
    back: null,
    side: null,
  });

  function handleFileChange(angle: PhotoAngle, file: File | undefined) {
    if (!file) return;
    setUploadError(null);

    if (
      !PHOTO_MIME_TYPES.includes(file.type as (typeof PHOTO_MIME_TYPES)[number])
    ) {
      setUploadError("Formato inválido. Envie JPEG, PNG ou WebP.");
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setUploadError("Arquivo muito grande. O limite é 15 MB.");
      return;
    }

    setUploadingAngle(angle);
    upload.mutate(
      { file, angle, takenAt: new Date().toISOString() },
      {
        onSettled: () => setUploadingAngle(null),
        onSuccess: () => toast.success("Foto enviada."),
        onError: () => setUploadError("Falha no envio. Tente novamente."),
      },
    );
  }

  if (isLoading) {
    return (
      <p
        role="status"
        aria-live="polite"
        className="text-theme-xs text-gray-400"
      >
        Carregando fotos…
      </p>
    );
  }

  if (isError) {
    return (
      <div className="rounded-lg bg-error-50 px-3 py-2.5 dark:bg-error-500/10">
        <p
          role="alert"
          className="text-theme-xs text-error-600 dark:text-error-400"
        >
          Não foi possível carregar as fotos.
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-1.5 text-theme-xs font-medium text-brand-500 hover:text-brand-600"
        >
          Tentar de novo
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-3">
      {ANGLES.map((angle) => {
        const photo = latestByAngle(photos ?? [], angle);
        const isUploadingThis = uploadingAngle === angle;

        return (
          <div key={angle} className="flex flex-col items-center gap-1.5">
            <div className="flex h-24 w-full items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-800">
              {photo?.status === "ready" && photo.url ? (
                <Image
                  src={photo.url}
                  alt={`Foto de progresso — ${ANGLE_LABEL[angle]}`}
                  width={96}
                  height={96}
                  className="size-full object-cover"
                  unoptimized
                />
              ) : photo?.status === "pending" ? (
                <span className="text-theme-xs text-gray-400 dark:text-gray-500">
                  Processando…
                </span>
              ) : isUploadingThis ? (
                <span
                  role="status"
                  aria-live="polite"
                  className="text-theme-xs text-gray-400 dark:text-gray-500"
                >
                  Enviando…
                </span>
              ) : (
                <span className="text-theme-xs text-gray-300 dark:text-gray-600">
                  Sem foto
                </span>
              )}
            </div>

            <label
              htmlFor={`photo-${measurementId}-${angle}`}
              className="text-theme-xs font-medium text-gray-600 dark:text-gray-300"
            >
              {ANGLE_LABEL[angle]}
            </label>
            <input
              id={`photo-${measurementId}-${angle}`}
              ref={(el) => {
                inputRefs.current[angle] = el;
              }}
              type="file"
              accept={PHOTO_MIME_TYPES.join(",")}
              className="sr-only"
              aria-label={`Enviar foto — ${ANGLE_LABEL[angle]}`}
              onChange={(e) => {
                handleFileChange(angle, e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => inputRefs.current[angle]?.click()}
              disabled={isUploadingThis}
              className="text-theme-xs font-medium text-brand-500 hover:text-brand-600 disabled:opacity-50"
            >
              {photo ? "Substituir" : "Enviar"}
            </button>
          </div>
        );
      })}

      {uploadError && (
        <div className="col-span-3">
          <InlineError>{uploadError}</InlineError>
        </div>
      )}
    </div>
  );
}
