"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { PhotoAngle } from "@/entities/measurement";
import { xhrPut } from "@/features/videos/lib/xhr-put";
import {
  completePhotoUpload,
  createPhotoUpload,
  getMeasurementPhotos,
} from "@/shared/lib/api/measurements";

/**
 * As URLs vêm assinadas e expiram em 5 minutos, então a lista não fica em cache:
 * um link guardado além disso já não abre, e é foto de corpo — não é dado para
 * ficar parado em cache de cliente.
 */
export function useMeasurementPhotos(measurementId: string, enabled = true) {
  return useQuery({
    queryKey: ["coach", "measurement-photos", measurementId],
    queryFn: () => getMeasurementPhotos(measurementId),
    enabled: enabled && measurementId !== "",
    gcTime: 0,
    staleTime: 0,
  });
}

/** Reserva, sobe o binário direto para o storage e confirma — nesta ordem. */
export function useUploadPhoto(measurementId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      file,
      angle,
      takenAt,
      onProgress,
    }: {
      file: File;
      angle: PhotoAngle;
      takenAt: string;
      onProgress?: (loaded: number, total: number) => void;
    }) => {
      const ticket = await createPhotoUpload(measurementId, {
        angle,
        takenAt,
        contentType: file.type as "image/jpeg" | "image/png" | "image/webp",
        sizeBytes: file.size,
      });

      await xhrPut(ticket.uploadUrl, file, file.type, onProgress ?? (() => {}))
        .promise;

      return completePhotoUpload(ticket.photoId);
    },
    onSuccess: () =>
      qc.invalidateQueries({
        queryKey: ["coach", "measurement-photos", measurementId],
      }),
  });
}
