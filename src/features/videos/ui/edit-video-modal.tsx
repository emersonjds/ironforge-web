"use client";

import { useEffect, useId, useState } from "react";
import Checkbox from "@/components/form/input/Checkbox";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import { Modal } from "@/components/ui/modal";
import type { PerformerGender, Video } from "@/entities/video";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import { useUpdateVideo } from "../api/use-update-video";
import { PerformerField } from "./performer-field";

interface EditVideoModalProps {
  video: Video | null;
  onClose: () => void;
}

export function EditVideoModal({ video, onClose }: EditVideoModalProps) {
  const titleId = useId();
  const [title, setTitle] = useState("");
  const [performerGender, setPerformerGender] =
    useState<PerformerGender>("all");
  const [verified, setVerified] = useState(false);
  const toast = useToast();
  const mutation = useUpdateVideo();

  // biome-ignore lint/correctness/useExhaustiveDependencies: reset only when the selected video changes
  useEffect(() => {
    if (video) {
      setTitle(video.title);
      setPerformerGender(video.performerGender);
      setVerified(video.verifiedAt !== null);
      mutation.reset();
    }
  }, [video?.id]);

  function handleSave() {
    if (!video) return;
    mutation.mutate(
      { id: video.id, input: { title, performerGender, verified } },
      {
        onSuccess: () => {
          toast.success("Vídeo atualizado.");
          onClose();
        },
      },
    );
  }

  return (
    <Modal isOpen={video !== null} onClose={onClose} className="max-w-md mx-4">
      <div className="px-6 py-8 sm:px-8">
        <h2 className="mb-6 text-title-sm font-semibold text-gray-800 dark:text-white/90">
          Editar vídeo
        </h2>

        <div className="mb-5">
          <Label htmlFor={titleId}>Título</Label>
          <Input
            id={titleId}
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="mb-5">
          <PerformerField
            name="editPerformerGender"
            value={performerGender}
            onChange={setPerformerGender}
          />
        </div>

        <div className="mb-6">
          <Checkbox
            checked={verified}
            onChange={setVerified}
            label="Marcar como verificado (checklist técnico ok)"
          />
        </div>

        {mutation.isError && (
          <InlineError>Não foi possível salvar. Tente novamente.</InlineError>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="btn-outline px-4 py-2.5 text-theme-sm"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={title.trim().length < 2 || mutation.isPending}
            className="btn-primary px-4 py-2.5 text-theme-sm disabled:opacity-60"
          >
            {mutation.isPending ? "Salvando…" : "Salvar"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
