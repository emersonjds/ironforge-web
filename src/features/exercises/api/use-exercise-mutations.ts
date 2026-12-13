"use client";

import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ExerciseInput } from "@/entities/exercise";
import { createExercise, deleteExercise, getExercises, updateExercise } from "@/shared/lib/api/exercises";

const PAGE_SIZE = 50;

export function useExerciseLibrary(search: string) {
  return useInfiniteQuery({
    queryKey: ["exercises", "library", search],
    queryFn: ({ pageParam }) => getExercises({ search: search || undefined, limit: PAGE_SIZE, offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (page) => {
      const next = page.offset + page.items.length;
      return next < page.total ? next : undefined;
    },
    placeholderData: (previous) => previous,
  });
}

function useInvalidateExercises() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ["exercises"] });
    void queryClient.invalidateQueries({ queryKey: ["exercise"] });
  };
}

export function useCreateExercise() {
  const onSuccess = useInvalidateExercises();
  return useMutation({ mutationFn: (input: ExerciseInput) => createExercise(input), onSuccess });
}

export function useUpdateExercise() {
  const onSuccess = useInvalidateExercises();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ExerciseInput }) => updateExercise(id, input),
    onSuccess,
  });
}

export function useDeleteExercise() {
  const onSuccess = useInvalidateExercises();
  return useMutation({ mutationFn: (id: string) => deleteExercise(id), onSuccess });
}
