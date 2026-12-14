"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { ExerciseInput } from "@/entities/exercise";
import {
  createExercise,
  deleteExercise,
  type ExerciseFilters,
  getExercise,
  getExercises,
  updateExercise,
} from "@/shared/lib/api/exercises";
import { getExerciseDemos } from "@/shared/lib/api/video";

const PAGE_SIZE = 50;

export function useExerciseLibrary(
  search: string,
  owner?: ExerciseFilters["owner"],
) {
  return useInfiniteQuery({
    queryKey: ["exercises", "library", search, owner],
    queryFn: ({ pageParam }) =>
      getExercises({
        search: search || undefined,
        owner,
        limit: PAGE_SIZE,
        offset: pageParam,
      }),
    initialPageParam: 0,
    getNextPageParam: (page) => {
      const next = page.offset + page.items.length;
      return next < page.total ? next : undefined;
    },
    placeholderData: (previous) => previous,
  });
}

export function useExercise(id: string) {
  return useQuery({
    queryKey: ["exercise", id],
    queryFn: () => getExercise(id),
    staleTime: Infinity,
  });
}

export function useExerciseDemos(exerciseId: string) {
  return useQuery({
    queryKey: ["exercise-demos", exerciseId],
    queryFn: () => getExerciseDemos(exerciseId),
  });
}

export function useExerciseVariations(baseExerciseId: string) {
  return useQuery({
    queryKey: ["exercises", "variations", baseExerciseId],
    queryFn: () => getExercises({ baseExerciseId, limit: 100 }),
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
  return useMutation({
    mutationFn: (input: ExerciseInput) => createExercise(input),
    onSuccess,
  });
}

export function useUpdateExercise() {
  const onSuccess = useInvalidateExercises();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ExerciseInput }) =>
      updateExercise(id, input),
    onSuccess,
  });
}

export function useDeleteExercise() {
  const onSuccess = useInvalidateExercises();
  return useMutation({
    mutationFn: (id: string) => deleteExercise(id),
    onSuccess,
  });
}
