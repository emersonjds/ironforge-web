"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { LinkExerciseDemoInput } from "@/entities/exercise-demo";
import { linkExerciseDemo, unlinkExerciseDemo } from "@/shared/lib/api/video";

/** Cria ou promove um vínculo — o backend demove a principal anterior na mesma transação. */
export function useLinkExerciseDemo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      exerciseId,
      input,
    }: {
      exerciseId: string;
      input: LinkExerciseDemoInput;
    }) => linkExerciseDemo(exerciseId, input),
    onSuccess: (_data, { exerciseId }) => {
      qc.invalidateQueries({ queryKey: ["exercise-demos", exerciseId] });
      qc.invalidateQueries({ queryKey: ["videos"] });
    },
  });
}

export function useUnlinkExerciseDemo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      exerciseId,
      videoId,
    }: {
      exerciseId: string;
      videoId: string;
    }) => unlinkExerciseDemo(exerciseId, videoId),
    onSuccess: (_data, { exerciseId }) => {
      qc.invalidateQueries({ queryKey: ["exercise-demos", exerciseId] });
      qc.invalidateQueries({ queryKey: ["videos"] });
    },
  });
}
