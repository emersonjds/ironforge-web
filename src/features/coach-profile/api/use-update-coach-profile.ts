"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateCoachProfile } from "@/shared/lib/api/coach-profile";
import type { CoachProfileInput } from "@/entities/coach-profile";

export function useUpdateCoachProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CoachProfileInput) => updateCoachProfile(input),
    onSuccess: (data) => qc.setQueryData(["coach", "profile"], data),
  });
}
